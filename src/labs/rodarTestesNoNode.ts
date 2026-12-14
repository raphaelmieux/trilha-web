import { iniciarNode, pilhaDoPrograma, type OpcoesDoNode, type Pasta } from './nodeSimulado';
import type { Bancos } from './sqliteNoNode';
import { arquivosDeTeste, contagemVazia, escreverArvore, escreverErro, type Contagem, type Falha } from './testesNoNode';

/**
 * O `node --test`: acha os arquivos de teste, roda cada um num processo, e
 * escreve o que o repórter `spec` do Node 22 escreve.
 *
 * As regras estão em `testesNoNode.ts`; aqui mora só o laço, que precisa do
 * motor inteiro — e o motor importa o `node:test`, então os dois não cabem
 * no mesmo arquivo sem fechar um laço de importação.
 */

export interface TesteRodado { arquivo: string; nome: string; estado: 'ok' | 'falhou' | 'cancelado' | 'pulado' }

export interface ResultadoDosTestesNode {
  saida: string;
  /** O código de saída: 1 quando algum teste falhou ou algum arquivo não terminou. */
  codigo: number;
  contagem: Contagem;
  arquivos: string[];
  /** Os testes, folha a folha, para a conferência ler sem interpretar o texto. */
  testes: TesteRodado[];
  pasta: Pasta;
  bancos: Bancos;
}

const dur = (ms: number) => `(${ms.toFixed(6).replace(/\.?0+$/, '') || '0'}ms)`;

export async function executarTestesNode(pastaInicial: Pasta, opcoes: OpcoesDoNode = {}): Promise<ResultadoDosTestesNode> {
  const inicio = performance.now();
  let pasta = { ...pastaInicial };
  let bancos: Bancos = { ...(opcoes.bancos ?? {}) };
  const arquivos = arquivosDeTeste(Object.keys(pasta));
  const contagem = contagemVazia();
  const falhas: Falha[] = [];
  const testes: TesteRodado[] = [];
  let saida = '';
  let codigo = 0;

  for (const arquivo of arquivos) {
    const t0 = performance.now();
    const p = await iniciarNode(pasta, arquivo, { ...opcoes, bancos });
    const r = p.resultado();
    const { arvore } = p.testes();
    const ficouOuvindo = p.vivo();
    p.parar();
    const fim = p.resultado();
    pasta = fim.pasta;
    bancos = fim.bancos;
    saida += r.saida;
    if (r.erro) {
      /* O arquivo caiu ao carregar: o Node mostra o erro do processo e conta
         o arquivo inteiro como um teste que falhou. */
      saida += `${r.erro}\n\nNode.js v22.13.0\n`;
      const ms = performance.now() - t0;
      saida += `✖ ${arquivo} ${dur(ms)}\n`;
      contagem.tests++;
      contagem.fail++;
      falhas.push({ lugar: { arquivo, linha: 1, coluna: 1 }, nome: arquivo, ms, erro: 'test failed', arquivo });
      testes.push({ arquivo, nome: arquivo, estado: 'falhou' });
      codigo = 1;
      continue;
    }
    const linhas = escreverArvore(arvore, arquivo, contagem, falhas);
    if (linhas.length > 0) saida += `${linhas.join('\n')}\n`;
    const folhas = (n: typeof arvore): void => {
      for (const f of n.filhos) {
        if (f.tipo === 'suite' || f.filhos.length > 0) folhas(f);
        else testes.push({ arquivo, nome: f.nome, estado: f.estado ?? 'cancelado' });
      }
    };
    folhas(arvore);
    if (ficouOuvindo) {
      saida += `[simulador] ${arquivo} deixou um servidor ouvindo: o node --test ficaria esperando por ele até o Ctrl+C. `
        + 'Feche o servidor no fim dos testes — servidor.close() num after().\n';
      codigo = 1;
    }
  }

  if (contagem.fail > 0 || contagem.cancelled > 0) codigo = 1;
  saida += [
    `ℹ tests ${contagem.tests}`, `ℹ suites ${contagem.suites}`, `ℹ pass ${contagem.pass}`, `ℹ fail ${contagem.fail}`,
    `ℹ cancelled ${contagem.cancelled}`, `ℹ skipped ${contagem.skipped}`, `ℹ todo ${contagem.todo}`,
    `ℹ duration_ms ${(performance.now() - inicio).toFixed(6)}`,
  ].join('\n') + '\n';

  if (falhas.length > 0) {
    const blocos = falhas.map(f => {
      const onde = f.lugar ? `test at ${f.lugar.arquivo}:${f.lugar.linha}:${f.lugar.coluna}\n` : '';
      return `${onde}✖ ${f.nome} ${dur(f.ms)}\n${escreverErro(f.erro, e => pilhaDoPrograma(e, pasta)).join('\n')}`;
    });
    saida += `\n✖ failing tests:\n\n${blocos.join('\n\n')}\n`;
  }
  return { saida, codigo, contagem, arquivos, testes, pasta, bancos };
}
