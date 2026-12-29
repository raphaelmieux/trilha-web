import { describe, it, expect, beforeAll } from 'vitest';
import { writeFileSync, readFileSync } from 'node:fs';
import { bashC, digitar, novoTerminal } from './bashSimulado';
import { CASOS_DOCKER, dockerDoCaso, esperadoDe, rodarNoSimulador, sistemaDoCasoDocker } from './casosDeDocker';
import { dockerDisponivel, limparDocker, normalizarDocker, PROJETO, rodarNoDocker } from './dockerDeVerdade';
import { tabela, tamanhoHumano, duracaoHumana } from './dockerEstado';
import { andarRelogio, interromperCompose, interromperPrimeiroPlano, programasDoDocker } from './dockerSimulado';
import { carregarPyodide } from './pyodideDeTeste';
import type { PythonDoContainer } from './pythonNoContainer';
import type { MotorSqlJs } from './sqliteNoNode';
import initSqlJs from 'sql.js';

/*
  O Docker da CC-IE002, conferido duas vezes — pela razão do bash, do gcc e
  dos outros simuladores.

  Cada caso de `casosDeDocker.ts` diz o que o Docker 29.9.3 escreve em cada
  linha: a saída, o erro e o código, já sem o que muda de máquina para
  máquina. O simulador tem de escrever o mesmo — e o Docker de verdade
  também, rodando as mesmas linhas no CI. Se discordam, a lição ensina a
  reconhecer uma mensagem que o computador do clube não vai mostrar.

  Para refazer os esperados numa máquina com o Docker e as imagens do CI:
  GERAR_DOCKER=1 DOCKER_LOCAL=1 npx vitest run src/labs/dockerSimulado.test.ts
  Com GERAR_SO="nome|outro", só os casos cujo nome começa por um desses são refeitos.
*/

let py: PythonDoContainer;
let sqlite: MotorSqlJs;
beforeAll(async () => {
  py = await carregarPyodide() as unknown as PythonDoContainer;
  sqlite = (await initSqlJs()) as unknown as MotorSqlJs;
}, 60_000);

describe('o simulador de Docker escreve o que o Docker escreve', () => {
  it('tem casos de run, de build, de volume, de rede e de erro', () => {
    expect(CASOS_DOCKER.length).toBeGreaterThanOrEqual(45);
    const linhas = CASOS_DOCKER.flatMap(c => c.passos.map(p => p.linha));
    for (const sub of ['docker run', 'docker build', 'docker volume', 'docker exec', 'docker logs', 'curl', '-v ', '-p ']) {
      expect(linhas.some(l => l.includes(sub)), sub).toBe(true);
    }
    for (const c of CASOS_DOCKER) expect(esperadoDe(c), c.nome).toBeDefined();
  });

  for (const c of CASOS_DOCKER) {
    it(c.nome, () => {
      const r = rodarNoSimulador(c, py, sqlite);
      const e = esperadoDe(c)!;
      expect(r.length).toBe(e.length);
      r.forEach((p, i) => {
        const nome = `${c.nome} [${c.passos[i].linha}]`;
        expect(p.saida, nome).toBe(e[i].saida);
        expect(p.erro, nome).toBe(e[i].erro);
        expect(p.codigo, nome).toBe(e[i].codigo);
      });
    });
  }
});

describe('a normalização do Docker de verdade', () => {
  it('tira o que o runner lento escreve a mais, que é o mesmo passo visto de novo', () => {
    const lento = '#8 [4/5] RUN pip install x\n#8 0.512 aviso\n#8 0.613 \n#8 DONE 0.7s\n\n#4 resolve docker.io/library/python:3.12-slim@sha256:' + 'a'.repeat(64) + '\n#4 resolve docker.io/library/python:3.12-slim@sha256:' + 'a'.repeat(64) + ' 0.0s done';
    expect(normalizarDocker(lento)).toBe('#8 [4/5] RUN pip install x\n#8 <T> aviso\n#8 DONE <T>\n\n#4 resolve docker.io/library/python:3.12-slim@sha256:<H> done');
  });

  it('tira o "transferring" que o runner lento escreve antes de saber o tamanho', () => {
    expect(normalizarDocker('#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile:\n#1 transferring dockerfile: 168B done\n#1 DONE 0.0s')).toBe('#1 [internal] load build definition from Dockerfile\n#1 transferring dockerfile: 168B done\n#1 DONE <T>');
    expect(normalizarDocker('#3 [internal] load .dockerignore\n#3 transferring context:\n#3 transferring context: 2B done')).toBe('#3 [internal] load .dockerignore\n#3 transferring context: <N>B done');
  });

  it('põe o aviso do root depois do "Successfully installed", em qualquer ordem em que os dois canos chegarem', () => {
    const aviso = "#8 0.9 WARNING: Running pip as the 'root' user can result in broken permissions.";
    const instalou = '#8 0.9 Successfully installed psycopg-3.2.3';
    const certo = "#8 <T> Successfully installed psycopg-3.2.3\n#8 <T> WARNING: Running pip as the 'root' user can result in broken permissions.\n#8 DONE <T>";
    expect(normalizarDocker(`${aviso}\n${instalou}\n#8 DONE 1.0s`)).toBe(certo);
    expect(normalizarDocker(`${instalou}\n${aviso}\n#8 DONE 1.0s`)).toBe(certo);
  });

  it('lê a porta ocupada no IPv6 como a do IPv4', () => {
    expect(normalizarDocker('Bind for :::8080 failed: port is already allocated')).toBe('Bind for 0.0.0.0:8080 failed: port is already allocated');
  });

  it('põe o aviso do pg_ctl na frente da primeira linha de log, onde quer que ele tenha caído', () => {
    const lento = '\n2026-12-22 15:16:00.123 UTC [61] LOG:  received fast shutdown request\nwaiting for server to shut down....2026-12-22 15:16:00.124 UTC [61] LOG:  aborting any active transactions\n';
    expect(normalizarDocker(lento)).toBe('\nwaiting for server to shut down...<DATA> [<PID>] LOG:  received fast shutdown request\n<DATA> [<PID>] LOG:  aborting any active transactions\n');
  });

  it('tira o "Healthy" que corre com a saída de outro contêiner na mesma espera', () => {
    const comO = ' Container p-banco-1 Waiting \n Container p-banco-1 Healthy \n Container p-web-1 Waiting \ncontainer p-web-1 exited (1)\n';
    const semO = ' Container p-banco-1 Waiting \n Container p-web-1 Waiting \ncontainer p-web-1 exited (1)\n';
    expect(normalizarDocker(comO)).toBe(semO);
    expect(normalizarDocker(semO)).toBe(semO);
    /* Espera que termina bem continua com o "Healthy": é a que o depends_on lê. */
    const bem = ' Container p-banco-1 Waiting \n Container p-banco-1 Healthy \n Container p-web-1 Starting \n';
    expect(normalizarDocker(bem)).toBe(bem);
  });
});

describe.runIf(dockerDisponivel())('o Docker de verdade escreve o que os casos dizem', () => {
  beforeAll(() => limparDocker(), 60_000);
  for (const c of CASOS_DOCKER) {
    it(c.nome, () => {
      const r = rodarNoDocker(c.arquivos ?? {}, c.passos, c.pastas);
      const e = esperadoDe(c)!;
      r.forEach((p, i) => {
        const nome = `${c.nome} [${c.passos[i].linha}]`;
        expect(p.saida, nome).toBe(e[i].saida);
        expect(p.erro, nome).toBe(e[i].erro);
        expect(p.codigo, nome).toBe(e[i].codigo);
      });
    }, 180_000);
  }

  it.runIf(!!process.env.GERAR_DOCKER)('gera os esperados', () => {
    const arquivo = 'src/labs/casosDeDockerEsperados.ts';
    const cab = readFileSync(arquivo, 'utf8').split('export const')[0];
    /* GERAR_SO="nome|outro" refaz só os casos que começam por esses nomes, e guarda os outros como estão. */
    const so = process.env.GERAR_SO?.split('|');
    const corpo = CASOS_DOCKER.map(c => {
      const r = so && !so.some(n => c.nome.startsWith(n)) ? esperadoDe(c)! : rodarNoDocker(c.arquivos ?? {}, c.passos, c.pastas);
      return `  ${JSON.stringify(c.nome)}: [\n${r.map(p => `    { saida: ${JSON.stringify(p.saida)}, erro: ${JSON.stringify(p.erro)}, codigo: ${p.codigo} },`).join('\n')}\n  ],`;
    }).join('\n');
    writeFileSync(arquivo, `${cab}export const ESPERADOS_DO_DOCKER: Record<string, PassoFeito[]> = {\n${corpo}\n};\n`);
  }, 900_000);
});

/* ── O que só o simulador tem, e por isso só ele confere ──────────────────── */

describe('as contas que a tela faz como o Docker', () => {
  it('a tabela do docker ps tem três espaços de folga e a última coluna solta', () => {
    /* Um docker ps -a de verdade, copiado como saiu: a tabela das travas normaliza os espaços, esta não. */
    const real = 'CONTAINER ID   IMAGE               COMMAND                  CREATED        STATUS                              PORTS     NAMES\n'
      + '20efb7431480   python:3.12-slim    "echo fim"               1 second ago   Exited (0) Less than a second ago             feito\n'
      + '0fab3cdf2b00   nginx:1.27-alpine   "/docker-entrypoint.…"   1 second ago   Exited (0) Less than a second ago             web\n';
    expect(tabela([
      ['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES'],
      ['20efb7431480', 'python:3.12-slim', '"echo fim"', '1 second ago', 'Exited (0) Less than a second ago', '', 'feito'],
      ['0fab3cdf2b00', 'nginx:1.27-alpine', '"/docker-entrypoint.…"', '1 second ago', 'Exited (0) Less than a second ago', '', 'web'],
    ])).toBe(real);
  });

  it('o tamanho e a duração são os do go-units', () => {
    expect(tamanhoHumano(25_900)).toBe('25.9kB');
    expect(tamanhoHumano(180_000_000)).toBe('180MB');
    expect(tamanhoHumano(9_490)).toBe('9.49kB');
    expect(duracaoHumana(0)).toBe('Less than a second');
    expect(duracaoHumana(1)).toBe('1 second');
    expect(duracaoHumana(45)).toBe('45 seconds');
    expect(duracaoHumana(70)).toBe('About a minute');
  });
});

describe('o terminal preso a um contêiner', () => {
  it('o nginx sem -d prende o terminal até o Ctrl+C, e o Ctrl+C o para', () => {
    const sis = sistemaDoCasoDocker({});
    const d = dockerDoCaso(sis);
    const externos = programasDoDocker(d, { python: py });
    const sh = novoTerminal(sis, PROJETO);
    const r = digitar(sh, 'docker run --name site -p 8080:80 nginx:1.27-alpine', { externos });
    expect(r.saida).toContain('Configuration complete; ready for start up');
    expect(d.primeiroPlano).toBeDefined();
    const c = interromperPrimeiroPlano(d);
    expect(c?.nome).toBe('site');
    expect(d.primeiroPlano).toBeUndefined();
    expect(digitar(sh, "docker ps -a --format '{{.Names}} {{.Status}}'", { externos }).saida).toMatch(/^site Exited \(0\)/);
  });

  it('o compose up sem -d prende o terminal, e o Ctrl+C para os contêineres', () => {
    const sis = sistemaDoCasoDocker({ arquivos: { 'compose.yaml': 'services:\n  site:\n    image: nginx:1.27-alpine\n' } });
    const d = dockerDoCaso(sis);
    const externos = programasDoDocker(d, { python: py });
    const sh = novoTerminal(sis, PROJETO);
    const r = digitar(sh, 'docker compose up', { externos });
    expect(r.saida).toMatch(/^Attaching to site-1\nsite-1 {2}\| \/docker-entrypoint\.sh: /);
    expect(r.erro).toContain(' Container projeto-site-1 Started \nsite-1  | ');
    expect(d.composeNaFrente).toBeDefined();
    let erro = '';
    expect(interromperCompose(d, { escrever: (_fd, t) => { erro += t; } })).toBe(true);
    expect(erro).toBe(' Compose Stopping Gracefully Stopping... press Ctrl+C again to force\n Container projeto-site-1 Stopping \n Container projeto-site-1 Stopped \n\n');
    expect(digitar(sh, 'docker compose ps -a', { externos }).saida).toMatch(/Exited \(0\)/);
  });

  it('o sleep de um contêiner acaba quando o tempo dele passa', () => {
    const sis = sistemaDoCasoDocker({});
    const d = dockerDoCaso(sis);
    const externos = programasDoDocker(d, { python: py });
    bashC(sis, PROJETO, 'docker run -d --name dorme python:3.12-slim sleep 30', { externos });
    andarRelogio(d, 40);
    expect(d.containers.find(c => c.nome === 'dorme')?.estado).toBe('exited');
    expect(d.containers.find(c => c.nome === 'dorme')?.codigo).toBe(0);
  });

  it('o terminal interativo aceita o -it, e o -i leva a entrada ao programa', () => {
    const sis = sistemaDoCasoDocker({});
    const d = dockerDoCaso(sis);
    const externos = programasDoDocker(d, { python: py });
    const sh = novoTerminal(sis, PROJETO);
    const r = digitar(sh, "docker run --rm -it python:3.12-slim python -c 'print(input(\"Nome: \"))'", { externos, entrada: 'Ana\n' });
    expect(r.erro).toBe('');
    expect(r.saida).toBe('Nome: Ana\n');
  });

  it('a normalização não muda o que já está normalizado', () => {
    for (const c of CASOS_DOCKER) for (const p of esperadoDe(c)!) {
      expect(normalizarDocker(p.saida)).toBe(p.saida);
      expect(normalizarDocker(p.erro)).toBe(p.erro);
    }
  });
});
