import { rodarNoSimuladorCru, type CasoDeDocker } from './casosDeDocker';
import type { PythonDoContainer } from './pythonNoContainer';
import type { MotorSqlJs } from './sqliteNoNode';

/**
 * O que o quadro ao lado do exemplo de Docker mostra, e como se confere.
 *
 * É o terminal do laboratório da CC-IE002, aberto na pasta da cantina, e não
 * na do almoxarifado: os laboratórios empacotam o almoxarifado da CC006, e
 * uma teoria que fizesse o mesmo Dockerfile poria a resposta na lição. A
 * cantina tem três programas — o que soma as vendas, o relatório com o
 * tabulate e o cardápio na web, com o Postgres ao lado —, e cada exemplo usa
 * o que o assunto pede.
 *
 * Quando o tópico traz `exemploArquivo`, o exemplo é aquele arquivo da pasta
 * — o Dockerfile, o compose.yaml — e os pedidos são as linhas digitadas
 * depois de salvá-lo. Sem ele, o exemplo são as próprias linhas.
 *
 * Uma linha `sleep N` espera de verdade dos dois lados: é o tempo que o
 * nginx e o Postgres levam para atender.
 *
 * `exemplosDeDocker.test.ts` monta o quadro do simulador e cobra o texto da
 * lição; e, no CI, roda as mesmas linhas no Docker 29.9.3 de verdade, numa
 * pasta chamada cantina, e compara os dois normalizados.
 */

export {
  PASTA_DO_EXEMPLO_DOCKER, TOTAL_DA_CANTINA, RELATORIO_DA_CANTINA, CARDAPIO_NA_WEB,
  DOCKERFILE_DO_TOTAL, DOCKERFILE_DO_CARDAPIO, COMPOSE_DA_CANTINA, ARQUIVOS_DA_CANTINA_NO_DOCKER,
} from './cantinaNoDocker';
import { ARQUIVOS_DA_CANTINA_NO_DOCKER, PASTA_DO_EXEMPLO_DOCKER } from './cantinaNoDocker';

export interface TopicoDeDocker {
  id: string;
  exemplo?: string;
  exemploArquivo?: string;
  exemploPedidos?: string[];
}

/** O caso que um tópico roda: a pasta da cantina, o arquivo do exemplo salvo nela, e as linhas. */
export function casoDoExemploDocker(t: TopicoDeDocker): CasoDeDocker {
  const arquivos = { ...ARQUIVOS_DA_CANTINA_NO_DOCKER };
  if (t.exemploArquivo) arquivos[t.exemploArquivo] = t.exemplo ?? '';
  const linhas = t.exemploPedidos ?? (t.exemplo ?? '').split('\n').filter(l => l.trim());
  return {
    nome: t.id, pasta: PASTA_DO_EXEMPLO_DOCKER, arquivos,
    passos: linhas.map(linha => {
      const m = /^sleep (\d+)$/.exec(linha);
      return m ? { linha, espera: Number(m[1]) * 1000 } : { linha };
    }),
  };
}

/** O terminal do quadro: cada linha com o prompt, e embaixo o que ela escreveu, na ordem em que escreveu. */
export function terminalDoExemploDocker(t: TopicoDeDocker, python: PythonDoContainer, sqlite: MotorSqlJs): string {
  const c = casoDoExemploDocker(t);
  const feitos = rodarNoSimuladorCru(c, python, sqlite);
  return c.passos.map((p, i) => `$ ${p.linha}\n${feitos[i].trechos.map(x => x.texto).join('')}`).join('').replace(/\n+$/, '');
}
