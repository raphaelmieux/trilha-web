import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, resolve, relative } from 'node:path';
import { MODULOS_DE_PYTHON } from '../curriculum/sintaxeDePython';
import { QUESTOES_DE_PYTHON } from '../curriculum/questoesDePython';

/*
  A letra do código é a Cascadia Code, embutida, e as ligaduras dela são
  matéria de lição.

  Antes ela só aparecia em quem tinha o Windows 11, e o resto via outra letra,
  sem ligadura. O tópico "O que a tela desenha", da CC002, ensina a ler o ≥ que
  o editor desenha no lugar de `>=` — e só diz a verdade se todo mundo vê o
  mesmo editor. Três coisas desfazem isso em silêncio, e cada uma tem conta
  aqui:

  - o arquivo trocado por um recorte. A fonte tem nome reservado, e a OFL não
    deixa uma versão modificada usar o nome; recortar um subconjunto é
    modificar. A conta é a impressão do arquivo oficial;
  - uma tela de código com `ui-monospace` na frente. O Safari conhece essa
    família, escolhe a letra do sistema, e no iPhone e no Mac o editor deixa de
    juntar os sinais — justamente onde a lição é lida no celular;
  - uma tela de saída juntando sinais. A lição mostra o código desenhando ≥ ao
    lado da saída impressa com as duas teclas, e a diferença entre as duas
    caixas é o que ela ensina. Terminal, console e grade de resultado não
    juntam sinal nenhum, como os programas de verdade.

  A regra que o teste cobra: toda pilha que cita a Cascadia Code ou a põe em
  primeiro lugar (código, que junta), ou desliga as ligaduras na mesma regra
  (saída, que não junta). Não há terceiro caso.
*/

const RAIZ = resolve(__dirname, '../..');

/* Da versão 2407.24 da Microsoft, pasta woff2/static, sem alteração. */
const ARQUIVOS_OFICIAIS: Record<string, string> = {
  'cascadia-code-400.woff2': '55e460d6c9345a4769ed28fc9f01ecc2160a10e95080523f3d340a0d208288c8',
  'cascadia-code-700.woff2': '1e5bfe5183167aacfcae74f06c281b4c524c7fec3da18d277ce300b764647ae4',
};

function arquivosDoCodigo(pasta: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivosDoCodigo(caminho));
    else if (/\.(tsx?|css)$/.test(nome) && !/\.test\.tsx?$/.test(nome)) saida.push(caminho);
  }
  return saida;
}

/** Cada regra de CSS (o miolo entre chaves) cuja pilha de letras cita a Cascadia Code. */
function regrasComACascadia(): { onde: string; pilha: string; regra: string }[] {
  const achadas: { onde: string; pilha: string; regra: string }[] = [];
  for (const arquivo of arquivosDoCodigo(resolve(RAIZ, 'src'))) {
    const texto = readFileSync(arquivo, 'utf8');
    for (const m of texto.matchAll(/font-family:\s*([^;}\n]*'Cascadia Code'[^;}\n]*)/g)) {
      const i = m.index ?? 0;
      const abre = texto.lastIndexOf('{', i);
      const fecha = texto.indexOf('}', i);
      const linha = texto.slice(0, i).split('\n').length;
      achadas.push({
        onde: `${relative(RAIZ, arquivo)}:${linha}`,
        pilha: m[1].trim(),
        regra: texto.slice(abre + 1, fecha),
      });
    }
  }
  return achadas;
}

describe('a letra do código', () => {
  it('é declarada na folha com os arquivos oficiais, inteiros', () => {
    const folha = readFileSync(resolve(RAIZ, 'src/index.css'), 'utf8');
    for (const [nome, impressao] of Object.entries(ARQUIVOS_OFICIAIS)) {
      expect(folha, `a folha não declara ${nome}`).toContain(`/assets/fonts/${nome}`);
      const bytes = readFileSync(resolve(RAIZ, 'public/assets/fonts', nome));
      const calculada = createHash('sha256').update(bytes).digest('hex');
      expect(calculada, `${nome} não é o arquivo oficial — um recorte não pode usar o nome reservado`).toBe(impressao);
    }
  });

  it('viaja com a licença, que diz qual é o nome reservado', () => {
    const licenca = readFileSync(resolve(RAIZ, 'public/assets/fonts/OFL-CascadiaCode.txt'), 'utf8');
    expect(licenca).toContain('Reserved Font Name Cascadia Code');
    expect(licenca).toContain('SIL OPEN FONT LICENSE Version 1.1');
  });

  it('junta sinais no código e não junta na saída', () => {
    const regras = regrasComACascadia();
    // Guarda contra o vazio: uma busca que não achasse nada aprovaria tudo.
    expect(regras.length).toBeGreaterThanOrEqual(10);

    const fora = regras.filter(({ pilha, regra }) => {
      const codigo = pilha.startsWith("'Cascadia Code'");
      const saida = /font-variant-ligatures:\s*none/.test(regra);
      return codigo === saida;
    });
    expect(
      fora.map(r => `${r.onde} — ${r.pilha}`),
      'pilha que nem põe a Cascadia Code em primeiro lugar nem desliga as ligaduras',
    ).toEqual([]);
  });

  it('o editor e o exemplo de código juntam, e a saída do exemplo não', () => {
    const regras = regrasComACascadia();
    const de = (arquivo: string) => regras.filter(r => r.onde.startsWith(arquivo));
    expect(de('src/labs/ide.tsx').some(r => r.pilha.startsWith("'Cascadia Code'"))).toBe(true);
    expect(de('src/components/ui/TextoDaLicao.tsx').every(r => r.pilha.startsWith("'Cascadia Code'"))).toBe(true);
    const exemplo = readFileSync(resolve(RAIZ, 'src/components/ui/ExemploDaTeoria.tsx'), 'utf8');
    const saida = exemplo.slice(exemplo.indexOf('.ex-saida {'));
    expect(saida.slice(0, saida.indexOf('}'))).toMatch(/font-variant-ligatures:\s*none/);
  });
});

describe('a lição que apresenta a ligadura', () => {
  const operadores = MODULOS_DE_PYTHON.find(m => m.id === 'm4')!
    .licoes.find(l => l.id === 'm4-teoria')!;
  const topicos = 'topicos' in operadores ? operadores.topicos! : [];
  const ids = topicos.map(t => t.id);

  it('vem logo depois das comparações e antes do igual duplo', () => {
    const aqui = ids.indexOf('o-que-a-tela-desenha');
    expect(aqui).toBe(ids.indexOf('as-comparacoes') + 1);
    expect(ids.indexOf('igual-e-igual-igual')).toBe(aqui + 1);
  });

  it('diz as teclas em crases separadas, para a própria lição não desenhá-las juntas', () => {
    const topico = topicos.find(t => t.id === 'o-que-a-tela-desenha')!;
    const texto = topico.explicacao.join(' ');
    for (const tecla of ['`>` e depois `=`', '`<` e depois `=`', '`!` e depois `=`']) {
      expect(texto).toContain(tecla);
    }
  });

  it('o exemplo imprime o sinal com as duas teclas, e conta dois caracteres', () => {
    const topico = topicos.find(t => t.id === 'o-que-a-tela-desenha')!;
    expect(topico.exemploSaida?.split('\n')).toEqual(['True', '>=', '2']);
  });

  it('tem questões que cobram a tecla, o caractere copiado e o arquivo', () => {
    const questoes = QUESTOES_DE_PYTHON['m4-teoria'].map(q => q.id);
    expect(questoes).toEqual(expect.arrayContaining(['PY-M4-Q8', 'PY-M4-Q9', 'PY-M4-Q10']));
  });
});
