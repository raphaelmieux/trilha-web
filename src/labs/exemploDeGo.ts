import { interpretarGo, estadoInicialGo, type EstadoDoGo, type ExecucaoDoGo } from './terminalDoGo';
import type { ProcessoGo } from './goServidor';
import { corpoMostrado } from './exemploDeServidor';
import type { PastaGo } from './goSimulado';

/**
 * O que o quadro ao lado do exemplo de Go mostra, e como se confere.
 *
 * É o terminal do laboratório da CC-SI003, com a cantina no lugar do clube:
 * a pasta tem o `go.mod` do módulo `cantina` e o `main.go` do exemplo, e os
 * passos são os comandos que se digitariam — `go build` e `./cantina`, se o
 * tópico não disser outros. Com erro de compilação, nada roda depois do
 * `go build`, que é a lição da vereda.
 *
 * Um passo que começa por um método (`GET /cardapio`) é um pedido ao serviço
 * que o comando anterior deixou de pé, e sai como a troca da CC-BE001: o que
 * foi pedido, e o código e o corpo que voltaram. No fim o serviço é parado,
 * e o Ctrl+C não aparece — o quadro mostra o que interessa.
 *
 * `exemplosDeGo.test.ts` monta isto do simulador e cobra o texto da lição; e
 * roda os mesmos comandos e pedidos no Go de verdade. O tempo medido é a
 * exceção, e é da máquina: a comparação troca as durações dos dois lados.
 */

export const MODULO_DO_EXEMPLO_GO = 'cantina';
export const GO_MOD_DO_EXEMPLO = `module ${MODULO_DO_EXEMPLO_GO}\n\ngo 1.24.7\n`;
export const PASSOS_PADRAO_GO = ['go build', './cantina'];
export const PORTA_DO_EXEMPLO_GO = 8080;

/** O passo é um pedido HTTP, e não um comando. */
export const ehPedido = (passo: string) => /^(GET|POST|PUT|PATCH|DELETE|HEAD) \//.test(passo);

/** O pedido escrito numa linha: o método, o caminho e, quando houver, o corpo em JSON. */
export function lerPedidoGo(passo: string): { metodo: string; caminho: string; corpo: string } {
  const m = /^([A-Z]+) (\S+)(?: (.+))?$/.exec(passo.trim());
  if (!m) throw new Error(`Pedido de exemplo ilegível: ${passo}`);
  return { metodo: m[1], caminho: m[2], corpo: m[3] ?? '' };
}

export const pastaDoExemploGo = (codigo: string): PastaGo => ({ 'go.mod': GO_MOD_DO_EXEMPLO, 'main.go': codigo });

export interface PassoDoExemploGo { passo: string; texto: string; execucao?: ExecucaoDoGo }

/** Os passos, rodados no simulador; cada um com o que o terminal escreveu. */
export function rodarExemploGo(codigo: string, op: { entrada?: string[]; passos?: string[] } = {}): PassoDoExemploGo[] {
  let arquivos = pastaDoExemploGo(codigo);
  let estado: EstadoDoGo = estadoInicialGo();
  let servidor: { p: ProcessoGo; execucao: ExecucaoDoGo } | null = null;
  const entrada = (op.entrada ?? []).map(l => `${l}\n`).join('');
  const feitos: PassoDoExemploGo[] = [];
  try {
    for (const passo of op.passos ?? PASSOS_PADRAO_GO) {
      if (ehPedido(passo)) {
        const q = lerPedidoGo(passo);
        const cabecalhos: [string, string][] = q.corpo ? [['Content-Type', 'application/json']] : [];
        const r = servidor
          ? servidor.p.pedir({ metodo: q.metodo, caminho: q.caminho, porta: PORTA_DO_EXEMPLO_GO, cabecalhos, corpo: q.corpo })
          : { falha: 'recusado' as const, mensagem: '' };
        if ('falha' in r) { feitos.push({ passo, texto: `→ ${passo}\n✕ sem resposta` }); continue; }
        const corpo = corpoMostrado(r);
        feitos.push({ passo, texto: `→ ${passo}\n← ${r.status} ${r.mensagem}${corpo ? `\n${corpo}` : ''}` });
        continue;
      }
      if (servidor) { servidor.p.parar(); servidor = null; }
      const a = interpretarGo(passo, { arquivos, estado, entrada });
      estado = a.estado;
      if (a.arquivos) arquivos = a.arquivos;
      if (a.servidor && a.execucao) servidor = { p: a.servidor, execucao: a.execucao };
      const saida = a.terminal.map(t => t.t).join('').replace(/\n+$/, '');
      feitos.push({ passo, texto: saida ? `$ ${passo}\n${saida}` : `$ ${passo}`, execucao: a.execucao });
      if (a.execucao && !a.execucao.compilou && (a.execucao.comando === 'build' || a.execucao.comando === 'run')) break;
    }
  } finally {
    servidor?.p.parar();
  }
  return feitos;
}

/** O texto do quadro: os comandos colados, e cada troca separada por uma linha em branco. */
export function terminalDoExemploGo(codigo: string, op: { entrada?: string[]; passos?: string[] } = {}): string {
  const feitos = rodarExemploGo(codigo, op);
  const partes: string[] = [];
  for (const f of feitos) {
    if (ehPedido(f.passo) || (partes.length && ehPedido(feitos[feitos.indexOf(f) - 1]?.passo ?? ''))) partes.push(`\n${f.texto}`);
    else partes.push(f.texto);
  }
  return partes.join('\n');
}

