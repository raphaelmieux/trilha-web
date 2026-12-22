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

interface Pacote { nome: string; versao: string; tamanho: string }

const INDICE: Pacote[] = [
  { nome: 'tabulate', versao: '0.9.0', tamanho: '35 kB' },
];

const SITE = '/usr/local/lib/python3.12/site-packages';

export const AVISO_DO_ROOT = "WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager, possibly rendering your system unusable. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv. Use the --root-user-action option if you know what you are doing and want to suppress this warning.\n";

function instalados(sis: Sistema): string[] {
  const site = acharSh(sis.disco, SITE);
  return Object.keys(site?.filhos ?? {}).filter(n => n.endsWith('.dist-info')).map(n => n.slice(0, -'.dist-info'.length));
}

export function pipNoContainer(sis: Sistema, cwd: string, args: string[], escrever: (fd: 1 | 2, t: string) => void): number {
  const [sub, ...resto] = args;
  if (sub === '--version' || sub === '-V') { escrever(1, `pip 25.0.1 from ${SITE}/pip (python 3.12)\n`); return 0; }
  if (sub === 'list' || sub === 'freeze') {
    const todos = [...instalados(sis).map(i => i.split('-')), ...(sub === 'list' ? [['pip', '25.0.1']] : [])].sort((a, b) => a[0].localeCompare(b[0]));
    if (sub === 'freeze') escrever(1, todos.map(([n, v]) => `${n}==${v}\n`).join(''));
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
  const pedidos: { nome: string; origem?: string }[] = [];
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (a === '-r' || a === '--requirement') {
      const arq = resto[++i];
      const no = arq === undefined ? null : acharSh(sis.disco, absoluto(cwd, arq));
      if (!no || no.tipo !== 'arquivo') {
        escrever(2, `ERROR: Could not open requirements file: [Errno 2] No such file or directory: '${arq ?? ''}'\n`);
        return 1;
      }
      (no.conteudo ?? '').split('\n').forEach((l, k) => {
        const t = l.replace(/#.*/, '').trim();
        if (t) pedidos.push({ nome: t, origem: `-r ${arq} (line ${k + 1})` });
      });
    } else if (a === '--no-cache-dir' || a === '-q' || a === '--quiet' || a === '--upgrade' || a === '-U') {
      continue;
    } else if (a.startsWith('-')) {
      escrever(2, `[simulador] a opção ${a} do pip não faz parte deste laboratório.\n`);
      return 1;
    } else pedidos.push({ nome: a });
  }
  const novos: Pacote[] = [];
  for (const p of pedidos) {
    const [nome, versao] = p.nome.split('==');
    const pac = INDICE.find(x => x.nome === nome.toLowerCase() && (!versao || x.versao === versao));
    if (!pac) {
      escrever(2, `ERROR: Could not find a version that satisfies the requirement ${p.nome}${p.origem ? ` (from ${p.origem})` : ''} (from versions: ${INDICE.some(x => x.nome === nome.toLowerCase()) ? INDICE.filter(x => x.nome === nome.toLowerCase()).map(x => x.versao).join(', ') : 'none'})\n`);
      escrever(2, `ERROR: No matching distribution found for ${p.nome}\n`);
      return 1;
    }
    if (instalados(sis).includes(`${pac.nome}-${pac.versao}`)) {
      escrever(1, `Requirement already satisfied: ${p.nome} in ${SITE} ${p.origem ? `(from ${p.origem}) ` : ''}(${pac.versao})\n`);
      continue;
    }
    escrever(1, `Collecting ${p.nome}${p.origem ? ` (from ${p.origem})` : ''}\n  Downloading ${pac.nome}-${pac.versao}-py3-none-any.whl.metadata (34 kB)\nDownloading ${pac.nome}-${pac.versao}-py3-none-any.whl (${pac.tamanho})\n`);
    novos.push(pac);
  }
  if (novos.length) {
    escrever(1, `Installing collected packages: ${novos.map(p => p.nome).join(', ')}\nSuccessfully installed ${novos.map(p => `${p.nome}-${p.versao}`).join(' ')}\n`);
    for (const p of novos) porNo(sis, `${SITE}/${p.nome}-${p.versao}.dist-info`, pastaSh({}, sis.agora));
  }
  escrever(2, AVISO_DO_ROOT);
  return 0;
}
