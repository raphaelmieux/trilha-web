/**
 * O computador do bash da CC-IE001: um disco com dono, permissão e hora.
 *
 * O disco da CC003 (`terminal.ts`) só sabe nome e conteúdo, e bastava: lá
 * nenhum requisito falava de permissão nem de tempo. Aqui falam os dois. O
 * requisito 4.4 é o `chmod` que torna o script executável, e ele só ensina
 * alguma coisa se rodar o script sem o bit der "Permission denied" de
 * verdade; o 4.5 é o agendamento, e a rotação da cópia de segurança do
 * requisito 6 é decidida pela hora de cada arquivo.
 *
 * O disco é mutável dentro de uma execução — um cano em que `tee` escreve
 * enquanto `cat` lê precisa enxergar o mesmo disco nos dois lados — e quem
 * chama de fora recebe uma cópia: `clonarSistema` antes, e o que voltou é o
 * estado novo.
 */

export interface NoSh {
  tipo: 'arquivo' | 'pasta';
  conteudo?: string;
  filhos?: Record<string, NoSh>;
  /** Os nove bits de permissão, como o `chmod` octal os escreve. */
  modo: number;
  /** A hora da última mudança, em segundos desde 1970. */
  mtime: number;
  /**
   * O conteúdo é de bytes, um por caractere: o banco do almoxarifado que o
   * Python gravou dentro de um contêiner da CC-IE002. Texto não tem a marca.
   */
  binario?: boolean;
}

export interface Sistema {
  disco: NoSh;
  usuario: string;
  /** A hora do relógio deste computador, em segundos desde 1970. */
  agora: number;
  /** O crontab instalado da conta, ou `null` quando não há nenhum. */
  crontab: string | null;
  /** O que o cron já rodou e deixou de saída sem redirecionar: vira correio no cron de verdade. */
  correio: string[];
}

export const MASCARA = 0o022;

export const pastaSh = (filhos: Record<string, NoSh> = {}, mtime = 0, modo = 0o755): NoSh =>
  ({ tipo: 'pasta', filhos, modo, mtime });
export const arquivoSh = (conteudo = '', mtime = 0, modo = 0o644): NoSh =>
  ({ tipo: 'arquivo', conteudo, modo, mtime });

export function clonarNo(no: NoSh): NoSh {
  return no.tipo === 'arquivo'
    ? { ...no }
    : { ...no, filhos: Object.fromEntries(Object.entries(no.filhos ?? {}).map(([k, v]) => [k, clonarNo(v)])) };
}

export const clonarSistema = (s: Sistema): Sistema =>
  ({ ...s, disco: clonarNo(s.disco), correio: [...s.correio] });

export const partes = (caminho: string) => caminho.split('/').filter(Boolean);

/** O caminho absoluto, com `.` e `..` resolvidos. `~` já chegou expandido aqui. */
export function absoluto(cwd: string, caminho: string): string {
  const base = caminho.startsWith('/') ? [] : partes(cwd);
  for (const p of partes(caminho)) {
    if (p === '.') continue;
    if (p === '..') base.pop();
    else base.push(p);
  }
  return `/${base.join('/')}`;
}

export function acharSh(disco: NoSh, caminho: string): NoSh | null {
  let atual: NoSh | undefined = disco;
  for (const p of partes(caminho)) {
    if (!atual || atual.tipo !== 'pasta') return null;
    atual = atual.filhos?.[p];
  }
  return atual ?? null;
}

/**
 * Por que um caminho não se acha, nas palavras do sistema: um pedaço do meio
 * que é arquivo é "Not a directory", e não "No such file".
 */
export function motivoDaFalta(disco: NoSh, caminho: string): 'ENOENT' | 'ENOTDIR' {
  let atual: NoSh | undefined = disco;
  for (const p of partes(caminho)) {
    if (!atual) return 'ENOENT';
    if (atual.tipo !== 'pasta') return 'ENOTDIR';
    atual = atual.filhos?.[p];
  }
  return 'ENOENT';
}

export const nomeDoCaminho = (caminho: string) => partes(caminho).pop() ?? '/';
export const paiDoCaminho = (caminho: string) => `/${partes(caminho).slice(0, -1).join('/')}`;

/** Põe um nó no lugar, criando o nome na pasta-mãe. A mãe tem de existir. */
export function porNo(s: Sistema, caminho: string, no: NoSh): boolean {
  const mae = acharSh(s.disco, paiDoCaminho(caminho));
  if (!mae || mae.tipo !== 'pasta') return false;
  mae.filhos![nomeDoCaminho(caminho)] = no;
  mae.mtime = s.agora;
  return true;
}

export function tirarNo(s: Sistema, caminho: string): boolean {
  const mae = acharSh(s.disco, paiDoCaminho(caminho));
  if (!mae?.filhos || !(nomeDoCaminho(caminho) in mae.filhos)) return false;
  delete mae.filhos[nomeDoCaminho(caminho)];
  mae.mtime = s.agora;
  return true;
}

/**
 * Escreve um arquivo como o redirecionamento escreve: o que existe é
 * truncado ou acrescido, e guarda a permissão que tinha; o que não existe
 * nasce com 644, que é 666 menos a máscara.
 */
export function gravar(s: Sistema, caminho: string, texto: string, acrescentar = false): 'ok' | 'ENOENT' | 'EISDIR' | 'ENOTDIR' {
  const existente = acharSh(s.disco, caminho);
  if (existente?.tipo === 'pasta') return 'EISDIR';
  if (existente) {
    existente.conteudo = acrescentar ? (existente.conteudo ?? '') + texto : texto;
    existente.mtime = s.agora;
    return 'ok';
  }
  const mae = acharSh(s.disco, paiDoCaminho(caminho));
  if (!mae) return motivoDaFalta(s.disco, paiDoCaminho(caminho));
  if (mae.tipo !== 'pasta') return 'ENOTDIR';
  return porNo(s, caminho, arquivoSh(texto, s.agora, 0o666 & ~MASCARA)) ? 'ok' : 'ENOENT';
}

/** O texto das falhas do sistema, como `strerror` as escreve em C.UTF-8. */
export const ERRO: Record<string, string> = {
  ENOENT: 'No such file or directory',
  ENOTDIR: 'Not a directory',
  EISDIR: 'Is a directory',
  EACCES: 'Permission denied',
  EEXIST: 'File exists',
  ENOTEMPTY: 'Directory not empty',
};

/** `drwxr-xr-x`, como o `ls -l` escreve. */
export function textoDoModo(no: NoSh): string {
  const letras = 'rwxrwxrwx';
  let t = no.tipo === 'pasta' ? 'd' : '-';
  for (let i = 0; i < 9; i++) t += (no.modo >> (8 - i)) & 1 ? letras[i] : '-';
  return t;
}

/** Todos os caminhos sob uma pasta, na ordem em que o simulador os percorre: alfabética, por byte. */
export function percorrer(disco: NoSh, raiz: string, visitar: (caminho: string, no: NoSh, profundidade: number) => void) {
  const no = acharSh(disco, raiz);
  if (!no) return;
  const andar = (n: NoSh, caminho: string, prof: number) => {
    visitar(caminho, n, prof);
    if (n.tipo !== 'pasta') return;
    for (const nome of Object.keys(n.filhos ?? {}).sort(porByte)) {
      andar(n.filhos![nome], caminho === '/' ? `/${nome}` : `${caminho}/${nome}`, prof + 1);
    }
  };
  andar(no, raiz, 0);
}

/** A ordem de C.UTF-8: ponto de código a ponto de código, sem dicionário. */
export function porByte(a: string, b: string): number {
  const x = [...a], y = [...b];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d) return d;
  }
  return x.length - y.length;
}

/** Os arquivos sob uma pasta, caminho relativo → conteúdo, para as travas compararem discos. */
export function arquivosDoDisco(disco: NoSh, raiz: string): Record<string, string> {
  const r: Record<string, string> = {};
  percorrer(disco, raiz, (c, n) => {
    if (n.tipo === 'arquivo') r[c.slice(raiz.length + 1)] = n.conteudo ?? '';
  });
  return r;
}
