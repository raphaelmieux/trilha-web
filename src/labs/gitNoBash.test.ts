import { describe, it, expect } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { digitar, novoTerminal } from './bashSimulado';
import { absoluto, arquivoSh, gravar, pastaSh, porNo, type Sistema } from './bashSistema';
import { novoEstadoDoGit, programaGit } from './gitNoBash';

/*
  O git do terminal da CC-IE002 contra o git 2.43 de verdade.

  Os mesmos passos nos dois lados, numa pasta com o mesmo nome, com o mesmo
  autor e o mesmo relógio, e a saída comparada linha a linha — os hashes
  inclusive. O remoto do lado de lá é um repositório nu numa pasta, apontado
  pelo endereço do GitHub com o insteadOf; do lado de cá, o GitHub simulado.

  O bloco de progresso do push fica de fora dos dois lados: ele só sai num
  terminal, e o simulador não o escreve (o porquê está em gitNoBash.ts).
*/

const CASA = '/home/desbravador';
const PROJETO = `${CASA}/almoxarifado`;
const URL = 'https://github.com/pioneiros/almoxarifado.git';
const QUANDO = 1797944400;
const GITCONFIG = '[user]\n\tname = Desbravador\n\temail = desbravador@pioneiros.org.br\n[init]\n\tdefaultBranch = main\n';

type Passo = { linha: string } | { arquivo: string; conteudo: string; modo?: number } | { apagar: string };
interface Caso { nome: string; passos: Passo[]; semRamoPadrao?: boolean }

const CASOS: Caso[] = [
  { nome: 'o primeiro commit', passos: [
    { linha: 'git status' },
    { linha: 'git init' },
    { linha: 'git status' },
    { arquivo: 'app.py', conteudo: 'print("oi")\n' },
    { arquivo: 'banco.py', conteudo: 'import sqlite3\n\nARQUIVO = "x.db"\n' },
    { arquivo: '.github/workflows/ci.yml', conteudo: 'on: push\n' },
    { arquivo: '.env', conteudo: 'SENHA=segredo\n' },
    { arquivo: '.gitignore', conteudo: '.env\n__pycache__/\n' },
    { linha: 'git status' },
    { linha: 'git status -s' },
    { linha: 'git add .env' },
    { linha: 'git add' },
    { linha: 'git add naoexiste.py' },
    { linha: 'git add .' },
    { linha: 'git status' },
    { linha: 'git commit -m "Primeira versão do almoxarifado"' },
    { linha: 'git status' },
    { linha: 'git log' },
    { linha: 'git log --oneline' },
    { linha: 'git commit -m "de novo"' },
  ] },
  { nome: 'as mudanças, o -a e o log', passos: [
    { linha: 'git init -q' },
    { arquivo: 'app.py', conteudo: 'a\nb\nc\n' },
    { arquivo: 'b.txt', conteudo: 'x\n' },
    { linha: 'git add -A' },
    { linha: 'git commit -m "Um"' },
    { arquivo: 'app.py', conteudo: 'a\nB\nc\nd\n' },
    { apagar: 'b.txt' },
    { arquivo: 'novo/c.txt', conteudo: 'novo\n' },
    { linha: 'git status' },
    { linha: 'git status --short' },
    { linha: 'git commit -am "Dois"' },
    { linha: 'git status' },
    { arquivo: 'roda.sh', conteudo: '#!/bin/sh\necho oi\n', modo: 0o755 },
    { linha: 'git add roda.sh novo' },
    { linha: 'git commit -m "Três" -m "Com um corpo."' },
    { linha: 'git log' },
    { linha: 'git log --oneline -2' },
    { linha: 'git rm --cached novo/c.txt' },
    { linha: 'git status' },
  ] },
  { nome: 'o remoto e o push', passos: [
    { linha: 'git init -q' },
    { arquivo: 'app.py', conteudo: 'print(1)\n' },
    { linha: 'git add .' },
    { linha: 'git commit -q -m "Primeiro"' },
    { linha: 'git push' },
    { linha: `git remote add origin ${URL}` },
    { linha: `git remote add origin ${URL}` },
    { linha: 'git remote -v' },
    { linha: 'git push' },
    { linha: 'git push -u origin main' },
    { linha: 'git status' },
    { linha: 'git push' },
    { arquivo: 'app.py', conteudo: 'print(2)\n' },
    { linha: 'git commit -qam "Segundo"' },
    { linha: 'git status' },
    { linha: 'git log --oneline --decorate' },
    { linha: 'git push' },
    { linha: 'git log --oneline --decorate' },
    { linha: 'git status' },
  ] },
  { nome: 'o clone e o pull do servidor', passos: [
    { linha: 'git init -q' },
    { arquivo: 'app.py', conteudo: 'a\nb\nc\n' },
    { arquivo: 'b.txt', conteudo: 'x\n' },
    { arquivo: '.gitignore', conteudo: '.env\n' },
    { linha: 'git add .' },
    { linha: 'git commit -q -m "Um"' },
    { linha: `git remote add origin ${URL}` },
    { linha: 'git push -q -u origin main' },
    { linha: `(cd .. && git clone ${URL} servidor)` },
    { linha: `(cd .. && git clone ${URL} servidor)` },
    { linha: '(cd .. && git clone https://github.com/pioneiros/nada.git)' },
    { arquivo: '../servidor/.env', conteudo: 'SENHA=x\n' },
    { linha: '(cd ../servidor && git pull && git status && git log --oneline --decorate)' },
    { arquivo: 'app.py', conteudo: 'a\nB\nc\nd\n' },
    { apagar: 'b.txt' },
    { arquivo: 'novo/c.txt', conteudo: 'novo\n' },
    { linha: 'git add -A' },
    { linha: 'git commit -q -m "Dois"' },
    { linha: 'git push -q' },
    { linha: '(cd ../servidor && git pull && ls -a && cat .env && git log --oneline --decorate)' },
    { arquivo: 'app.py', conteudo: 'a\nB\nc\nd\ne\n' },
    { arquivo: 'segredo.txt', conteudo: 'do repositório\n' },
    { linha: 'git add -A' },
    { linha: 'git commit -q -m "Três"' },
    { linha: 'git push -q' },
    { arquivo: '../servidor/app.py', conteudo: 'mexido no servidor\n' },
    { arquivo: '../servidor/segredo.txt', conteudo: 'feito à mão\n' },
    { linha: '(cd ../servidor && git pull)' },
    { linha: '(cd ../servidor && git status --short)' },
  ] },
  { nome: 'o ramo padrão que ninguém configurou', semRamoPadrao: true, passos: [{ linha: 'git init' }, { linha: 'git status' }] },
];

/* ── O lado simulado ──────────────────────────────────────────────────────── */

function simular(c: Caso): string[] {
  const sis: Sistema = { disco: pastaSh({ home: pastaSh({ desbravador: pastaSh({ almoxarifado: pastaSh({}, QUANDO) }, QUANDO) }, QUANDO), tmp: pastaSh({}, QUANDO, 0o777) }, QUANDO), usuario: 'desbravador', agora: QUANDO, crontab: null, correio: [] };
  porNo(sis, `${CASA}/.gitconfig`, arquivoSh(c.semRamoPadrao ? GITCONFIG.replace(/\[init\][^[]*/, '') : GITCONFIG, QUANDO));
  const g = novoEstadoDoGit([URL]);
  const sh = novoTerminal(sis, PROJETO);
  const externos = { git: programaGit(g, CASA) };
  const saidas: string[] = [];
  for (const p of c.passos) {
    if ('linha' in p) {
      /* O terminal da lição é um terminal; o lado de lá roda num cano, e o log decorado sai só com --decorate. */
      const r = digitar(sh, p.linha, { externos, terminal: false });
      sh.sis = r.sistema;
      saidas.push(`${r.trechos.map(t => t.texto).join('')}[${r.codigo}]`);
    } else if ('arquivo' in p) {
      const caminho = absoluto(PROJETO, p.arquivo);
      garantirPasta(sh.sis, caminho.slice(0, caminho.lastIndexOf('/')));
      gravar(sh.sis, caminho, p.conteudo);
      if (p.modo) porNo(sh.sis, caminho, arquivoSh(p.conteudo, QUANDO, p.modo));
    } else {
      digitar(sh, `rm ${p.apagar}`, { externos, terminal: false });
    }
  }
  return saidas;
}

function garantirPasta(sis: Sistema, pasta: string) {
  let no = sis.disco;
  for (const p of pasta.split('/').filter(Boolean)) {
    no.filhos ??= {};
    no.filhos[p] ??= pastaSh({}, QUANDO);
    no = no.filhos[p];
  }
}

/* ── O lado de verdade ────────────────────────────────────────────────────── */

/* A comparação vale contra o git 2.43, o do Ubuntu 24.04: outra versão escreve outras dicas. */
const versaoDoGit = spawnSync('git', ['--version'], { encoding: 'utf8' }).stdout?.trim() ?? '';
const temGit = versaoDoGit === 'git version 2.43.0';
const exigeGit = !!process.env.EXIGE_GIT;

function deVerdade(c: Caso): string[] {
  const t = mkdtempSync(join(tmpdir(), 'git-'));
  try {
    const casa = join(t, 'home/desbravador');
    const projeto = join(casa, 'almoxarifado');
    mkdirSync(projeto, { recursive: true });
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', join(t, 'remoto.git')]);
    const cfg = c.semRamoPadrao ? GITCONFIG.replace(/\[init\][^[]*/, '') : GITCONFIG;
    writeFileSync(join(casa, '.gitconfig'), `${cfg}[url "file://${t}/remoto.git"]\n\tinsteadOf = ${URL}\n`);
    const env = {
      PATH: process.env.PATH, HOME: casa, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', GIT_CONFIG_NOSYSTEM: '1',
      GIT_AUTHOR_DATE: `${QUANDO} -0300`, GIT_COMMITTER_DATE: `${QUANDO} -0300`, GIT_TERMINAL_PROMPT: '0',
    };
    const saidas: string[] = [];
    for (const p of c.passos) {
      if ('linha' in p) {
        const r = spawnSync('bash', ['-c', `${p.linha} 2>&1`], { cwd: projeto, env, encoding: 'utf8' });
        const texto = r.stdout.split(t).join('').split(`file:///remoto.git`).join(URL).split('file:///remoto').join(URL.replace(/\.git$/, ''));
        saidas.push(`${texto}[${r.status}]`);
      } else if ('arquivo' in p) {
        const caminho = join(projeto, p.arquivo);
        mkdirSync(dirname(caminho), { recursive: true });
        writeFileSync(caminho, p.conteudo);
        chmodSync(caminho, p.modo ?? 0o644);
      } else {
        rmSync(join(projeto, p.apagar));
      }
    }
    return saidas;
  } finally {
    rmSync(t, { recursive: true, force: true });
  }
}

describe('o git do terminal da CC-IE002', () => {
  it('a trava não passa por não ter olhado', () => {
    if (exigeGit) expect(versaoDoGit, 'EXIGE_GIT está ligado e o git 2.43 não está na máquina').toBe('git version 2.43.0');
    expect(CASOS.length).toBeGreaterThan(3);
  });

  for (const c of CASOS) {
    it.skipIf(!temGit)(`${c.nome}: escreve o que o git 2.43 escreve`, () => {
      const sim = simular(c), real = deVerdade(c);
      const linhas = c.passos.filter(p => 'linha' in p).map(p => (p as { linha: string }).linha);
      for (let i = 0; i < real.length; i++) expect(sim[i], `${c.nome} › ${linhas[i]}`).toBe(real[i]);
    }, 30_000);
  }
});
