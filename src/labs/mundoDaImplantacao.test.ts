import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { carregarPyodide } from './pyodideDeTeste';
import { computadorDeCasa } from './computadorDaCcIe003';
import { MundoDaImplantacao, PASTA_NO_SERVIDOR, SITE } from './mundoDaImplantacao';
import { URL_DO_REPOSITORIO } from './esteiraDoGithub';
import { acharSh } from './bashSistema';
import type { Contexto } from './dockerProcessos';
import type { PythonDoContainer } from './pythonNoContainer';
import type { MotorSqlJs } from './sqliteNoNode';

/* O mundo da CC-IE003 de ponta a ponta: do computador de casa ao site no ar. */

let motor: Contexto;
beforeAll(async () => {
  motor = { python: await carregarPyodide() as unknown as PythonDoContainer, sqlite: (await initSqlJs()) as unknown as MotorSqlJs };
}, 60_000);

const texto = (r: { trechos: { texto: string }[] }) => r.trechos.map(t => t.texto).join('');

function mundoComRepositorio() {
  const m = new MundoDaImplantacao(computadorDeCasa(), motor);
  for (const l of ['git init', 'git add .', 'git commit -m "Almoxarifado na web"', `git remote add origin ${URL_DO_REPOSITORIO}`, 'git push -u origin main']) {
    const r = m.digitar(l);
    expect(r.codigo, `${l}\n${texto(r)}`).toBe(0);
  }
  return m;
}

describe('o mundo da implantação', () => {
  it('o .env de casa não vai para o GitHub', () => {
    const m = mundoComRepositorio();
    const r = m.remotos[URL_DO_REPOSITORIO];
    expect(Object.keys(r.commits[r.ramos.main].arquivos).sort()).toEqual(['.gitignore', 'Dockerfile', 'README.md', 'app.py', 'compose.yaml', 'requirements.txt']);
  });

  it('o provedor recusa a chave privada colada no lugar da pública', () => {
    const m = mundoComRepositorio();
    m.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    const privada = acharSh(m.casa.sis.disco, '/home/desbravador/.ssh/id_ed25519')!.conteudo!;
    expect(m.cadastrarChave('notebook', privada)).toMatch(/chave privada/);
    expect(m.criarServidor('vps-pioneiros', 'notebook')).toMatch(/Escolha a chave/);
  });

  it('cria o servidor, entra pela chave, clona, sobe e responde de fora', () => {
    const m = mundoComRepositorio();
    m.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    const pub = acharSh(m.casa.sis.disco, '/home/desbravador/.ssh/id_ed25519.pub')!.conteudo!;
    expect(m.cadastrarChave('notebook', pub)).toBeNull();
    const s = m.criarServidor('vps-pioneiros', 'notebook');
    if (typeof s === 'string') throw new Error(s);

    const pergunta = m.digitar(`ssh deploy@${s.ip}`);
    expect(pergunta.pergunta).toMatch(/continue connecting/);
    const entrou = m.digitar('yes');
    expect(entrou.codigo).toBe(0);
    expect(m.terminal.maquina).toBe(s.maquina);

    expect(m.digitar(`git clone ${URL_DO_REPOSITORIO}`).codigo).toBe(0);
    m.digitar('cd almoxarifado');
    expect(m.terminal.cwd).toBe(PASTA_NO_SERVIDOR);
    expect(m.gravar(`${PASTA_NO_SERVIDOR}/.env`, 'SENHA_DO_BANCO=uma-senha-longa-do-servidor\n')).toBe('ok');
    const subida = m.digitar('docker compose up -d --build --wait');
    expect(subida.codigo, texto(subida)).toBe(0);
    m.digitar('exit');
    expect(m.terminal.maquina).toBe(m.casa);

    const cadastro = m.digitar(`curl -s -d nome=Corda -d quantidade=3 http://${s.ip}:8000`);
    expect(texto(cadastro)).toBe('Cadastrado: Corda (3)\n');
    const v = m.visitar(`${s.ip}:8000`);
    expect(v.entrega.tipo === 'resposta' && new TextDecoder().decode(v.entrega.corpo)).toBe('Corda: 3\n');
    expect(m.visitar(SITE).entrega).toMatchObject({ tipo: 'erro', codigo: 6 });
  }, 120_000);
});
