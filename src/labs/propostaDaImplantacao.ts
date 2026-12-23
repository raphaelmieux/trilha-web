/**
 * As duas lições da CC-IE003 que nenhum terminal guarda: o plano de
 * implantação e a apresentação.
 *
 * ── Por que são tela da plataforma ───────────────────────────────────────
 * Os requisitos 3 a 7 acontecem no terminal e nos painéis do mundo da
 * implantação. O 2 e o 8 não: um plano se escreve para o examinador antes
 * de existir servidor nenhum, e uma apresentação se planeja para quinze
 * minutos. É a regra do caderno da CC006, da CC-BE006 e da CC-SI005.
 *
 * ── O plano é feito de decisões, e cada uma tem a errada ao lado ─────────
 * O requisito 3 pede cinco coisas do serviço no ar — o aplicativo num
 * contêiner, o banco noutro com volume, as senhas fora do repositório, um
 * endereço fixo e HTTPS —, e o 4 pede a esteira. Cada decisão do plano traz
 * a opção certa ao lado da que se escolhe quando o tempo aperta: o banco
 * dentro do contêiner do aplicativo, a senha no compose.yaml, o IP no lugar
 * do nome, o certificado autoassinado, o `git pull` à mão. O examinador
 * devolve dizendo o que cada errada custa, e não só que está errada.
 *
 * ── O projeto é o almoxarifado ───────────────────────────────────────────
 * O dono da plataforma decidiu: o que se implanta é o almoxarifado da CC006,
 * empacotado na CC-IE002. Escolher o projeto ainda é um gesto, porque o
 * requisito 2 diz "um projeto concluído", e o plano diz qual.
 *
 * ── Derrubar é derrubar ──────────────────────────────────────────────────
 * O requisito 8 pede derrubar o serviço e restaurá-lo ao vivo. Parar os
 * contêineres não derruba nada — o servidor, o volume e o certificado
 * continuam lá, e subir de novo não restaura coisa nenhuma —, e um segundo
 * servidor pronto restaura sem a documentação. Os dois aparecem como opção
 * porque são o que se faz quando o tempo aperta, e o vídeo também.
 */

import { palavrasDe } from './projetoDeDesign';

export type LicaoDoCadernoDaCcIe003 = 'proposta' | 'apresentacao';

/** O dia em que o examinador aprova: véspera de o servidor ser criado. */
export const HOJE_DA_PROPOSTA_DA_IMPLANTACAO = '2027-01-03';

export const PROJETOS_DA_IMPLANTACAO = [
  { id: 'almoxarifado', nome: 'O almoxarifado do clube', vereda: 'CC006', detalhe: 'Escrito na CC006 e empacotado com o banco na CC-IE002.' },
] as const;

export type ProjetoDaImplantacao = (typeof PROJETOS_DA_IMPLANTACAO)[number]['id'];

/**
 * As decisões do plano. Cada opção errada diz o que ela custa, e é essa frase
 * que o examinador devolve.
 */
export const DECISOES = [
  {
    id: 'onde', nome: 'Onde o serviço roda',
    opcoes: [
      { id: 'servidor', nome: 'Num servidor alugado num provedor, com endereço público', custo: null },
      { id: 'casa', nome: 'No computador do clube, deixado ligado', custo: 'O computador do clube não tem endereço público, desliga quando falta luz e é de todo mundo.' },
    ],
  },
  {
    id: 'banco', nome: 'Onde o banco fica',
    opcoes: [
      { id: 'separado', nome: 'Num contêiner próprio, com um volume nomeado para os dados', custo: null },
      { id: 'junto', nome: 'No mesmo contêiner do aplicativo', custo: 'O banco no contêiner do aplicativo morre a cada atualização do aplicativo, e os dados vão junto.' },
      { id: 'sem-volume', nome: 'Num contêiner próprio, sem volume', custo: 'Sem volume, os dados moram no contêiner, e o primeiro docker compose down apaga o almoxarifado inteiro.' },
    ],
  },
  {
    id: 'senhas', nome: 'Onde ficam as senhas',
    opcoes: [
      { id: 'env-no-servidor', nome: 'Num .env que só existe no servidor, fora do repositório', custo: null },
      { id: 'compose', nome: 'Escritas no compose.yaml', custo: 'O compose.yaml vai para o repositório, e a senha vai junto para quem clonar e para a história do git.' },
      { id: 'readme', nome: 'No README, para ninguém esquecer', custo: 'O README é o arquivo mais lido do repositório: a senha ali é a senha publicada.' },
    ],
  },
  {
    id: 'endereco', nome: 'O endereço do serviço',
    opcoes: [
      { id: 'nome', nome: 'Um nome no domínio do clube, apontando para o servidor', custo: null },
      { id: 'ip', nome: 'O IP do servidor', custo: 'O IP muda quando o servidor é refeito, e certificado nenhum é emitido para um IP.' },
    ],
  },
  {
    id: 'https', nome: 'O HTTPS',
    opcoes: [
      { id: 'caddy', nome: 'O Caddy, pedindo o certificado ao Let\'s Encrypt sozinho', custo: null },
      { id: 'autoassinado', nome: 'Um certificado autoassinado, feito no servidor', custo: 'O navegador recusa o certificado autoassinado com um aviso vermelho, e o clube aprende a clicar em "continuar assim mesmo".' },
      { id: 'sem', nome: 'Sem HTTPS, porque é só para o clube', custo: 'Sem HTTPS, a senha de quem entra no almoxarifado atravessa a rede da escola e do café em texto aberto.' },
    ],
  },
  {
    id: 'publicacao', nome: 'Como uma mudança chega ao servidor',
    opcoes: [
      { id: 'esteira', nome: 'Uma esteira que confere e publica a cada push no main', custo: null },
      { id: 'a-mao', nome: 'Entrar no servidor e dar git pull à mão', custo: 'À mão, a publicação depende de alguém lembrar, e ninguém confere antes se o que subiu funciona.' },
    ],
  },
  {
    id: 'copia', nome: 'A cópia dos dados',
    opcoes: [
      { id: 'dump-fora', nome: 'Um pg_dump toda noite pelo cron, copiado para fora do servidor', custo: null },
      { id: 'volume', nome: 'O volume do Docker já guarda tudo', custo: 'O volume mora no servidor: quando o servidor some, o volume some com ele.' },
      { id: 'dump-dentro', nome: 'Um pg_dump toda noite, guardado no próprio servidor', custo: 'A cópia que só existe no servidor some no mesmo dia que o servidor.' },
    ],
  },
] as const;

export type Decisao = (typeof DECISOES)[number]['id'];

export interface PlanoDaImplantacao {
  projeto: ProjetoDaImplantacao | null;
  decisoes: Partial<Record<Decisao, string>>;
  /** Para quem o serviço fica no ar, e o que muda para eles. */
  publico: string;
  aprovadaEm: string | null;
  devolvida: string | null;
}

export const PLANO_EM_BRANCO: PlanoDaImplantacao = { projeto: null, decisoes: {}, publico: '', aprovadaEm: null, devolvida: null };

export const PALAVRAS_DO_PUBLICO_DA_IMPLANTACAO = 12;

const opcaoDe = (d: (typeof DECISOES)[number], id: string | undefined) => d.opcoes.find(o => o.id === id);

/** Toda decisão tomada, e com a opção que não custa nada. */
export const planoCompleto = (p: PlanoDaImplantacao) => DECISOES.every(d => opcaoDe(d, p.decisoes[d.id])?.custo === null);

/** O que falta no plano, nas palavras de quem o devolve. Vazio é completo. */
export function faltasDoPlano(p: PlanoDaImplantacao): string[] {
  const faltas: string[] = [];
  if (!p.projeto) faltas.push('Falta dizer que projeto vai para o ar.');
  for (const d of DECISOES) {
    const o = opcaoDe(d, p.decisoes[d.id]);
    if (!o) faltas.push(`Falta decidir: ${d.nome.toLowerCase()}.`);
    else if (o.custo) faltas.push(o.custo);
  }
  if (palavrasDe(p.publico).length < PALAVRAS_DO_PUBLICO_DA_IMPLANTACAO) faltas.push('O plano precisa dizer para quem o serviço fica no ar, e o que muda para essas pessoas.');
  return faltas;
}

export function enviarPlano(p: PlanoDaImplantacao, hoje: string): PlanoDaImplantacao {
  const faltas = faltasDoPlano(p);
  if (faltas.length) return { ...p, devolvida: faltas.join(' ') };
  return { ...p, aprovadaEm: p.aprovadaEm ?? hoje, devolvida: null };
}

/* ── A apresentação, que é o requisito 8 ──────────────────────────────────── */

export type ParteDaApresentacaoDaImplantacao = 'servico' | 'erro' | 'derrubar' | 'perguntas';

export const PARTES_DA_APRESENTACAO_DA_IMPLANTACAO: { id: ParteDaApresentacaoDaImplantacao; nome: string; obrigatoria: boolean }[] = [
  { id: 'servico', nome: 'O serviço no ar, e a esteira publicando uma mudança', obrigatoria: true },
  { id: 'erro', nome: 'O erro de produção, achado no log', obrigatoria: true },
  { id: 'derrubar', nome: 'Derrubar o serviço e restaurá-lo pelo manual', obrigatoria: true },
  { id: 'perguntas', nome: 'Perguntas do examinador', obrigatoria: false },
];

export const MINUTOS_DA_APRESENTACAO_DA_IMPLANTACAO = 15;
/** Criar o servidor, apontar o nome, subir e devolver o banco não cabe em menos. */
export const MINUTOS_DA_RESTAURACAO_AO_VIVO = 7;

export type RoteiroDaImplantacao = Partial<Record<ParteDaApresentacaoDaImplantacao, number>>;

export const minutosDoRoteiroDaImplantacao = (r: RoteiroDaImplantacao) => Object.values(r).reduce<number>((s, m) => s + (m ?? 0), 0);

export const roteiroDaImplantacaoCabe = (r: RoteiroDaImplantacao) =>
  minutosDoRoteiroDaImplantacao(r) <= MINUTOS_DA_APRESENTACAO_DA_IMPLANTACAO
  && PARTES_DA_APRESENTACAO_DA_IMPLANTACAO.every(p => !p.obrigatoria || (r[p.id] ?? 0) > 0)
  && (r.derrubar ?? 0) >= MINUTOS_DA_RESTAURACAO_AO_VIVO;

export const COMO_DERRUBAR = [
  { id: 'destruir', nome: 'Destruir o servidor no painel do provedor e restaurar num novo, lendo o OPERACAO.md', vale: true },
  { id: 'parar', nome: 'Dar docker compose down e subir de novo', vale: false },
  { id: 'reserva', nome: 'Ter um segundo servidor pronto e só trocar o domínio para ele', vale: false },
  { id: 'video', nome: 'Mostrar o vídeo da recuperação gravada em casa', vale: false },
] as const;

export type ComoDerrubar = (typeof COMO_DERRUBAR)[number]['id'];

/**
 * Os passos da restauração, na ordem em que o manual os manda fazer. Cada um
 * se reconhece pelas palavras com que se escreve; a ordem é a que o
 * almoxarifado obriga: não se clona sem servidor, não se sobe sem o .env, e
 * não se devolve o banco antes de ele estar de pé.
 */
export const PASSOS_DA_RESTAURACAO = [
  { id: 'servidor', nome: 'criar o servidor novo', fala: /servidor (novo|nov[oa])|criar o servidor|novo servidor|painel do provedor/i },
  { id: 'dominio', nome: 'apontar o domínio para o endereço novo', fala: /dom[ií]nio|registro|dns/i },
  { id: 'clone', nome: 'clonar o repositório', fala: /\bclon|git clone/i },
  { id: 'env', nome: 'escrever o .env', fala: /\.env/i },
  { id: 'subir', nome: 'subir os contêineres', fala: /compose up|subir|sobe/i },
  { id: 'banco', nome: 'devolver o banco pela cópia', fala: /psql|backup|c[oó]pia|dump|restaur/i },
  { id: 'chave', nome: 'cadastrar de novo a chave da esteira', fala: /chave|esteira|known_hosts|segredo/i },
] as const;

/** Onde cada passo aparece primeiro, linha a linha; -1 é o passo que falta. */
function linhasDosPassos(texto: string): Record<(typeof PASSOS_DA_RESTAURACAO)[number]['id'], number> {
  const linhas = texto.split('\n').map(l => l.trim()).filter(Boolean);
  return Object.fromEntries(PASSOS_DA_RESTAURACAO.map(p => [p.id, linhas.findIndex(l => p.fala.test(l))])) as Record<(typeof PASSOS_DA_RESTAURACAO)[number]['id'], number>;
}

/** O que está errado na ordem da restauração; null é a ordem que funciona. */
export function problemaDaOrdem(texto: string): string | null {
  const l = linhasDosPassos(texto);
  const falta = PASSOS_DA_RESTAURACAO.find(p => l[p.id] < 0);
  if (falta) return `Falta um passo: ${falta.nome}.`;
  if (l.clone < l.servidor) return 'O repositório só se clona depois de o servidor existir.';
  if (l.subir < l.clone) return 'Os contêineres só sobem depois de o repositório estar no servidor.';
  if (l.subir < l.env) return 'O .env vem antes de subir: sem ele, o banco nasce com a senha vazia.';
  if (l.banco < l.subir) return 'A cópia só se devolve depois de o banco estar de pé.';
  if (l.dominio < l.servidor) return 'O domínio aponta para o endereço do servidor novo, e ele só existe depois de criado.';
  if (l.chave < l.servidor) return 'A chave da esteira é cadastrada no servidor novo, e ele só existe depois de criado.';
  return null;
}

export interface ContextoDoCadernoDaCcIe003 {
  plano: PlanoDaImplantacao;
  /** Começou a implantar antes de o plano voltar aprovado — o campo da CC006. */
  comecouAntes: boolean;
  roteiro: RoteiroDaImplantacao;
  comoDerrubar: ComoDerrubar | null;
  ordem: string;
}

export const contextoDoCadernoDaCcIe003 = (): ContextoDoCadernoDaCcIe003 => ({
  plano: PLANO_EM_BRANCO,
  comecouAntes: false,
  roteiro: {},
  comoDerrubar: null,
  ordem: '',
});

export interface MetaDoCadernoDaCcIe003 {
  id: string;
  titulo: string;
  detalhe: string;
  onde: string;
  passos: string[];
  feita: (c: ContextoDoCadernoDaCcIe003) => boolean;
}

const METAS: Record<LicaoDoCadernoDaCcIe003, MetaDoCadernoDaCcIe003[]> = {
  proposta: [
    {
      id: 'projeto',
      titulo: 'Dizer que projeto vai para o ar',
      detalhe: 'O requisito pede um projeto concluído.',
      onde: 'No plano',
      passos: ['Escolha o almoxarifado do clube, que você escreveu na CC006 e empacotou na CC-IE002.'],
      feita: c => c.plano.projeto !== null,
    },
    {
      id: 'decisoes',
      titulo: 'Tomar as decisões da implantação',
      detalhe: 'Onde roda, o banco, as senhas, o endereço, o HTTPS, a publicação e a cópia.',
      onde: 'No plano',
      passos: [
        'Decida cada uma das sete. Para cada decisão há uma opção que custa caro depois; leia o que ela deixa de fora.',
        'O banco fica num contêiner próprio, com volume; as senhas, num .env que só existe no servidor.',
        'O endereço é um nome do domínio, com o Caddy pedindo o certificado; a publicação, uma esteira; a cópia, um pg_dump que sai do servidor.',
      ],
      feita: c => planoCompleto(c.plano),
    },
    {
      id: 'publico',
      titulo: 'Dizer para quem o serviço fica no ar',
      detalhe: 'Quem usa o almoxarifado, e o que muda para eles.',
      onde: 'No plano',
      passos: [`Conte quem vai abrir o almoxarifado pelo celular e o que deixa de acontecer por isso. Pelo menos ${PALAVRAS_DO_PUBLICO_DA_IMPLANTACAO} palavras.`],
      feita: c => palavrasDe(c.plano.publico).length >= PALAVRAS_DO_PUBLICO_DA_IMPLANTACAO,
    },
    {
      id: 'aprovado-antes',
      titulo: 'Ter o plano aprovado antes de implantar',
      detalhe: 'O requisito diz que o plano é aprovado antes de começar.',
      onde: 'No plano',
      passos: [
        'Clique em Enviar para aprovação.',
        'Se ele voltar, leia o que falta, conserte e envie de novo.',
        'Só depois de aprovado, clique em Começar a implantar.',
      ],
      feita: c => c.plano.aprovadaEm !== null && !c.comecouAntes,
    },
  ],
  apresentacao: [
    {
      id: 'cabe-em-quinze',
      titulo: 'Montar um roteiro que cabe em quinze minutos',
      detalhe: 'O serviço no ar, o erro de produção e a restauração ao vivo, com os minutos de cada parte.',
      onde: 'No roteiro',
      passos: [
        'Dê minutos a cada parte. As três primeiras precisam de algum tempo.',
        `Derrubar e restaurar leva pelo menos ${MINUTOS_DA_RESTAURACAO_AO_VIVO}: criar o servidor, apontar o nome, subir e devolver o banco.`,
        `A soma não passa de ${MINUTOS_DA_APRESENTACAO_DA_IMPLANTACAO}.`,
      ],
      feita: c => roteiroDaImplantacaoCabe(c.roteiro),
    },
    {
      id: 'derruba-de-verdade',
      titulo: 'Derrubar o serviço de verdade',
      detalhe: 'O requisito pede derrubar e restaurar ao vivo.',
      onde: 'Na restauração',
      passos: [
        'Escolha destruir o servidor e restaurar num novo, lendo o manual.',
        'Parar os contêineres deixa o servidor, o volume e o certificado de pé. Um segundo servidor pronto restaura sem o manual. E o vídeo não acontece na frente de ninguém.',
      ],
      feita: c => COMO_DERRUBAR.some(x => x.id === c.comoDerrubar && x.vale),
    },
    {
      id: 'ordem-da-restauracao',
      titulo: 'Escrever a restauração na ordem que funciona',
      detalhe: 'Os passos do OPERACAO.md, um por linha, na ordem em que você vai fazer.',
      onde: 'Na restauração',
      passos: [
        'Escreva um passo por linha: criar o servidor, apontar o domínio, clonar o repositório, escrever o .env, subir, devolver o banco, cadastrar a chave da esteira.',
        'A ordem importa: sem o .env o banco nasce com a senha vazia, e a cópia só entra num banco de pé.',
      ],
      feita: c => problemaDaOrdem(c.ordem) === null,
    },
  ],
};

export const metasDoCadernoDaCcIe003 = (licao: LicaoDoCadernoDaCcIe003) => METAS[licao];

/** O plano como a solução de referência o escreve. */
export const PLANO_DE_REFERENCIA: PlanoDaImplantacao = {
  projeto: 'almoxarifado',
  decisoes: {
    onde: 'servidor', banco: 'separado', senhas: 'env-no-servidor', endereco: 'nome', https: 'caddy', publicacao: 'esteira', copia: 'dump-fora',
  },
  publico: 'Os conselheiros abrem o almoxarifado pelo celular no sábado, e ninguém precisa ligar para a secretaria para saber quantas lonas sobraram.',
  aprovadaEm: null,
  devolvida: null,
};

/** A apresentação como a solução de referência a planeja. */
export const APRESENTACAO_DA_IMPLANTACAO_DE_REFERENCIA = {
  roteiro: { servico: 3, erro: 2, derrubar: 8, perguntas: 2 } as RoteiroDaImplantacao,
  comoDerrubar: 'destruir' as ComoDerrubar,
  ordem: [
    'Criar o servidor novo no painel do provedor',
    'Apontar o registro do domínio para o endereço novo',
    'git clone do repositório no servidor',
    'Escrever o .env com a senha do banco',
    'docker compose up -d',
    'Devolver o banco com o psql e a cópia de ontem',
    'Cadastrar de novo a chave da esteira',
  ].join('\n'),
};
