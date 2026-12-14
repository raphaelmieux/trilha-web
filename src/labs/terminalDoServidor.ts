import type { Pasta } from './nodeSimulado';
import type { Bancos } from './sqliteNoNode';
import { lerComandoNode, type ComoSobe } from './metasDaCcBe001';

/**
 * O terminal da CC-BE001: `npm`, `node` e o pouco que se usa em volta.
 *
 * ── O terminal fica ocupado enquanto o servidor ouve ─────────────────────
 * É a primeira coisa estranha de um servidor: o comando não termina. O
 * `node servidor.js` escreve "ouvindo na porta 3000" e o terminal para ali,
 * sem prompt, até alguém apertar Ctrl+C. Este arquivo não sabe rodar nada:
 * quando a linha sobe um programa, ele devolve o que subir — o arquivo, o
 * ambiente lido do `--env-file` — e quem sobe é a tela.
 *
 * ── O `ls` esconde o `.env` ──────────────────────────────────────────────
 * Arquivo começado por ponto não aparece no `ls`, só no `ls -a`, como em
 * todo terminal. É a primeira vez que alguém procura o `.env` e acha que ele
 * sumiu, e a lição 8 conta com isso.
 */

export type AcaoDoTerminal =
  | { tipo: 'saida'; saida: string; codigo: number; arquivos?: Pasta; modulos?: Record<string, string>; bancos?: Bancos; limpar?: boolean }
  | { tipo: 'subir'; eco: string; como: ComoSobe; env: Record<string, string> }
  /** O node --test: roda os arquivos de teste num processo à parte, e o terminal volta quando acabam. */
  | { tipo: 'testar'; eco: string };

export interface EstadoDoTerminal {
  arquivos: Pasta;
  modulos: Record<string, string>;
  bancos: Bancos;
  projeto: string;
  /** Os arquivos que a lição deixa criar. */
  criaveis: string[];
}

const VERSAO_DO_EXPRESS = '5.1.0';

const INSTALOU = `
added 66 packages, and audited 67 packages in 2s

14 packages are looking for funding
  run \`npm fund\` for details

found 0 vulnerabilities
`;

const EM_DIA = `
up to date, audited 67 packages in 1s

14 packages are looking for funding
  run \`npm fund\` for details

found 0 vulnerabilities
`;

const SEM_NADA = `
up to date, audited 1 package in 300ms

found 0 vulnerabilities
`;

function lerPacote(arquivos: Pasta): Record<string, unknown> | null {
  try { return JSON.parse(arquivos['package.json'] ?? '') as Record<string, unknown>; } catch { return null; }
}

function comDependencia(texto: string, nome: string, versao: string): string {
  const p = JSON.parse(texto) as Record<string, unknown>;
  const deps = { ...((p.dependencies as Record<string, string> | undefined) ?? {}), [nome]: `^${versao}` };
  return `${JSON.stringify({ ...p, dependencies: deps }, null, 2)}\n`;
}

function npm(args: string[], e: EstadoDoTerminal, lerAmbiente: (t: string) => Record<string, string>): AcaoDoTerminal {
  const [sub, ...resto] = args;
  const saida = (texto: string, codigo = 0, extra: Partial<Extract<AcaoDoTerminal, { tipo: 'saida' }>> = {}): AcaoDoTerminal =>
    ({ tipo: 'saida', saida: texto, codigo, ...extra });
  if (!sub || sub === 'help' || sub === '-h') {
    return saida('npm <comando>\n\nOs mais usados aqui:\n  npm init -y           cria o package.json\n  npm install express   instala o Express\n  npm start             roda o script "start" do package.json\n');
  }
  if (sub === '-v' || sub === '--version') return saida('10.9.2\n');
  if (sub === 'init') {
    if ('package.json' in e.arquivos) return saida('O package.json já existe nesta pasta.\n');
    const pacote = `${JSON.stringify({
      name: e.projeto, version: '1.0.0', description: '', main: 'index.js',
      scripts: { test: 'echo "Error: no test specified" && exit 1' }, keywords: [], author: '', license: 'ISC',
    }, null, 2)}\n`;
    return saida(`Wrote to /home/desbravador/${e.projeto}/package.json:\n\n${pacote}\n\n`, 0, { arquivos: { ...e.arquivos, 'package.json': pacote } });
  }
  if (sub === 'install' || sub === 'i' || sub === 'add') {
    const nomes = resto.filter(a => !a.startsWith('-')).map(a => a.replace(/@[^/]*$/, ''));
    const pacote = lerPacote(e.arquivos);
    if (!pacote) {
      return saida('npm error code ENOENT\nnpm error syscall open\nnpm error path package.json\nnpm error enoent Could not read package.json\n', 254);
    }
    if (nomes.length === 0) {
      const deps = (pacote.dependencies as Record<string, string> | undefined) ?? {};
      if (!deps.express) return saida(SEM_NADA);
      if (e.modulos.express) return saida(EM_DIA);
      return saida(INSTALOU, 0, { modulos: { ...e.modulos, express: VERSAO_DO_EXPRESS } });
    }
    const outro = nomes.find(n => n !== 'express');
    if (outro) {
      return saida(`[simulador] Este laboratório só tem o pacote express para instalar — "${outro}" não está aqui.\n`, 1);
    }
    const ja = !!e.modulos.express && !!(pacote.dependencies as Record<string, string> | undefined)?.express;
    return saida(ja ? EM_DIA : INSTALOU, 0, {
      modulos: { ...e.modulos, express: VERSAO_DO_EXPRESS },
      arquivos: { ...e.arquivos, 'package.json': comDependencia(e.arquivos['package.json'], 'express', VERSAO_DO_EXPRESS) },
    });
  }
  if (sub === 'start' || sub === 'test' || sub === 't' || (sub === 'run' && resto[0])) {
    const nome = sub === 'start' ? 'start' : sub === 'test' || sub === 't' ? 'test' : resto[0];
    const pacote = lerPacote(e.arquivos);
    if (!pacote) return saida('npm error code ENOENT\nnpm error enoent Could not read package.json\n', 254);
    const scripts = (pacote.scripts as Record<string, string> | undefined) ?? {};
    const script = scripts[nome] ?? (nome === 'start' ? 'node server.js' : undefined);
    if (!script) {
      return saida(`npm error Missing script: "${nome}"\nnpm error\nnpm error To see a list of scripts, run:\nnpm error   npm run\n`, 1);
    }
    const eco = `\n> ${String(pacote.name ?? e.projeto)}@${String(pacote.version ?? '1.0.0')} ${nome}\n> ${script}\n\n`;
    /* O test que o npm init escreve só avisa que não há teste, e sai com erro. */
    if (/^echo "Error: no test specified" && exit 1$/.test(script)) return saida(`${eco}Error: no test specified\n`, 1);
    const r = linhaDoNode(script, e, lerAmbiente);
    if (r.tipo === 'saida') return { ...r, saida: eco + r.saida };
    return { ...r, eco };
  }
  if (sub === 'run') {
    const pacote = lerPacote(e.arquivos);
    const scripts = Object.entries((pacote?.scripts as Record<string, string> | undefined) ?? {});
    return saida(`Lifecycle scripts included in ${e.projeto}@1.0.0:\n${scripts.map(([k, v]) => `  ${k}\n    ${v}`).join('\n')}\n`);
  }
  return saida(`[simulador] Este terminal conhece npm init, npm install, npm start, npm test e npm run — "npm ${sub}" não está aqui.\n`, 1);
}

function linhaDoNode(linha: string, e: EstadoDoTerminal, lerAmbiente: (t: string) => Record<string, string>): AcaoDoTerminal {
  if (/^node(\s+--[\w-]+(=\S+)?)*\s+--test\b/.test(linha.trim())) return { tipo: 'testar', eco: '' };
  const como = lerComandoNode(linha);
  if ('erro' in como) {
    if (/^node\s*$/.test(linha.trim())) {
      return { tipo: 'saida', saida: 'Este terminal não abre o modo interativo do Node: escreva node e o nome do arquivo.\n', codigo: 1 };
    }
    return { tipo: 'saida', saida: `${como.erro}\n`, codigo: 1 };
  }
  const env: Record<string, string> = {};
  for (const a of como.arquivosDeAmbiente) {
    if (!(a in e.arquivos)) return { tipo: 'saida', saida: `node: ${a}: not found\n`, codigo: 9 };
    Object.assign(env, lerAmbiente(e.arquivos[a]));
  }
  if (!(como.principal in e.arquivos)) {
    return {
      tipo: 'saida', codigo: 1,
      saida: `node:internal/modules/cjs/loader\n  throw err;\n  ^\n\nError: Cannot find module '/home/desbravador/${e.projeto}/${como.principal}'\n    code: 'MODULE_NOT_FOUND'\n\nNode.js v22.13.0\n`,
    };
  }
  return { tipo: 'subir', eco: '', como, env };
}

const ehOculto = (n: string) => n.startsWith('.');

/** Interpreta uma linha do terminal. Os comandos que sobem programa devolvem o que subir. */
export function interpretar(linha: string, e: EstadoDoTerminal, lerAmbiente: (t: string) => Record<string, string>): AcaoDoTerminal {
  const texto = linha.trim();
  const [cmd, ...args] = texto.split(/\s+/);
  const saida = (s: string, codigo = 0, extra: Partial<Extract<AcaoDoTerminal, { tipo: 'saida' }>> = {}): AcaoDoTerminal =>
    ({ tipo: 'saida', saida: s, codigo, ...extra });
  if (!cmd) return saida('');
  if (cmd === 'npm') return npm(args, e, lerAmbiente);
  if (cmd === 'node') return linhaDoNode(texto, e, lerAmbiente);
  if (cmd === 'clear') return saida('', 0, { limpar: true });
  if (cmd === 'pwd') return saida(`/home/desbravador/${e.projeto}\n`);
  if (cmd === 'ls') {
    const todos = args.some(a => /^-\w*a/.test(a));
    const nomes = [...Object.keys(e.arquivos), ...Object.keys(e.bancos), ...(Object.keys(e.modulos).length ? ['node_modules'] : [])]
      .filter(n => !n.includes('/') || n.startsWith('node_modules'))
      .filter(n => todos || !ehOculto(n))
      .sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')));
    return saida(`${(todos ? ['.', '..', ...nomes] : nomes).join('  ')}\n`);
  }
  if (cmd === 'cat') {
    const nome = (args[0] ?? '').replace(/^\.\//, '');
    if (nome in e.bancos) return saida('[simulador] O clube.db é um arquivo binário de banco de dados: o cat mostraria símbolos sem sentido.\n');
    if (!(nome in e.arquivos)) return saida(`cat: ${args[0] ?? ''}: Arquivo ou diretório inexistente\n`, 1);
    const t = e.arquivos[nome];
    return saida(t.endsWith('\n') ? t : `${t}\n`);
  }
  if (cmd === 'touch') {
    const nome = (args[0] ?? '').replace(/^\.\//, '');
    if (!nome) return saida('touch: falta o nome do arquivo\n', 1);
    if (nome in e.arquivos) return saida('');
    if (!e.criaveis.includes(nome)) {
      return saida(`[simulador] Nesta lição só se cria ${e.criaveis.length ? e.criaveis.join(' e ') : 'arquivo nenhum'}.\n`, 1);
    }
    return saida('', 0, { arquivos: { ...e.arquivos, [nome]: '' } });
  }
  if (cmd === 'rm') {
    const nome = (args.find(a => !a.startsWith('-')) ?? '').replace(/^\.\//, '');
    if (nome in e.bancos) {
      const bancos = { ...e.bancos };
      delete bancos[nome];
      return saida('', 0, { bancos });
    }
    if (nome in e.arquivos) return saida(`[simulador] Nesta lição o rm só apaga o arquivo do banco — o ${nome} fica.\n`, 1);
    return saida(`rm: não foi possível remover '${nome}': Arquivo ou diretório inexistente\n`, 1);
  }
  if (cmd === 'git') return saida('[simulador] O git mora na vereda CC003: aqui o .gitignore se escreve à mão, no editor.\n', 1);
  return saida(`${cmd}: comando não encontrado\n`, 127);
}
