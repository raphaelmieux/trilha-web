import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs from 'sql.js';
import { carregarPyodide } from './pyodideDeTeste';
import { LICOES_DA_CC_IE003, mundoDaLicao, type LicaoDaCcIe003 } from './metasDaCcIe003';
import { REFERENCIAS_DA_CC_IE003, aplicar, type PassoDaImplantacao } from './referenciasDaCcIe003';
import type { MundoDaImplantacao } from './mundoDaImplantacao';
import type { Contexto } from './dockerProcessos';
import type { PythonDoContainer } from './pythonNoContainer';
import type { MotorSqlJs } from './sqliteNoNode';

/*
  As tarefas da CC-IE003, levadas pelo terminal e pelos painéis como a
  pessoa levaria. Nenhuma abre feita, a referência fecha todas, e cada
  caminho errado que a lição existe para mostrar deixa a tarefa dele
  vermelha.
*/

let motor: Contexto;
beforeAll(async () => {
  motor = { python: await carregarPyodide() as unknown as PythonDoContainer, sqlite: (await initSqlJs()) as unknown as MotorSqlJs };
}, 60_000);

const LICOES = Object.keys(LICOES_DA_CC_IE003) as LicaoDaCcIe003[];

const estado = (m: MundoDaImplantacao, licao: LicaoDaCcIe003) =>
  Object.fromEntries(LICOES_DA_CC_IE003[licao].metas.map(x => [x.id, x.feita(m)]));

function rodar(licao: LicaoDaCcIe003, passos: PassoDaImplantacao[]) {
  const m = mundoDaLicao(licao, motor);
  aplicar(m, passos);
  return m;
}

const motivo = (m: MundoDaImplantacao, licao: LicaoDaCcIe003, id: string) => LICOES_DA_CC_IE003[licao].metas.find(x => x.id === id)!.motivo?.(m);

describe.each(LICOES)('a lição %s', licao => {
  it('abre sem nenhuma tarefa feita, e cada uma diz o que falta', () => {
    const m = mundoDaLicao(licao, motor);
    for (const meta of LICOES_DA_CC_IE003[licao].metas) {
      expect(meta.feita(m), meta.id).toBe(false);
      expect(meta.motivo?.(m), meta.id).toBeTruthy();
    }
  }, 120_000);

  it('a referência fecha todas as tarefas', () => {
    const m = rodar(licao, REFERENCIAS_DA_CC_IE003[licao]);
    const feitas = estado(m, licao);
    for (const meta of LICOES_DA_CC_IE003[licao].metas) expect(feitas[meta.id], `${meta.id}: ${meta.motivo?.(m)}`).toBe(true);
  }, 120_000);

  it('toda tarefa tem passo a passo', () => {
    for (const meta of LICOES_DA_CC_IE003[licao].metas) expect(meta.passos.length, meta.id).toBeGreaterThan(0);
  });
});

const sem = (passos: PassoDaImplantacao[], tirar: (p: PassoDaImplantacao) => boolean) => passos.filter(p => !tirar(p));
const trocar = (passos: PassoDaImplantacao[], de: (p: PassoDaImplantacao) => boolean, por: PassoDaImplantacao[]) =>
  passos.flatMap(p => (de(p) ? por : [p]));
const linha = (l: string) => (p: PassoDaImplantacao) => 'linha' in p && p.linha === l;
const arquivo = (sufixo: string) => (p: PassoDaImplantacao) => 'arquivo' in p && p.arquivo.endsWith(sufixo);

describe('os caminhos errados', () => {
  const S = REFERENCIAS_DA_CC_IE003.servidor;

  it('o .env copiado de casa com scp leva a senha de desenvolvimento', () => {
    const m = rodar('servidor', trocar(S, arquivo('/.env'), [
      { linha: 'exit' }, { linha: 'scp .env deploy@203.0.113.10:almoxarifado/' }, { linha: 'ssh deploy@203.0.113.10' }, { linha: 'cd almoxarifado' },
    ]));
    expect(estado(m, 'servidor').env).toBe(false);
    expect(motivo(m, 'servidor', 'env')).toMatch(/senha de desenvolvimento/);
  }, 120_000);

  it('a pasta copiada com scp chega sem o git', () => {
    const m = rodar('servidor', trocar(S, linha(`git clone https://github.com/pioneiros/almoxarifado.git`), [
      { linha: 'exit' }, { linha: 'scp -r ~/almoxarifado deploy@203.0.113.10:' }, { linha: 'ssh deploy@203.0.113.10' },
    ]));
    expect(estado(m, 'servidor').clonou).toBe(false);
    expect(motivo(m, 'servidor', 'clonou')).toMatch(/sem o git/);
  }, 120_000);

  const G = REFERENCIAS_DA_CC_IE003.segredos;

  it('trocar a senha só no .env deixa o banco com a antiga, e o aplicativo cai', () => {
    const m = rodar('segredos', sem(G, p => 'linha' in p && p.linha.includes('ALTER USER')));
    expect(estado(m, 'segredos')['senha-nova']).toBe(false);
    expect(motivo(m, 'segredos', 'senha-nova')).toMatch(/commits do GitHub/);
  }, 120_000);

  it('o down -v recomeça o banco com a senha nova, e leva o material do clube junto', () => {
    const m = rodar('segredos', trocar(sem(G, p => 'linha' in p && p.linha.includes('ALTER USER')), linha('docker compose up -d --wait'), [
      { linha: 'docker compose down -v' }, { linha: 'docker compose up -d --wait' },
    ]));
    expect(estado(m, 'segredos')['senha-nova']).toBe(false);
    expect(motivo(m, 'segredos', 'senha-nova')).toMatch(/sumiram/);
  }, 120_000);

  it('tirar o .env do main sem trocar a senha não basta', () => {
    const m = rodar('segredos', G.slice(0, 5));
    expect(estado(m, 'segredos')).toMatchObject({ 'fora-do-repo': true, exemplo: true, 'senha-nova': false });
  }, 120_000);

  it('o git pull apaga o .env que saiu do repositório', () => {
    const m = rodar('segredos', sem(G, arquivo('almoxarifado/.env')));
    expect(motivo(m, 'segredos', 'senha-nova')).toMatch(/ficou sem \.env/);
  }, 120_000);

  const E = REFERENCIAS_DA_CC_IE003.esteira;

  it('a própria chave na esteira não serve', () => {
    const m = rodar('esteira', E.map(p => ('segredoDoArquivo' in p ? { ...p, caminho: '/home/desbravador/.ssh/id_ed25519' } : p)));
    expect(estado(m, 'esteira')['chave-da-esteira']).toBe(false);
    expect(motivo(m, 'esteira', 'chave-da-esteira')).toMatch(/sua própria chave/);
  }, 120_000);

  it('o fluxo que publica sem esperar a verificação reprova, mesmo publicando', () => {
    const m = rodar('esteira', E.map(p => ('arquivo' in p && p.arquivo.endsWith('publicar.yml') ? { ...p, conteudo: p.conteudo.replace('    needs: verificar\n', '') } : p)));
    expect(estado(m, 'esteira')).toMatchObject({ 'verifica-antes': false, 'publicou-sozinha': true });
    expect(motivo(m, 'esteira', 'verifica-antes')).toMatch(/sem esperar/);
  }, 120_000);

  it('a chave escrita sem chmod deixa o ssh da esteira de fora', () => {
    const m = rodar('esteira', E.map(p => ('arquivo' in p && p.arquivo.endsWith('publicar.yml') ? { ...p, conteudo: p.conteudo.replace('          chmod 600 ~/.ssh/id_ed25519\n', '') } : p)));
    expect(estado(m, 'esteira')['publicou-sozinha']).toBe(false);
    expect(motivo(m, 'esteira', 'publicou-sozinha')).toMatch(/falhou/);
  }, 120_000);

  const L = REFERENCIAS_DA_CC_IE003.log;

  it('o conserto feito só no servidor não conta', () => {
    const m = rodar('log', [
      ...L.slice(0, 2),
      { linha: "sed -i 's/quantidade.isdigit():/quantidade.isdigit() or int(quantidade) > 100000:/' app.py" },
      { linha: 'docker compose up -d --build --wait' },
      { linha: 'exit' },
      L[L.length - 1],
    ]);
    expect(estado(m, 'log')).toMatchObject({ consertado: false, 'pela-esteira': false });
    expect(motivo(m, 'log', 'consertado')).toMatch(/do main ainda é o de antes/);
  }, 120_000);

  it('sem o conserto, o código de barras continua derrubando o pedido', () => {
    const m = rodar('log', [L[L.length - 1]]);
    expect(motivo(m, 'log', 'consertado')).toMatch(/do main ainda é o de antes/);
  }, 120_000);

  const B = REFERENCIAS_DA_CC_IE003.backup;

  it('o % na linha do crontab corta o comando, e a cópia da madrugada não sai', () => {
    const m = rodar('backup', trocar(B, p => 'linha' in p && p.linha.includes('crontab -'), [
      { linha: `echo '5 3 * * * cd almoxarifado && docker compose exec -T banco pg_dump -U clube almoxarifado > ~/backups/almoxarifado-$(date +%F).sql' | crontab -` },
    ]));
    expect(estado(m, 'backup').agendada).toBe(false);
    expect(motivo(m, 'backup', 'agendada')).toMatch(/falhou/);
  }, 120_000);

  it('o script sem caminho inteiro no crontab não é achado', () => {
    const m = rodar('backup', trocar(B, p => 'linha' in p && p.linha.includes('crontab -'), [
      { linha: 'echo "5 3 * * * backup.sh" | crontab -' },
    ]));
    expect(estado(m, 'backup').agendada).toBe(false);
  }, 120_000);

  it('a cópia que ficou só no servidor não está fora dele', () => {
    const m = rodar('backup', B.slice(0, -1));
    expect(estado(m, 'backup')).toMatchObject({ script: true, agendada: true, 'fora-do-servidor': false });
  }, 120_000);

  const R = REFERENCIAS_DA_CC_IE003.recuperacao;

  it('o manual sem a seção de restaurar não é manual', () => {
    const m = rodar('recuperacao', R.map(p => ('arquivo' in p && p.arquivo.endsWith('OPERACAO.md') ? { ...p, conteudo: p.conteudo.slice(0, p.conteudo.indexOf('## Restaurar')) } : p)));
    expect(estado(m, 'recuperacao').manual).toBe(false);
    expect(motivo(m, 'recuperacao', 'manual')).toMatch(/restaurar/);
  }, 120_000);

  it('sem mudar o registro, o nome aponta para o servidor que não existe mais', () => {
    const m = rodar('recuperacao', sem(R, p => 'registro' in p));
    expect(motivo(m, 'recuperacao', 'restaurado')).toMatch(/destruído/);
  }, 120_000);

  it('sem a cópia, o servidor novo sobe vazio', () => {
    const m = rodar('recuperacao', sem(R, p => 'linha' in p && p.linha.includes('psql')));
    expect(motivo(m, 'recuperacao', 'restaurado')).toMatch(/material do clube/);
  }, 120_000);

  it('a esteira esquecida não volta sozinha', () => {
    const m = rodar('recuperacao', sem(R, p => 'linha' in p && p.linha.startsWith('cat ~/.ssh/esteira.pub')));
    expect(estado(m, 'recuperacao')).toMatchObject({ restaurado: true, 'esteira-de-volta': false });
  }, 120_000);

  it('passar do tempo deixa o cronômetro vermelho', () => {
    const i = R.findIndex(p => 'destruir' in p);
    const m = rodar('recuperacao', [...R.slice(0, i + 1), { esperar: 60 * 60 }, ...R.slice(i + 1)]);
    expect(estado(m, 'recuperacao')).toMatchObject({ restaurado: true, 'no-tempo': false });
    expect(motivo(m, 'recuperacao', 'no-tempo')).toMatch(/Recomece/);
  }, 120_000);

  const D = REFERENCIAS_DA_CC_IE003.dominio;

  it('sem o registro, o Caddy não consegue o certificado, e o site não abre', () => {
    const m = rodar('dominio', sem(D, p => 'registro' in p));
    expect(estado(m, 'dominio')).toMatchObject({ registro: false, https: false, 'certificado-guardado': false });
  }, 120_000);
});
