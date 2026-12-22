import { describe, it, expect, beforeAll } from 'vitest';
import initSqlJs from 'sql.js';
import { carregarPyodide } from './pyodideDeTeste';
import { SessaoDeDocker } from './sessaoDeDocker';
import { andarRelogio } from './dockerSimulado';
import { LICOES_DA_CC_IE002, imagensDoComputador, type ContextoDoDocker, type ExecutadoNoDocker, type LicaoDaCcIe002 } from './metasDaCcIe002';
import { REFERENCIAS_DA_CC_IE002, COMPOSE_COMENTADO, DOCKERFILE_DE_REFERENCIA, DOCKERFILE_DO_VOLUME, type PassoDeReferencia } from './referenciasDaCcIe002';
import { ALMOXARIFADO_WEB, COMPOSE_DO_ALMOXARIFADO, COMPOSE_EM_JSON, PROJETO_DA_CC_IE002 } from './computadorDaCcIe002';
import { MUDANCAS_PENDENTES } from './repositorioDoAlmoxarifado';
import type { Contexto } from './dockerProcessos';
import type { PythonDoContainer } from './pythonNoContainer';
import type { MotorSqlJs } from './sqliteNoNode';

/*
  As tarefas da CC-IE002, levadas pelo terminal como a pessoa levaria.

  Nenhuma abre feita, a referência fecha todas, e cada caminho errado que a
  lição existe para mostrar deixa a tarefa dele vermelha: o Dockerfile sem
  versão, o banco de casa dentro da imagem, o pip que roda de novo a cada
  linha mudada, o banco que mora no contêiner e some com ele.
*/

let motor: Contexto;
beforeAll(async () => {
  motor = {
    python: await carregarPyodide() as unknown as PythonDoContainer,
    sqlite: (await initSqlJs()) as unknown as MotorSqlJs,
  };
}, 60_000);

class Laboratorio {
  readonly sessao: SessaoDeDocker;
  readonly executados: ExecutadoNoDocker[] = [];
  private entrada = '';
  constructor(readonly licao: LicaoDaCcIe002) {
    this.sessao = new SessaoDeDocker(LICOES_DA_CC_IE002[licao].inicial(), PROJETO_DA_CC_IE002, motor, imagensDoComputador());
  }
  passo(p: PassoDeReferencia) {
    if ('linha' in p) {
      const r = this.sessao.digitar(p.linha, { entrada: this.entrada });
      const saida = r.trechos.filter(t => t.fd === 1).map(t => t.texto).join('');
      const erro = r.trechos.filter(t => t.fd === 2).map(t => t.texto).join('');
      this.executados.push({ linha: p.linha, cwd: r.cwd, codigo: r.codigo, saida, erro, entrada: this.entrada });
      if (r.preso) this.sessao.interromper();
    } else if ('arquivo' in p) this.sessao.gravar(`${PROJETO_DA_CC_IE002}/${p.arquivo}`, p.conteudo);
    else if ('entrada' in p) this.entrada = p.entrada;
    else andarRelogio(this.sessao.docker, p.esperar);
    return this;
  }
  passos(ps: PassoDeReferencia[]) { for (const p of ps) this.passo(p); return this; }
  get ctx(): ContextoDoDocker { return { sis: this.sessao.sis, docker: this.sessao.docker, executados: this.executados, motor }; }
  feitas() { return LICOES_DA_CC_IE002[this.licao].metas.filter(m => m.feita(this.ctx)).map(m => m.id); }
  feita(id: string) { return LICOES_DA_CC_IE002[this.licao].metas.find(m => m.id === id)!.feita(this.ctx); }
}

const LICOES = Object.keys(LICOES_DA_CC_IE002) as LicaoDaCcIe002[];

describe('as tarefas da CC-IE002', () => {
  for (const licao of LICOES) {
    it(`${licao}: nenhuma abre feita, e a referência fecha todas`, () => {
      const lab = new Laboratorio(licao);
      expect(lab.feitas()).toEqual([]);
      lab.passos(REFERENCIAS_DA_CC_IE002[licao]);
      expect(lab.feitas()).toEqual(LICOES_DA_CC_IE002[licao].metas.map(m => m.id));
    }, 60_000);
  }

  it('toda tarefa tem passo a passo', () => {
    for (const l of LICOES) for (const m of LICOES_DA_CC_IE002[l].metas) expect(m.passos.length, `${l}/${m.id}`).toBeGreaterThan(0);
  });

  it('o nginx sem -p sobe e não serve a página, e o que ficou parado ainda conta', () => {
    const lab = new Laboratorio('imagem-publica').passos([
      { linha: 'docker run -d --name site nginx:1.27-alpine' },
      { linha: 'curl localhost:8080' },
    ]);
    expect(lab.feita('nginx')).toBe(false);
    expect(lab.feita('pagina')).toBe(false);
    lab.passos([{ linha: 'docker stop site' }]);
    expect(lab.feita('limpo')).toBe(false);
  });

  it('o Dockerfile sem versão, ou com a imagem errada, não passa da base', () => {
    for (const from of ['FROM python', 'FROM python:latest', 'FROM nginx:1.27-alpine']) {
      const lab = new Laboratorio('dockerfile').passo({ arquivo: 'Dockerfile', conteudo: `${from}\nWORKDIR /app\nCOPY . .\nCMD ["python", "principal.py"]\n` });
      expect(lab.feita('base'), from).toBe(false);
    }
  });

  it('sem o .dockerignore o banco de casa vai dentro da imagem', () => {
    const lab = new Laboratorio('dockerfile').passos([
      { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DE_REFERENCIA },
      { linha: 'docker build -t almoxarifado .' },
    ]);
    expect(lab.feita('constroi')).toBe(true);
    expect(lab.feita('sem-banco')).toBe(false);
  });

  it('a imagem construída e o Dockerfile apagado depois não valem', () => {
    const lab = new Laboratorio('dockerfile').passos([
      { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DE_REFERENCIA },
      { linha: 'docker build -t almoxarifado .' },
      { linha: 'rm Dockerfile' },
    ]);
    expect(lab.feita('constroi')).toBe(false);
  });

  it('rodar sem -i derruba o programa no primeiro input', () => {
    const lab = new Laboratorio('dockerfile').passos([
      { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DE_REFERENCIA },
      { linha: 'docker build -t almoxarifado .' },
      { linha: 'docker run --rm almoxarifado' },
    ]);
    expect(lab.executados[lab.executados.length - 1].erro).toContain('EOFError');
    expect(lab.feita('rodou')).toBe(false);
  });

  it('o Dockerfile que copia tudo antes do pip não passa na ordem', () => {
    const lab = new Laboratorio('camadas').passos([{ linha: 'docker build -t relatorio:1.0 .' }]);
    expect(lab.feita('relatorio')).toBe(true);
    expect(lab.feita('ordem')).toBe(false);
  });

  it('duas etiquetas na mesma imagem não são duas versões', () => {
    const lab = new Laboratorio('camadas').passos([{ linha: 'docker build -t relatorio:1.0 -t relatorio:1.1 .' }]);
    expect(lab.feita('versoes')).toBe(false);
  });

  it('o banco na camada do contêiner some, e o volume na pasta errada fica vazio', () => {
    const lab = new Laboratorio('volume').passos([
      { linha: 'docker build -t almoxarifado .' },
      { linha: "printf '1\\nBarraca\\n4\\n0\\n' | docker run -i --rm -v estoque:/dados almoxarifado" },
      { linha: "printf '2\\n0\\n' | docker run -i --rm -v estoque:/dados almoxarifado" },
    ]);
    expect(lab.feita('volume')).toBe(false);
    expect(lab.feita('sobreviveu')).toBe(false);
    expect(lab.feita('conferido')).toBe(false);
    lab.passos([
      { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DO_VOLUME },
      { linha: 'docker build -t almoxarifado .' },
    ]);
    expect(lab.feita('conferido')).toBe(true);
  });

  it('o material que a própria linha cadastrou não prova que o volume guardou', () => {
    const lab = new Laboratorio('volume').passos([
      { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DO_VOLUME },
      { linha: 'docker build -t almoxarifado .' },
      { linha: "printf '1\\nBarraca\\n4\\n2\\n0\\n' | docker run -i --rm -v estoque:/dados almoxarifado" },
    ]);
    expect(lab.feita('volume')).toBe(true);
    expect(lab.feita('sobreviveu')).toBe(false);
  });

  it('o JSON copiado para compose.yaml é o mesmo compose, e não é o YAML que a lição pede', () => {
    const lab = new Laboratorio('yaml').passo({ arquivo: 'compose.yaml', conteudo: COMPOSE_EM_JSON });
    expect(lab.feita('equivalente')).toBe(true);
    expect(lab.feita('recuos')).toBe(false);
    expect(lab.feita('comentario')).toBe(false);
    lab.passo({ arquivo: 'compose.yaml', conteudo: COMPOSE_DO_ALMOXARIFADO.replace('retries: 10', 'retries: 3') });
    expect(lab.feita('equivalente')).toBe(false);
    expect(LICOES_DA_CC_IE002.yaml.metas.find(m => m.id === 'equivalente')!.motivo!(lab.ctx)).toContain('services.banco.healthcheck.retries');
    lab.passo({ arquivo: 'compose.yaml', conteudo: COMPOSE_COMENTADO });
    expect(lab.feita('recuos')).toBe(true);
  }, 60_000);

  const SEM_VOLUME = COMPOSE_DO_ALMOXARIFADO.replace('    volumes:\n      - dados:/var/lib/postgresql/data\n', '').replace('volumes:\n  dados:\n', '');
  const SEM_ESPERAR = COMPOSE_DO_ALMOXARIFADO.replace('    depends_on:\n      banco:\n        condition: service_healthy\n', '    depends_on:\n      - banco\n');
  const ENV = { arquivo: '.env', conteudo: ALMOXARIFADO_WEB['.env'] };
  const GITIGNORE = { arquivo: '.gitignore', conteudo: `${MUDANCAS_PENDENTES['.gitignore']}.env\n` };

  it('sem volume o banco não sobrevive ao down, e sem o healthcheck o aplicativo chega antes', () => {
    const lab = new Laboratorio('orquestrar').passos([ENV, GITIGNORE, { arquivo: 'compose.yaml', conteudo: SEM_VOLUME }]);
    expect(lab.feita('sobe')).toBe(true);
    expect(lab.feita('persiste')).toBe(false);
    lab.passo({ arquivo: 'compose.yaml', conteudo: SEM_ESPERAR });
    expect(lab.feita('sobe')).toBe(false);
    expect(lab.feita('espera')).toBe(false);
  }, 60_000);

  it('a senha escrita no compose, ou o .env fora do .gitignore, não passam', () => {
    const literal = COMPOSE_DO_ALMOXARIFADO.split('${SENHA_DO_BANCO}').join('segredo');
    const lab = new Laboratorio('orquestrar').passos([GITIGNORE, { arquivo: 'compose.yaml', conteudo: literal }]);
    expect(lab.feita('sobe')).toBe(true);
    expect(lab.feita('senha')).toBe(false);
    lab.passos([ENV, { arquivo: '.gitignore', conteudo: MUDANCAS_PENDENTES['.gitignore'] }, { arquivo: 'compose.yaml', conteudo: COMPOSE_DO_ALMOXARIFADO }]);
    expect(lab.feita('senha')).toBe(false);
    expect(LICOES_DA_CC_IE002.orquestrar.metas.find(m => m.id === 'senha')!.motivo!(lab.ctx)).toContain('.gitignore');
  }, 60_000);

  it('o --wait não salva o aplicativo que chega antes do banco: ele avisa que caiu', () => {
    const lab = new Laboratorio('diagnosticar').passos([
      { arquivo: 'compose.yaml', conteudo: SEM_ESPERAR },
      { arquivo: 'app.py', conteudo: ALMOXARIFADO_WEB['app.py'] },
      { linha: 'docker compose up -d --build --wait' },
    ]);
    expect(lab.executados[lab.executados.length - 1].codigo).not.toBe(0);
    expect(lab.feita('espera')).toBe(false);
    expect(lab.feita('funciona')).toBe(false);
  }, 60_000);

  it('o PYTHONUNBUFFERED no compose também solta o log', () => {
    const app = ALMOXARIFADO_WEB['app.py'].replace(', flush=True', '');
    const compose = COMPOSE_DO_ALMOXARIFADO.replace('      BANCO_HOST: banco\n', '      BANCO_HOST: banco\n      PYTHONUNBUFFERED: "1"\n');
    const lab = new Laboratorio('diagnosticar').passos([{ arquivo: 'app.py', conteudo: app }, { arquivo: 'compose.yaml', conteudo: compose }]);
    expect(lab.feita('print')).toBe(true);
    expect(lab.feita('funciona')).toBe(true);
  }, 60_000);
});
