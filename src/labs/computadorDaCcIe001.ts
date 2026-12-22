/**
 * O computador do clube na CC-IE001: uma conta de Linux com as fichas, os
 * logs e os contatos, sobre o bash simulado.
 *
 * É um computador só para as oito lições, como o `discoDoClube()` da CC-ES001
 * e o terminal da CC003: quem abre o módulo 5 reencontra as mesmas fichas que
 * o módulo 2 contou, e é sobre elas que a lição fala. Cada lição parte de um
 * estado dele — o módulo 6 recebe o script que o módulo 5 escreveu, sem o bit
 * de execução, que é a lição do módulo 6.
 *
 * Os dados existem para as armadilhas acontecerem:
 *
 * - a lista de inscritos tem cabeçalho, e contar sem tirá-lo dá uma unidade
 *   chamada "unidade";
 * - os logs têm ERRO em dias dentro e fora da semana que a lição pergunta, e
 *   a palavra "erro" minúscula numa linha de INFO, que a busca sem `-w` e sem
 *   a âncora pega;
 * - os contatos têm telefone escrito de quatro jeitos e dois e-mails sem
 *   arroba ou sem ponto, para a expressão regular ter o que separar.
 */

import { arquivoSh, pastaSh, type NoSh, type Sistema } from './bashSistema';
import { horaDe } from './bashUtilitarios';

export const CASA_DO_CLUBE = '/home/desbravador';
/** Domingo, 20 de dezembro de 2026, 10h em Brasília. */
export const AGORA_DO_CLUBE = horaDe(2026, 12, 20, 10, 0);

export const INSCRITOS = `nome,unidade,idade,cidade
Ana Clara,Águia,12,Sobradinho
Bruno,Tucano,11,Planaltina
Carla,Águia,13,Sobradinho
Davi,Onça,12,Sobradinho
Elisa,Tucano,10,Planaltina
Felipe,Águia,11,Sobradinho
Gabi,Falcão,12,Paranoá
Heitor,Tucano,13,Planaltina
Iara,Águia,10,Sobradinho
João,Onça,11,Paranoá
Kauã,Tucano,12,Planaltina
Lia,Águia,13,Sobradinho
`;

/** A lista de outro clube, para a conta escrita à mão não passar. */
export const INSCRITOS_DE_OUTRO_CLUBE = `nome,unidade,idade,cidade
Otto,Lince,12,Gama
Paula,Lince,11,Gama
Quim,Coruja,13,Gama
Rita,Lince,10,Gama
Sol,Coruja,12,Gama
Téo,Gavião,11,Gama
Ulla,Lince,12,Gama
Vini,Coruja,10,Gama
Xande,Gavião,13,Gama
`;

export const LOG_DA_SECRETARIA = `2026-12-12 08:10 INFO abriu a inscrição do acampamento
2026-12-13 09:02 ERRO planilha de inscritos não abriu
2026-12-14 07:45 INFO backup ok
2026-12-14 19:30 ERRO impressora sem papel
2026-12-15 08:00 INFO enviado o erro de digitação corrigido na ata
2026-12-16 10:12 ERRO senha da conta do clube recusada
2026-12-17 08:00 INFO backup ok
2026-12-18 21:40 ERRO disco quase cheio
`;

export const LOG_DA_CANTINA = `2026-12-13 15:00 INFO caixa aberto
2026-12-14 16:20 ERRO maquininha sem sinal
2026-12-15 15:05 AVISO troco acabando
2026-12-16 17:45 ERRO maquininha sem sinal
2026-12-19 15:00 INFO caixa aberto
`;

export const LOG_DO_ACAMPAMENTO = `2026-12-10 18:00 INFO lista de barracas fechada
2026-12-15 06:30 ERRO ônibus atrasou uma hora
2026-12-15 12:00 INFO almoço servido
2026-12-17 22:15 ERRO lanterna da trilha sem pilha
`;

/** Logs de outra semana, com os ERRO em outras linhas e em outros dias. */
export const LOGS_DE_OUTRA_SEMANA: Record<string, string> = {
  'logs/secretaria.log': `2026-12-14 08:00 ERRO sem internet
2026-12-15 09:00 INFO erro corrigido
2026-12-16 23:59 ERRO luz caiu
2026-12-17 00:01 ERRO luz caiu de novo
`,
  'logs/cantina.log': `2026-12-13 23:59 ERRO cofre emperrado
2026-12-15 12:00 ERRO falta de copo
`,
  'logs/acampamento.log': `2026-12-16 06:00 AVISO chuva prevista
`,
};

export const CONTATOS = `nome;telefone;email
Ana Clara;(61) 99111-2222;ana.clara@clube.org
Bruno;61 98222-3333;bruno@clube.org
Carla;(61)997773333;carla.clube.org
Davi;(61) 99444-5555;davi@clube
Elisa;61988886666;elisa@clube.org
Felipe;(61) 99000-1111;felipe@clube.org
`;

export const CONTATOS_DE_OUTRO_CLUBE = `nome;telefone;email
Otto;(61) 99123-4567;otto@gama.org
Paula;61 98765-4321;paula@gama
Quim;61999990000;quim.gama.org
Rita;(61)981112222;rita@gama.org
`;

export const SENHAS = `conta do clube no e-mail: Pinheiro-2026!
wi-fi da sede: acampamento2026
`;

const a = (conteudo: string, modo = 0o644) => arquivoSh(conteudo, AGORA_DO_CLUBE - 3 * 86400, modo);

function casaDoClube(extra: Record<string, NoSh> = {}): NoSh {
  return pastaSh({
    'inscritos.csv': a(INSCRITOS),
    'contatos.csv': a(CONTATOS),
    'senhas.txt': a(SENHAS),
    fichas: pastaSh({
      'aguia.csv': a('nome,idade\nAna Clara,12\nCarla,13\nFelipe,11\nIara,10\nLia,13\n'),
      'tucano.csv': a('nome,idade\nBruno,11\nElisa,10\nHeitor,13\nKauã,12\n'),
      'onca.csv': a('nome,idade\nDavi,12\nJoão,11\n'),
      'falcao.csv': a('nome,idade\nGabi,12\n'),
    }, AGORA_DO_CLUBE - 3 * 86400),
    logs: pastaSh({
      'secretaria.log': a(LOG_DA_SECRETARIA),
      'cantina.log': a(LOG_DA_CANTINA),
      'acampamento.log': a(LOG_DO_ACAMPAMENTO),
    }, AGORA_DO_CLUBE - 3 * 86400),
    bin: pastaSh({}, AGORA_DO_CLUBE - 3 * 86400),
    ...extra,
  }, AGORA_DO_CLUBE - 3 * 86400);
}

export function computadorDoClube(extra: Record<string, NoSh> = {}): Sistema {
  return {
    disco: pastaSh({
      home: pastaSh({ desbravador: casaDoClube(extra) }, 0),
      tmp: pastaSh({}, 0, 0o777),
      etc: pastaSh({ hostname: arquivoSh('clube\n', 0) }, 0),
    }, 0),
    usuario: 'desbravador',
    agora: AGORA_DO_CLUBE,
    crontab: null,
    correio: [],
  };
}
