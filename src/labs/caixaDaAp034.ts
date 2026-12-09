import type { LinkDaMensagem } from './correio';

/*
 * A caixa de entrada do laboratório de correio da AP034, fora do componente:
 * a tela a desenha, e as telas da teoria (`src/exemplos/`) precisam dela para
 * conferir que a caixa de exemplo não repete nenhuma mensagem do exercício.
 */

export interface Attachment { name: string }

export interface Message {
  id: string;
  from: string;
  fromName: string;
  subject: string;
  body: string;
  phishing: boolean;
  /** Why — shown after the student decides. Empty for legitimate mail. */
  signals: string[];
  /**
   * A dica pedida quando o veredito desta mensagem está errado. Ela pergunta
   * pelo que decide — o endereço, o pedido, a pressa —, e nunca diz "é golpe"
   * ou "é legítima": com dois botões, dizer o lado seria responder.
   */
  dica: string;
  attachment?: Attachment;
  /** Os links do corpo, com o destino que aparece ao apontar. */
  links?: LinkDaMensagem[];
  /** Quando chegou — a hora, se foi hoje. */
  quando: string;
}

export const INBOX: Message[] = [
  {
    id: 'm1', dica: 'Em “Programação do próximo sábado”: o endereço depois do @ é o do clube? A mensagem pede algum dado, dinheiro ou pressa?',
    from: 'secretaria@clubeolhodetigre.org.br', fromName: 'Secretaria do Clube',
    quando: '2026-06-23T09:12',
    subject: 'Programação do próximo sábado',
    body: 'Oi! Segue a escala das unidades para o sábado que vem. Quem não puder ir avisa o conselheiro até quinta. Um abraço, Secretaria.',
    phishing: false, signals: [],
    attachment: { name: 'escala-das-unidades.pdf' },
  },
  {
    id: 'm2', dica: 'Em “URGENTE: sua conta será bloqueada”: leia o endereço inteiro de quem mandou. Ele termina no site do banco, ou em outro?',
    from: 'seguranca@bancodobrasil-verificacao.com', fromName: 'Banco do Brasil',
    quando: '2026-06-23T07:48',
    subject: 'URGENTE: sua conta será bloqueada em 24 horas',
    body: 'Detectamos um acesso suspeito. Confirme seus dados agora clicando no link abaixo, ou sua conta será bloqueada definitivamente em 24 horas.',
    phishing: true,
    signals: [
      'O domínio de verdade é "bancodobrasil-verificacao.com", não o banco. O nome da marca aparece antes do ponto errado.',
      'Prazo curto e ameaça de bloqueio: pressa é a ferramenta principal do golpe, porque impede você de conferir.',
      'Banco não pede confirmação de dados por link em e-mail. Nenhum, nunca.',
    ],
  },
  {
    id: 'm3', dica: 'Em “Fotos do acampamento!”: a Joana pede algum dado, dinheiro ou pressa? Endereço de Gmail, sozinho, não é sinal de golpe.',
    from: 'joana.ferreira@gmail.com', fromName: 'Joana (unidade Falcão)',
    quando: '2026-06-22',
    subject: 'Fotos do acampamento!',
    body: 'Gente, ficaram ótimas as fotos! Mandei as minhas em anexo. Alguém tem as da fogueira?',
    phishing: false, signals: [],
    attachment: { name: 'acampamento-2026.jpg' },
  },
  {
    id: 'm4', dica: 'Em “Você foi selecionado!”: você se inscreveu em algum sorteio? E o que é preciso pagar para o prêmio chegar?',
    from: 'premios@sorteio-mundial.info', fromName: 'Central de Prêmios',
    quando: '2026-06-21',
    subject: 'Você foi selecionado! Retire seu celular novo',
    body: 'Parabéns! Seu e-mail foi sorteado entre milhões. Para liberar o envio do aparelho, preencha o formulário e pague apenas a taxa de postagem de R$ 39,90.',
    phishing: true,
    signals: [
      'Você não participou de sorteio nenhum. Prêmio que chega sozinho não existe.',
      'A "pequena taxa" é o golpe inteiro: o prêmio nunca chega, o pagamento sim.',
      'O remetente não tem relação com nenhuma empresa conhecida.',
    ],
  },
  {
    id: 'm5', dica: 'Em “Material da especialidade”: o endereço é do clube, e a mensagem não pede nada. O anexo é outra decisão, logo abaixo, com tarefa própria.',
    from: 'conselheiro@clubeolhodetigre.org.br', fromName: 'Conselheiro Marcos',
    quando: '2026-06-19',
    subject: 'Material da especialidade',
    body: 'Segue o material que combinamos para a especialidade de Internet. Qualquer dúvida me chama.',
    phishing: false, signals: [],
    attachment: { name: 'especialidade-internet.pdf.exe' },
  },
];

/**
 * Outra caixa de entrada, para as telas da teoria (`src/exemplos/`). A lição
 * mostra o webmail com mensagens que não são as do exercício: fotografar a
 * caixa do laboratório seria pôr na teoria quais são os golpes.
 */
export interface CaixaDeExemplo {
  mensagens: Message[];
  endereco: string;
  nome: string;
  hoje: string;
}

