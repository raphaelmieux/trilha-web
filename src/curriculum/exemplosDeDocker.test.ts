import { describe, it, expect, beforeAll } from 'vitest';
import { writeFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { MODULOS_DE_DOCKER } from './docker';
import { SAIDAS_DOS_EXEMPLOS_DE_DOCKER } from './saidasDosExemplosDeDocker';
import type { TopicoDeVereda } from './veredas';
import { casoDoExemploDocker, PASTA_DO_EXEMPLO_DOCKER, terminalDoExemploDocker } from '../labs/exemploDeDocker';
import { rodarNoSimulador } from '../labs/casosDeDocker';
import { dockerDisponivel, limparDocker, rodarNoDocker } from '../labs/dockerDeVerdade';
import { carregarPyodide } from '../labs/pyodideDeTeste';
import type { PythonDoContainer } from '../labs/pythonNoContainer';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  Cada exemplo de Docker da teoria roda na pasta da cantina, no simulador, e o
  quadro da lição é o terminal que ele escreveu. A saída não se escreve à mão:
  GERAR_EXEMPLOS_DOCKER=1 npx vitest run src/curriculum/exemplosDeDocker.test.ts
  refaz saidasDosExemplosDeDocker.ts.

  No CI, com o Docker 29.9.3 e as imagens do CI, as mesmas linhas rodam no
  Docker de verdade e cada passo tem de dar a mesma saída, o mesmo erro e o
  mesmo código que o simulador, depois da mesma normalização dos casos.
*/

const topicos: TopicoDeVereda[] = MODULOS_DE_DOCKER
  .flatMap(m => m.licoes)
  .flatMap(l => (l.tipo === 'teoria' ? l.topicos : []))
  .filter(t => t.exemploComo === 'docker');

let py: PythonDoContainer;
let sqlite: MotorSqlJs;
beforeAll(async () => {
  py = await carregarPyodide() as unknown as PythonDoContainer;
  sqlite = (await initSqlJs()) as unknown as MotorSqlJs;
}, 60_000);

describe('os exemplos de Docker da teoria', () => {
  it('existem, e cada um roda alguma linha', () => {
    expect(topicos.length).toBeGreaterThanOrEqual(18);
    for (const t of topicos) expect(casoDoExemploDocker(t).passos.length, t.id).toBeGreaterThan(0);
  });

  it.skipIf(!process.env.GERAR_EXEMPLOS_DOCKER)('gera as saídas', () => {
    const saidas: Record<string, string> = {};
    for (const t of topicos) saidas[t.id] = terminalDoExemploDocker(t, py, sqlite);
    const corpo = Object.entries(saidas).map(([id, s]) => `  ${JSON.stringify(id)}: ${JSON.stringify(s)},`).join('\n');
    writeFileSync(new URL('./saidasDosExemplosDeDocker.ts', import.meta.url), `/*
 * O que o terminal de cada exemplo de Docker da teoria mostra, gerado pelo
 * simulador: \`GERAR_EXEMPLOS_DOCKER=1 npx vitest run src/curriculum/exemplosDeDocker.test.ts\`.
 * \`exemplosDeDocker.test.ts\` cobra que o simulador continue escrevendo isto,
 * e que o Docker de verdade escreva o mesmo, normalizado.
 */
export const SAIDAS_DOS_EXEMPLOS_DE_DOCKER: Record<string, string> = {
${corpo}
};
`);
  }, 300_000);

  it.each(topicos.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(t.exemploSaida, 'sem saída gerada').toBeTruthy();
    expect(terminalDoExemploDocker(t, py, sqlite)).toBe(SAIDAS_DOS_EXEMPLOS_DE_DOCKER[t.id]);
  }, 60_000);

  it.skipIf(!dockerDisponivel())('o Docker de verdade escreve o mesmo', () => {
    const diferentes: string[] = [];
    for (const t of topicos) {
      const c = casoDoExemploDocker(t);
      limparDocker();
      const real = rodarNoDocker(c.arquivos ?? {}, c.passos, [], PASTA_DO_EXEMPLO_DOCKER);
      const nosso = rodarNoSimulador(c, py, sqlite);
      c.passos.forEach((p, i) => {
        const a = JSON.stringify(nosso[i]);
        const b = JSON.stringify(real[i]);
        if (a !== b) diferentes.push(`${t.id} · ${p.linha}\n  simulador: ${a}\n  Docker:    ${b}`);
      });
    }
    limparDocker();
    if (diferentes.length) console.log(`::error title=Exemplos de Docker::${diferentes.join('%0A')}`);
    expect(diferentes).toEqual([]);
  }, 1_800_000);
});
