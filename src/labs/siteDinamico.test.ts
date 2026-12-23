import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { iniciarNode, lerArquivoDeAmbiente, type Pasta } from './nodeSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { PedidoHttp } from './servidorSimulado';
import { normalizar, rodarServidorDeVerdade } from './servidorDeVerdade';
import { fontesDe, rodarCenario, type ContextoDoServidor, type PedidoDoCliente, type Subir } from './metasDaCcBe001';
import { pedidoDoFormulario, pedidoGet } from './navegadorDoServidor';
import {
  ANA, DEFINICAO_DO_SITE_DINAMICO, METAS_DO_SITE, PASTA_DO_SITE, ZE,
  formasAbertas, formulariosDe, linksDe, noBanco, textoDaPagina, usaHash,
} from './siteDinamico';
import { SERVIDOR_DO_SITE_DINAMICO } from './referenciasDaAp064';

/*
  A página dinâmica da AP064, pelo motor.

  Nenhuma tarefa abre feita; a referência fecha todas; e os caminhos errados
  que a lição existe para mostrar — o número escrito à mão, o banco na
  memória, a senha guardada como veio, o e-mail repetido sem tratar, a
  mensagem do contato na página pública, o SQL colado e o servidor velho no
  navegador — deixam a tarefa deles vermelha. A referência responde o mesmo
  no Express de verdade.
*/

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = await initSqlJs(); });

const subir: Subir = async (pasta, principal, opcoes) => {
  const p = await iniciarNode(pasta, principal, { ...opcoes, sqlite: SQL });
  return {
    pedir: x => p.pedir(x),
    parar: () => p.parar(),
    estado: () => { const r = p.resultado(); return { saida: r.saida, erro: r.erro, bancos: r.bancos, rotas: r.rotas, vivo: p.vivo() }; },
  };
};

const MODULOS = { express: '5.1.0' };
const vazio = (arquivos: Pasta): ContextoDoServidor => ({ arquivos, modulos: MODULOS, cenarios: null, cliente: [], comandos: [], colecao: [] });

async function conferir(ctx: ContextoDoServidor): Promise<ContextoDoServidor> {
  const cenarios: NonNullable<ContextoDoServidor['cenarios']> = {};
  for (const c of DEFINICAO_DO_SITE_DINAMICO.cenarios) cenarios[c.id] = await rodarCenario(c, ctx.arquivos, ctx.modulos, subir, lerArquivoDeAmbiente);
  return { ...ctx, cenarios };
}

/** O que a pessoa faz no navegador: sobe o servidor com estes arquivos e manda estes pedidos. */
async function noNavegador(arquivos: Pasta, pedidos: PedidoHttp[]): Promise<PedidoDoCliente[]> {
  const p = await iniciarNode(arquivos, 'servidor.js', { modulos: MODULOS, sqlite: SQL });
  const r: PedidoDoCliente[] = [];
  for (const pedido of pedidos) r.push({ pedido, resposta: await p.pedir(pedido), execucao: 1, fontes: fontesDe(arquivos) });
  p.parar();
  return r;
}

const cadastroPeloNavegador = [
  pedidoGet('/'), pedidoGet('/cadastro'),
  pedidoDoFormulario('post', '/cadastro', [['nome', 'Lia Campos'], ['email', 'lia.campos@clube.org.br'], ['senha', 'Ipe-roxo-2026']], '/cadastro')!,
];

const REFERENCIA: Pasta = { ...PASTA_DO_SITE, 'servidor.js': SERVIDOR_DO_SITE_DINAMICO };
const feitas = (ctx: ContextoDoServidor) => METAS_DO_SITE.filter(m => m.feita(ctx)).map(m => m.id);
const todas = METAS_DO_SITE.map(m => m.id);
const trocar = (de: string, para: string) => {
  expect(SERVIDOR_DO_SITE_DINAMICO, `a referência não tem ${de}`).toContain(de);
  return { ...REFERENCIA, 'servidor.js': SERVIDOR_DO_SITE_DINAMICO.replace(de, para) };
};

describe('a página dinâmica da AP064', () => {
  it('toda tarefa tem passo a passo', () => {
    expect(METAS_DO_SITE.length).toBe(8);
    for (const m of METAS_DO_SITE) expect(m.passos.length, m.id).toBeGreaterThan(0);
  });

  it('abre com a lista inteira vermelha, antes e depois de conferir', async () => {
    expect(feitas(vazio(PASTA_DO_SITE))).toEqual([]);
    const ctx = await conferir(vazio(PASTA_DO_SITE));
    expect(ctx.cenarios!.site.subiu).toBe(true);
    expect(feitas(ctx)).toEqual([]);
    expect(feitas({ ...ctx, cliente: await noNavegador(PASTA_DO_SITE, cadastroPeloNavegador) })).toEqual([]);
  });

  it('a referência fecha a lista inteira', async () => {
    const ctx = await conferir({ ...vazio(REFERENCIA), cliente: await noNavegador(REFERENCIA, cadastroPeloNavegador) });
    expect(feitas(ctx)).toEqual(todas);
  });

  it('a senha da referência não está no banco em forma nenhuma que se desfaça', async () => {
    const ctx = await conferir(vazio(REFERENCIA));
    expect(noBanco(ctx.cenarios!.site.bancos, ANA.email)).toBe(true);
    for (const f of formasAbertas(ANA.senha)) expect(noBanco(ctx.cenarios!.site.bancos, f), f).toBe(false);
    expect(usaHash(SERVIDOR_DO_SITE_DINAMICO)).toBe(true);
    expect(usaHash("// const { scryptSync } = require('node:crypto'); scryptSync(senha)")).toBe(false);
  });
});

describe('os caminhos errados', () => {
  it('o número escrito à mão na página inicial', async () => {
    const ctx = await conferir(vazio(trocar("const { total } = banco.prepare('SELECT COUNT(*) AS total FROM usuarios').get();", 'const total = 1;')));
    expect(feitas(ctx)).not.toContain('inicio');
  });

  it('o banco na memória, que esquece tudo ao subir de novo', async () => {
    const ctx = await conferir(vazio(trocar("new DatabaseSync('clube.db')", "new DatabaseSync(':memory:')")));
    expect(feitas(ctx)).not.toContain('cadastra');
    expect(METAS_DO_SITE.find(m => m.id === 'cadastra')!.motivo!(ctx)).toMatch(/na memória/);
  });

  it('a senha guardada como foi digitada', async () => {
    const ctx = await conferir(vazio(trocar("sal + ':' + hash", 'senha')));
    expect(feitas(ctx)).not.toContain('senha');
    expect(METAS_DO_SITE.find(m => m.id === 'senha')!.motivo!(ctx)).toMatch(/do jeito que foi digitada/);
  });

  it('a senha em base64, que se desfaz', async () => {
    const ctx = await conferir(vazio(trocar("sal + ':' + hash", "Buffer.from(senha).toString('base64')")));
    expect(feitas(ctx)).not.toContain('senha');
  });

  it('o e-mail repetido sem tratar, que o banco recusa e vira 500', async () => {
    const ctx = await conferir(vazio(trocar(`  if (banco.prepare('SELECT id FROM usuarios WHERE email = ?').get(email)) {
    return res.status(409).send(formularioDeCadastro('Este e-mail já está cadastrado.'));
  }
`, '')));
    expect(feitas(ctx)).not.toContain('confere');
    expect(METAS_DO_SITE.find(m => m.id === 'confere')!.motivo!(ctx)).toMatch(/500/);
  });

  it('a mensagem do contato mostrada na página pública', async () => {
    const ctx = await conferir(vazio(trocar("res.send(pagina('Início', `<p>Bem-vindo ao site do clube!</p>",
      "const ultimas = banco.prepare('SELECT mensagem FROM contatos').all().map(c => escapar(c.mensagem)).join(' ');\n  res.send(pagina('Início', `<p>Bem-vindo ao site do clube! ${ultimas}</p>")));
    expect(feitas(ctx)).not.toContain('contato');
  });

  it('o SQL colado, que o apóstrofo quebra', async () => {
    const ctx = await conferir(vazio(trocar("banco.prepare('INSERT INTO usuarios (nome, email, senha) VALUES (?, ?, ?)').run(nome, email, sal + ':' + hash);",
      "banco.exec(\"INSERT INTO usuarios (nome, email, senha) VALUES ('\" + nome + \"', '\" + email + \"', '\" + sal + ':' + hash + \"')\");")));
    expect(feitas(ctx)).not.toContain('aspas');
    expect(feitas(ctx)).toContain('cadastra');
    expect(METAS_DO_SITE.find(m => m.id === 'aspas')!.motivo!(ctx)).toContain(ZE.nome);
  });

  it('o navegador falando com um servidor de antes da mudança', async () => {
    const velho = await noNavegador(PASTA_DO_SITE, [pedidoGet('/')]);
    const ctx = await conferir({ ...vazio(REFERENCIA), cliente: [...velho, ...await noNavegador(trocar('Bem-vindo ao site', 'Olá'), cadastroPeloNavegador)] });
    expect(feitas(ctx)).not.toContain('navegador');
    expect(METAS_DO_SITE.find(m => m.id === 'navegador')!.motivo!(ctx)).toMatch(/Ctrl\+C/);
  });
});

describe('as leituras da página', () => {
  it('acham os links resolvidos e os formulários com os campos', () => {
    const html = '<a href="cadastro">x</a><a href="/contato?x=1">y</a><form action="/cadastro" method=POST><input name="nome"><input type="password" name="senha"><textarea name="m"></textarea></form>';
    expect(linksDe(html)).toEqual(['/cadastro', '/contato']);
    expect(formulariosDe(html)).toEqual([{ metodo: 'post', acao: '/cadastro', campos: [{ nome: 'nome', tipo: 'text' }, { nome: 'senha', tipo: 'password' }, { nome: 'm', tipo: 'textarea' }] }]);
    expect(textoDaPagina('<style>p{}</style><p>3&nbsp;desbravadores</p>')).toBe('3 desbravadores');
  });
});

/*
  E a referência responde o mesmo no Express de verdade, cenário a cenário,
  com o reinício. Sem isto uma tarefa fecharia por um comportamento que só o
  simulado tem.
*/
describe('a referência no Express de verdade', () => {
  it('responde o mesmo que no simulado, em todo cenário', async () => {
    for (const c of DEFINICAO_DO_SITE_DINAMICO.cenarios) {
      const sim = await rodarCenario(c, REFERENCIA, MODULOS, subir, lerArquivoDeAmbiente);
      const a = await rodarServidorDeVerdade(REFERENCIA, 'servidor.js', c.pedidos);
      const b = c.depoisDeReiniciar ? await rodarServidorDeVerdade(REFERENCIA, 'servidor.js', c.depoisDeReiniciar, { bancos: a.bancos }) : null;
      expect([...sim.respostas, ...sim.reinicio].map(normalizar), c.id).toEqual([...a.respostas, ...(b?.respostas ?? [])].map(normalizar));
    }
  }, 60000);
});
