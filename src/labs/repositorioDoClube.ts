/**
 * O repositório da CC003, já iniciado, para as lições que partem dele.
 *
 * ── O que estava errado ──────────────────────────────────────────────────
 * Toda lição de terminal da CC003 abria no mesmo computador zerado, e o
 * terminal não guarda nada de uma lição para a outra. Os módulos 1 a 3 partem
 * do zero, e está certo: é neles que se anda, se mexe em arquivo e se dá o
 * primeiro `git init`. Os módulos 4, 5 e 6 partem de um repositório — desfazer,
 * ramificar, enviar ao remoto e registrar o README —, e abriam sem nenhum.
 * Quem seguia o passo a passo ao pé da letra ("editar lista.py", "git restore
 * lista.py", "git checkout -b experimento", "git remote add") recebia
 * `fatal: não é um repositório git` em cada um, e nada na tela dizia que faltava
 * repetir a lição anterior.
 *
 * ── Montado pelo próprio motor ───────────────────────────────────────────
 * O repositório sai dos mesmos comandos que a pessoa deu no módulo 3, rodados
 * pelo mesmo `rodar`: entrar na pasta, iniciar, preparar e registrar cinco
 * commits. Escrito à mão, ele seria um retrato do que o motor fazia no dia — e
 * divergiria dele na primeira mudança no git simulado. A pessoa chega dentro
 * da pasta do projeto, onde o módulo 3 a deixou, com o histórico que ela mesma
 * teria escrito, e sem nada desses comandos na seta para cima.
 */

import { escreverArquivo, maquinaInicial, rodar, type Maquina } from './terminal';

const RAIZ = '/home/desbravador/projeto-do-clube';

/** Cada passo do módulo 3: o que muda na lista, e a mensagem que registra. */
const HISTORIA: { lista: string; mensagem: string }[] = [
  { lista: 'nomes = ["Ana", "Bruno", "Clara"]\n\nfor n in nomes:\n    print(n)\n', mensagem: 'Cria o programa da lista de presença' },
  { lista: 'nomes = ["Ana", "Bruno", "Clara", "Duda"]\n\nfor n in nomes:\n    print(n)\n', mensagem: 'Acrescenta a Duda à unidade' },
  { lista: 'nomes = ["Ana", "Bruno", "Clara", "Duda"]\n\nprint("Unidade Falcão")\nfor n in nomes:\n    print(n)\n', mensagem: 'Escreve o nome da unidade antes da lista' },
  { lista: 'nomes = ["Ana", "Bruno", "Clara", "Duda"]\n\nprint("Unidade Falcão")\nfor n in sorted(nomes):\n    print(n)\n', mensagem: 'Põe os nomes em ordem alfabética' },
  { lista: 'nomes = ["Ana", "Bruno", "Clara", "Duda"]\n\nprint("Unidade Falcão")\nfor n in sorted(nomes):\n    print("-", n)\n', mensagem: 'Marca cada nome com um traço' },
];

export function computadorDoClubeVersionado(): Maquina {
  let m = maquinaInicial();
  const roda = (linha: string) => { m = rodar(m, linha).maquina; };
  roda('cd projeto-do-clube');
  roda('git init');
  for (const passo of HISTORIA) {
    m = escreverArquivo(m, `${RAIZ}/lista.py`, passo.lista);
    roda('git add .');
    roda(`git commit -m "${passo.mensagem}"`);
  }
  return { ...m, historico: [] };
}
