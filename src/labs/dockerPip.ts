import { absoluto, acharSh, pastaSh, porNo, type Sistema } from './bashSistema';

/**
 * O `pip` de dentro de um contêiner da CC-IE002.
 *
 * O que a vereda ensina com ele é a ordem do Dockerfile: copiar o
 * `requirements.txt` e instalar antes de copiar o código, para mudar o código
 * não refazer a instalação. Para isso basta o pip instalar o que o arquivo
 * pede e recusar o que não existe, com as mensagens do pip 25 da imagem.
 *
 * O índice é guardado, pela razão da BrasilAPI da CC-FE004: o laboratório não
 * sai para a internet. Ele tem o pacote que as lições citam, e o pacote que
 * não está nele não existe — a mesma mensagem que o PyPI dá a um nome
 * digitado errado.
 */

interface Pacote {
  /** O nome normalizado, com hífen: é por ele que se pede e que o "Installing" escreve. */
  nome: string;
  /** O nome dos metadados, que o `pip list` e o `pip freeze` escrevem: `typing_extensions`. */
  exibido: string;
  versao: string;
  /** O arquivo da roda, sem a versão do Python que ela serve, que é a da imagem. */
  roda: string;
  tamanho: string;
  /** O tamanho dos metadados, que o pip baixa antes da roda. */
  metadados: string;
  /** A roda passa de um megabyte, e o pip desenha a barra de progresso dela. */
  barra?: string;
  /** O que o pacote pede para funcionar, e o que cada extra acrescenta. */
  dependencias?: string[];
  extras?: Record<string, string[]>;
}

const INDICE: Pacote[] = [
  { nome: 'tabulate', exibido: 'tabulate', versao: '0.9.0', roda: 'tabulate-0.9.0-py3-none-any.whl', tamanho: '35 kB', metadados: '34 kB' },
  {
    nome: 'psycopg', exibido: 'psycopg', versao: '3.2.3', roda: 'psycopg-3.2.3-py3-none-any.whl', tamanho: '197 kB', metadados: '4.3 kB',
    dependencias: ['typing-extensions>=4.6'], extras: { binary: ['psycopg-binary==3.2.3'] },
  },
  {
    nome: 'psycopg-binary', exibido: 'psycopg-binary', versao: '3.2.3', roda: 'psycopg_binary-3.2.3-cp312-cp312-manylinux_2_17_x86_64.manylinux2014_x86_64.whl',
    tamanho: '4.2 MB', metadados: '2.8 kB', barra: '4.2/4.2 MB',
  },
  { nome: 'typing-extensions', exibido: 'typing_extensions', versao: '4.16.0', roda: 'typing_extensions-4.16.0-py3-none-any.whl', tamanho: '45 kB', metadados: '3.3 kB' },
];

const SITE = '/usr/local/lib/python3.12/site-packages';

export const AVISO_DO_ROOT = "WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.\n";

/** O nome como o pip o compara: minúsculas, e sublinhado e ponto viram hífen. */
const normal = (n: string) => n.toLowerCase().replace(/[_.]+/g, '-');

/** A pasta dist-info que a roda deixa: o nome com sublinhado, como o pip a grava. */
const distInfo = (p: Pacote) => `${p.nome.replace(/-/g, '_')}-${p.versao}.dist-info`;

/** Os pacotes instalados no contêiner, pelos dist-info do site-packages. */
export function pacotesInstalados(sis: Sistema): Pacote[] {
  const site = acharSh(sis.disco, SITE);
  return Object.keys(site?.filhos ?? {}).filter(n => n.endsWith('.dist-info')).map(n => {
    const base = n.slice(0, -'.dist-info'.length);
    const i = base.lastIndexOf('-');
    const nome = normal(base.slice(0, i));
    const versao = base.slice(i + 1);
    return INDICE.find(p => p.nome === nome && p.versao === versao) ?? { nome, exibido: base.slice(0, i), versao, roda: '', tamanho: '', metadados: '' };
  });
}

interface Pedido { nome: string; extras: string[]; versao?: string; minimo?: string; texto: string; origem?: string }

/** "psycopg[binary]==3.2.3" e "typing-extensions>=4.6", que é o que um requirements.txt deste laboratório escreve. */
function lerPedido(texto: string, origem?: string): Pedido | null {
  const m = /^([A-Za-z0-9][A-Za-z0-9._-]*)(?:\[([^\]]*)\])?\s*(?:(==|>=)\s*([0-9][0-9.]*))?$/.exec(texto.trim());
  if (!m) return null;
  return {
    nome: normal(m[1]), extras: m[2] ? m[2].split(',').map(x => x.trim()).filter(Boolean) : [],
    versao: m[3] === '==' ? m[4] : undefined, minimo: m[3] === '>=' ? m[4] : undefined, texto: texto.trim(), origem,
  };
}

const comparar = (a: string, b: string) => {
  const x = a.split('.').map(Number); const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; }
  return 0;
};

const serve = (p: Pacote, q: Pedido) => p.nome === q.nome && (!q.versao || p.versao === q.versao) && (!q.minimo || comparar(p.versao, q.minimo) >= 0);

export function pipNoContainer(sis: Sistema, cwd: string, args: string[], escrever: (fd: 1 | 2, t: string) => void): number {
  const [sub, ...resto] = args;
  if (sub === '--version' || sub === '-V') { escrever(1, `pip 25.0.1 from ${SITE}/pip (python 3.12)\n`); return 0; }
  if (sub === 'list' || sub === 'freeze') {
    const todos = [...pacotesInstalados(sis).map(p => [p.exibido, p.versao]), ...(sub === 'list' ? [['pip', '25.0.1']] : [])]
      .sort((a, b) => a[0].toLowerCase().localeCompare(b[0].toLowerCase()));
    if (sub === 'freeze') escrever(1, todos.filter(t => t[0] !== 'pip').map(([n, v]) => `${n}==${v}\n`).join(''));
    else {
      const larg = Math.max(7, ...todos.map(t => t[0].length));
      escrever(1, `${'Package'.padEnd(larg)} Version\n${'-'.repeat(larg)} -------\n${todos.map(([n, v]) => `${n.padEnd(larg)} ${v}\n`).join('')}`);
    }
    return 0;
  }
  if (sub !== 'install') {
    escrever(2, `[simulador] o pip deste laboratório sabe "install", "list", "freeze" e "--version".\n`);
    return 1;
  }
  const topo: Pedido[] = [];
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (a === '-r' || a === '--requirement') {
      const arq = resto[++i];
      const no = arq === undefined ? null : acharSh(sis.disco, absoluto(cwd, arq));
      if (!no || no.tipo !== 'arquivo') {
        escrever(2, `ERROR: Could not open requirements file: [Errno 2] No such file or directory: '${arq ?? ''}'\n`);
        return 1;
      }
      const linhas = (no.conteudo ?? '').split('\n');
      for (let k = 0; k < linhas.length; k++) {
        const t = linhas[k].replace(/#.*/, '').trim();
        if (!t) continue;
        const ped = lerPedido(t, `-r ${arq} (line ${k + 1})`);
        if (!ped) {
          escrever(2, `[simulador] a linha ${k + 1} de ${arq} pede "${t}", e o pip deste laboratório entende "nome", "nome==versão" e "nome[extra]==versão".\n`);
          return 1;
        }
        topo.push(ped);
      }
    } else if (a === '--no-cache-dir' || a === '-q' || a === '--quiet' || a === '--upgrade' || a === '-U') {
      continue;
    } else if (a.startsWith('-')) {
      escrever(2, `[simulador] a opção ${a} do pip não faz parte deste laboratório.\n`);
      return 1;
    } else {
      const ped = lerPedido(a);
      if (!ped) { escrever(2, `[simulador] o pip deste laboratório entende "nome", "nome==versão" e "nome[extra]==versão".\n`); return 1; }
      topo.push(ped);
    }
  }

  /*
    A resolução é em largura, como a do pip: os pedidos do arquivo primeiro, e
    o que cada pacote pede vai para o fim da fila. O pacote já visto nesta
    instalação não aparece de novo, nem como "already satisfied".
  */
  interface NaFila { ped: Pedido; cadeia?: string; extras?: { de: string; nomes: string[] } }
  const fila: NaFila[] = [];
  const porNaFila = (ped: Pedido, cadeia?: string) => {
    if (!ped.extras.length) { fila.push({ ped, cadeia }); return; }
    /* O extra é um pedido à parte: a base vem com o caminho dele, e o que o extra acrescenta entra junto com as dependências dela. */
    const de = cadeia ? `${ped.texto}->${cadeia}` : ped.texto;
    fila.push({ ped: { ...ped, extras: [], texto: ped.texto.replace(/\[[^\]]*\]/, '') }, cadeia: de, extras: { de, nomes: ped.extras } });
  };
  for (const t of topo) porNaFila(t, t.origem);

  const ja = pacotesInstalados(sis);
  const vistos = new Set<string>();
  const novos: Pacote[] = [];
  for (let k = 0; k < fila.length; k++) {
    const { ped, cadeia, extras } = fila[k];
    if (vistos.has(ped.nome)) continue;
    vistos.add(ped.nome);
    const de = cadeia ? ` (from ${cadeia})` : '';
    const instalado = ja.find(p => serve(p, ped));
    const pac = instalado ?? INDICE.find(p => serve(p, ped));
    if (!pac) {
      const versoes = INDICE.filter(x => x.nome === ped.nome).map(x => x.versao);
      escrever(2, `ERROR: Could not find a version that satisfies the requirement ${ped.texto}${de} (from versions: ${versoes.length ? versoes.join(', ') : 'none'})\n`);
      escrever(2, `ERROR: No matching distribution found for ${ped.texto}\n`);
      return 1;
    }
    if (instalado) escrever(1, `Requirement already satisfied: ${ped.texto} in ${SITE}${de} (${pac.versao})\n`);
    else {
      escrever(1, `Collecting ${ped.texto}${de}\n  Downloading ${pac.roda}.metadata (${pac.metadados})\n`);
      novos.push(pac);
    }
    const filho = cadeia ? `${ped.texto}->${cadeia}` : ped.texto;
    for (const dep of pac.dependencias ?? []) fila.push({ ped: lerPedido(dep)!, cadeia: filho });
    for (const ex of extras?.nomes ?? []) for (const dep of pac.extras?.[ex] ?? []) fila.push({ ped: lerPedido(dep)!, cadeia: extras!.de });
  }
  for (const p of novos) {
    escrever(1, `Downloading ${p.roda} (${p.tamanho})\n`);
    if (p.barra) escrever(1, `   ${'━'.repeat(40)} ${p.barra} 50.0 MB/s eta 0:00:00\n`);
  }
  if (novos.length) {
    /* Instala quem é pedido antes de quem pede, e o resumo vai em ordem de nome. */
    const ordem: Pacote[] = [];
    const visitar = (p: Pacote) => {
      if (ordem.includes(p)) return;
      for (const dep of [...(p.dependencias ?? []), ...Object.values(p.extras ?? {}).flat()]) {
        const q = lerPedido(dep)!;
        const alvo = novos.find(x => serve(x, q));
        if (alvo) visitar(alvo);
      }
      ordem.push(p);
    };
    for (const p of novos) visitar(p);
    escrever(1, `Installing collected packages: ${ordem.map(p => p.nome).join(', ')}\nSuccessfully installed ${[...novos].sort((a, b) => a.nome.localeCompare(b.nome)).map(p => `${p.nome}-${p.versao}`).join(' ')}\n`);
    for (const p of novos) porNo(sis, `${SITE}/${distInfo(p)}`, pastaSh({}, sis.agora));
  }
  escrever(2, AVISO_DO_ROOT);
  return 0;
}
