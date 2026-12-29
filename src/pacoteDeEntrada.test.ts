import { describe, it, expect } from 'vitest';
import { build, type Metafile } from 'esbuild';

/*
  O pacote de entrada não leva laboratório nem simulador.

  Ele levava: treze megabytes minificados, 3,9 comprimidos, com as trinta
  telas de laboratório e os motores de C, C++, Go, Rust, Java, C#, Kotlin,
  Swift, Dart, bash e Docker — que a tela de entrar e a de verificar um
  Token.Web() baixavam antes de desenhar o primeiro botão. Hoje as páginas de
  quem entrou e cada laboratório chegam por `lazy()`, e o pacote de entrada é
  o currículo e a moldura.

  Isso volta calado. Basta um import de valor no lugar errado — o currículo
  importando uma função das metas de um laboratório, uma tela da moldura
  importando um laboratório — e o motor inteiro volta para a entrada, sem
  erro, sem aviso, com a página funcionando igual: só mais lenta para todo
  mundo. Foi assim que os simuladores tinham entrado, pelas listas de tarefas
  de quatro veredas de projeto (`tarefasDosProjetos.test.ts`).

  A trava monta o pacote com o esbuild, que é o que o Vite usa por baixo, e
  segue só os imports estáticos a partir de `main.tsx`: o que um `import()`
  carrega fica de fora, que é o que o navegador faz.
*/

const PROIBIDOS = [
  /^src\/components\/Laboratorio/,
  /^src\/labs\/.*\.tsx$/,
  /^src\/labs\/\w*(Simulado|Execucao|Analisador|Sintaxe|Lexico|Verificador|Compilador|Nativos|Worker|Runtime)\w*\.ts$/,
  /^src\/labs\/bibliotecas\w*\.ts$/,
  /^src\/labs\/metasDa\w*\.ts$/,
  /* O pano da tela de entrar: setecentas peças desenhadas, que a tela de
     entrar e a de verificar um Token.Web() não podem esperar para mostrar o
     formulário. Ele chega por lazy() depois que o cartão já está na tela. */
  /^src\/components\/entrada\//,
];

async function entradaEstatica(): Promise<string[]> {
  const r = await build({
    entryPoints: ['src/main.tsx'],
    bundle: true, splitting: true, write: false, metafile: true,
    outdir: 'nao-escreve', format: 'esm', platform: 'browser', logLevel: 'silent',
    loader: {
      '.png': 'empty', '.svg': 'empty', '.woff2': 'empty', '.ttf': 'empty', '.wasm': 'empty',
      '.css': 'empty', '.gz': 'empty', '.py': 'text', '.R': 'text',
    },
    external: ['scratch-gui', '*?url', '*?raw', '*?worker', '*?inline',
      'fs', 'fs/promises', 'module', 'path', 'crypto', 'url', 'os', 'child_process', 'node:*'],
    define: { 'import.meta.env': '{}' },
  });
  const m: Metafile = r.metafile;
  // Cada `import()` também sai como ponto de entrada no metafile: a entrada é
  // a que nasceu de `main.tsx`, e não a primeira que aparecer.
  const entrada = Object.keys(m.outputs).find(k => m.outputs[k].entryPoint === 'src/main.tsx');
  if (!entrada) throw new Error('o esbuild não devolveu a entrada');
  const vistos = new Set<string>();
  const fila = [entrada];
  while (fila.length) {
    const k = fila.pop()!;
    if (vistos.has(k)) continue;
    vistos.add(k);
    for (const i of m.outputs[k].imports) if (i.kind === 'import-statement' && m.outputs[i.path]) fila.push(i.path);
  }
  return [...new Set([...vistos].flatMap(k => Object.keys(m.outputs[k].inputs)))];
}

describe('o pacote de entrada', () => {
  it('não leva tela de laboratório, motor de linguagem nem meta de laboratório', async () => {
    const arquivos = await entradaEstatica();
    // A guarda contra o vazio de sempre: uma entrada que não achasse nada
    // passaria por não ter conferido coisa alguma.
    expect(arquivos).toContain('src/App.tsx');
    expect(arquivos).toContain('src/curriculum/veredas.ts');
    expect(arquivos.length).toBeGreaterThan(200);
    const intrusos = arquivos.filter(f => PROIBIDOS.some(p => p.test(f)));
    expect(intrusos).toEqual([]);
  }, 120_000);
});
