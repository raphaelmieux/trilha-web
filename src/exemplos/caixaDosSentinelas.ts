import type { CaixaDeExemplo } from '../labs/caixaDaAp034';

/*
 * A caixa de entrada que a teoria da AP034 fotografa: a do Davi, do Clube
 * Sentinelas do Cerrado, e não a do laboratório de correio.
 *
 * Lá, as cinco mensagens são o exercício — dizer quais são golpe e qual
 * anexo é um programa disfarçado. Fotografá-las na teoria seria mostrar a
 * resposta uma lição antes de a pessoa precisar dela. Aqui as mesmas ideias
 * aparecem em outras mensagens: um anexo que se baixa, um golpe cujo link
 * diz um endereço e leva a outro, um anexo que termina em programa. O que
 * a teoria ensina a reconhecer é o tipo de coisa, e não a mensagem do
 * exercício. `exemplosDoCorreio.test.ts` confere que as duas caixas não
 * dividem remetente, assunto nem anexo.
 */

export const CAIXA_DOS_SENTINELAS: CaixaDeExemplo = {
  nome: 'Davi Rocha',
  endereco: 'davi.rocha@sentinelasdocerrado.org.br',
  hoje: '2026-08-14',
  mensagens: [
    {
      id: 's1', from: 'secretaria@regionalplanalto.org.br', fromName: 'Regional Planalto',
      quando: '2026-08-14T08:40',
      subject: 'Ficha de inscrição do Campori de outubro',
      body: 'Olá, clubes! A ficha de inscrição do Campori de outubro segue em anexo. Devolvam preenchida até 30 de agosto. Abraço, Secretaria da Regional.',
      phishing: false, signals: [],
      dica: 'Em “Ficha de inscrição do Campori”: o endereço é o da regional, e a mensagem não pede dado, dinheiro nem pressa.',
      attachment: { name: 'ficha-campori-outubro.pdf' },
    },
    {
      id: 's2', from: 'cobranca@videomax-assinaturas.net', fromName: 'VideoMax',
      quando: '2026-08-14T07:15',
      subject: 'Sua assinatura foi suspensa — atualize o pagamento',
      body: 'Não conseguimos cobrar a sua mensalidade. Para continuar assistindo, atualize o cartão hoje mesmo pelo link abaixo.',
      phishing: true,
      signals: [
        'O link escreve "videomax.com.br", mas leva a "videomax-assinaturas.net".',
        'Pressa e pedido de cartão: os dois juntos são o golpe.',
      ],
      dica: 'Em “Sua assinatura foi suspensa”: aponte para o link. O endereço que aparece embaixo é o mesmo que está escrito?',
      links: [{ texto: 'videomax.com.br/minha-conta', para: 'http://videomax-assinaturas.net/atualizar-cartao' }],
    },
    {
      id: 's3', from: 'tesouraria@sentinelasdocerrado.org.br', fromName: 'Tesouraria do Clube',
      quando: '2026-08-13',
      subject: 'Recibo da mensalidade de agosto',
      body: 'Recebemos a mensalidade de agosto. O recibo vai em anexo. Obrigada!',
      phishing: false, signals: [],
      dica: 'Em “Recibo da mensalidade”: o endereço é o do clube, e a mensagem só entrega um recibo.',
      attachment: { name: 'recibo-mensalidade-agosto.pdf' },
    },
    {
      id: 's4', from: 'financeiro@boletos-pendentes.info', fromName: 'Financeiro',
      quando: '2026-08-12',
      subject: 'Boleto em atraso — evite a multa',
      body: 'Consta um boleto em aberto no seu nome. Abra o arquivo em anexo para ver o valor e pagar ainda hoje.',
      phishing: true,
      signals: [
        'O anexo termina em .scr, que é programa, e não documento.',
        'Ninguém do clube escreve deste endereço, e a mensagem tem pressa.',
      ],
      dica: 'Em “Boleto em atraso”: leia o nome do anexo até o último ponto. O que vem depois dele?',
      attachment: { name: 'boleto-agosto.pdf.scr' },
    },
    {
      id: 's5', from: 'marina.costa.sentinelas@gmail.com', fromName: 'Marina (unidade Lobo-guará)',
      quando: '2026-08-11',
      subject: 'Fotos do ensaio da ordem unida',
      body: 'Davi, tirei estas fotos no ensaio de sábado. Escolhe as melhores para o mural?',
      phishing: false, signals: [],
      dica: 'Em “Fotos do ensaio”: a Marina pede alguma coisa além de escolher fotos?',
      attachment: { name: 'ensaio-ordem-unida.jpg' },
    },
  ],
};
