/**
 * O projeto escrito do site do clube (AP064, requisito 7.1).
 *
 * O documento pede capa, justificativa, objetivo e conclusão, e "todos os
 * elementos necessários para o desenvolvimento do site". As quatro partes
 * nomeadas são as de qualquer projeto; as do meio — público, mapa, conteúdo,
 * layout, tecnologia, domínio, cronograma e responsáveis — são as que a
 * teoria do módulo 7 ensina e as que fazem dele um projeto de **site**. O
 * caderno tem um lugar para cada uma, e o documento se monta delas.
 *
 * ── O que se confere sem ler pensamento ──────────────────────────────────
 * Nada aqui julga se a justificativa é boa. O que se confere é o que a
 * teoria diz com todas as letras e se mede:
 *
 * - **o objetivo não é a justificativa reescrita**: se as palavras dele estão
 *   quase todas na justificativa, falta dizer aonde se quer chegar;
 * - **"divulgar o clube" é desejo, e não objetivo**, porque não se confere
 *   depois — a frase vaga sozinha não fecha a tarefa;
 * - **toda página do mapa se alcança a partir do Início**: página que nenhum
 *   link alcança é página que ninguém acha;
 * - **toda página tem quem escreve**: sem dono, a agenda fica pela metade no
 *   segundo mês, que é o site sem plano que a teoria descreve;
 * - **o domínio fica no nome do clube**, e não no de quem programou: é o que o
 *   módulo 2 explicou, e a opção errada está na lista de propósito;
 * - **o cronograma anda para a frente e tem teste**: datas em ordem, e uma
 *   etapa de testar com quem vai usar antes de publicar.
 *
 * Os números mínimos são os da tela, e não um gabarito: dizem o tamanho que
 * cabe numa folha, e o resto é da pessoa.
 */

export interface PaginaDoMapa {
  id: string;
  nome: string;
  /** Os ids das páginas a que esta leva por um link. */
  levaA: string[];
  /** O que vai na página. */
  conteudo: string;
  /** Quem escreve e atualiza o que vai nela. */
  quemEscreve: string;
}

export interface EtapaDoCronograma { id: string; nome: string; /** AAAA-MM-DD */ data: string }

export type OndeORegistro = '' | 'clube' | 'quem-programou' | 'conselheiro';

export interface ProjetoDoSite {
  capa: { titulo: string; clube: string; autor: string; cidade: string; /** AAAA-MM-DD */ data: string };
  justificativa: string;
  objetivo: string;
  publico: string[];
  paginas: PaginaDoMapa[];
  layout: string;
  tecnologia: string;
  dominio: { endereco: string; registradoEm: OndeORegistro; hospedagem: string };
  cronograma: EtapaDoCronograma[];
  manutencao: string;
  conclusao: string;
}

export interface ContextoDoProjetoDoSite {
  projeto: ProjetoDoSite;
  /** O documento montado, como estava quando a pessoa o abriu para revisar. */
  revisado: ProjetoDoSite | null;
}

export const ONDE_O_REGISTRO: { id: Exclude<OndeORegistro, ''>; rotulo: string }[] = [
  { id: 'clube', rotulo: 'No nome do clube, com a conta da diretoria' },
  { id: 'quem-programou', rotulo: 'No nome de quem programou o site, que é quem sabe mexer' },
  { id: 'conselheiro', rotulo: 'No nome do conselheiro que pagar, no cartão dele' },
];

/** O projeto chega com a capa por fazer e o mapa só com o Início: o resto se escreve. */
export const PROJETO_INICIAL: ProjetoDoSite = {
  capa: { titulo: '', clube: '', autor: '', cidade: '', data: '' },
  justificativa: '',
  objetivo: '',
  publico: [],
  paginas: [{ id: 'inicio', nome: 'Início', levaA: [], conteudo: '', quemEscreve: '' }],
  layout: '',
  tecnologia: '',
  dominio: { endereco: '', registradoEm: '', hospedagem: '' },
  cronograma: [],
  manutencao: '',
  conclusao: '',
};

export const CONTEXTO_INICIAL: ContextoDoProjetoDoSite = { projeto: PROJETO_INICIAL, revisado: null };

/* ── As contas ───────────────────────────────────────────────────────────── */

export const palavras = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PALAVRAS_PEQUENAS = new Set('a o as os um uma de da do das dos e em no na nos nas para por com que se ao aos sua seu suas seus mais ou como'.split(' '));
const significativas = (s: string) => palavras(sem(s).replace(/[^\p{L}\p{N}\s]/gu, ' ')).filter(p => p.length > 2 && !PALAVRAS_PEQUENAS.has(p));

export const MINIMOS = { justificativa: 30, objetivo: 8, conteudo: 5, layout: 10, conclusao: 20 } as const;

/** As frases que a teoria chama de desejo: não se confere depois se aconteceram. */
const VAGOS = ['divulgar o clube', 'mostrar o clube', 'ter um site', 'fazer um site', 'melhorar o clube', 'ser legal', 'ficar bonito'];

/* O que enche a frase vaga sem dizer o que se confere: "para todo mundo ver
   na internet" é o mesmo desejo, mais comprido. */
const ENCHIMENTO = new Set('todo todos toda todas mundo gente pessoas internet online quiser querem ver bem muito melhor mais'.split(' '));

/** O objetivo é só uma frase vaga, sem nada que se confira depois? */
export function objetivoVago(objetivo: string): boolean {
  let resto = sem(objetivo);
  for (const v of VAGOS) resto = resto.split(sem(v)).join(' ');
  return significativas(resto).filter(p => !ENCHIMENTO.has(p)).length < 3;
}

/** Quanto das palavras do objetivo já está na justificativa (0 a 1). */
export function repeticaoDaJustificativa(objetivo: string, justificativa: string): number {
  const o = significativas(objetivo);
  if (o.length === 0) return 0;
  const j = new Set(significativas(justificativa));
  return o.filter(p => j.has(p)).length / o.length;
}

export const dataValida = (d: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const [a, m, dia] = d.split('-').map(Number);
  const t = new Date(Date.UTC(a, m - 1, dia));
  return t.getUTCFullYear() === a && t.getUTCMonth() === m - 1 && t.getUTCDate() === dia;
};

/** As páginas que nenhum caminho de links alcança a partir da primeira, que é o Início. */
export function paginasSemCaminho(paginas: PaginaDoMapa[]): PaginaDoMapa[] {
  if (paginas.length === 0) return [];
  const vistos = new Set([paginas[0].id]);
  const fila = [paginas[0].id];
  while (fila.length > 0) {
    const id = fila.shift();
    const atual = paginas.find(p => p.id === id);
    for (const destino of atual?.levaA ?? []) {
      if (!vistos.has(destino) && paginas.some(p => p.id === destino)) { vistos.add(destino); fila.push(destino); }
    }
  }
  return paginas.filter(p => !vistos.has(p.id));
}

/** Datas em ordem, de uma etapa para a seguinte. Duas no mesmo dia não andam para trás. */
export const cronogramaEmOrdem = (etapas: EtapaDoCronograma[]) =>
  etapas.every((e, i) => i === 0 || e.data >= etapas[i - 1].data);

const temTeste = (etapas: EtapaDoCronograma[]) => etapas.some(e => /\btest/.test(sem(e.nome)));

/** O próximo passo da conclusão: quem aprova, ou quando começa. */
const PROXIMO_PASSO = /\b(aprov\w*|comec\w*|inici\w*|proximo passo|reuniao|apresent\w*)\b/;

/* ── As tarefas ──────────────────────────────────────────────────────────── */

export interface MetaDoProjetoDoSite {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoProjetoDoSite) => boolean;
  motivo: (ctx: ContextoDoProjetoDoSite) => string | undefined;
}

const capaFeita = (p: ProjetoDoSite) =>
  [p.capa.titulo, p.capa.clube, p.capa.autor, p.capa.cidade].every(t => t.trim() !== '') && dataValida(p.capa.data);

const conteudoFeito = (p: ProjetoDoSite) =>
  p.paginas.every(x => palavras(x.conteudo).length >= MINIMOS.conteudo && x.quemEscreve.trim() !== '');

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export const METAS_DO_PROJETO_DO_SITE: MetaDoProjetoDoSite[] = [
  {
    id: 'capa',
    titulo: 'Fazer a capa: o nome do projeto, o clube, quem escreveu, a cidade e a data',
    passos: [
      'Na parte Capa, dê um nome ao projeto, como "Site do Clube Pioneiros".',
      'Escreva o nome do clube, o seu nome, a cidade e a data de hoje.',
    ],
    feita: ctx => capaFeita(ctx.projeto),
    motivo: ctx => {
      const c = ctx.projeto.capa;
      const falta = [['o nome do projeto', c.titulo], ['o clube', c.clube], ['quem escreveu', c.autor], ['a cidade', c.cidade]]
        .filter(([, v]) => v.trim() === '').map(([n]) => n);
      if (falta.length > 0) return `Falta na capa: ${falta.join(', ')}.`;
      return 'A data da capa não é uma data que existe.';
    },
  },
  {
    id: 'justificativa',
    titulo: 'Escrever a justificativa: o problema que o site resolve',
    passos: [
      'Diga por que fazer o site, com um problema de verdade do clube.',
      'Por exemplo: as famílias perguntam a mesma coisa toda semana no grupo, e ninguém acha a autorização do acampamento.',
      `Pelo menos ${MINIMOS.justificativa} palavras.`,
    ],
    feita: ctx => palavras(ctx.projeto.justificativa).length >= MINIMOS.justificativa,
    motivo: ctx => `A justificativa tem ${palavras(ctx.projeto.justificativa).length} palavras; pede ${MINIMOS.justificativa}.`,
  },
  {
    id: 'objetivo',
    titulo: 'Escrever um objetivo que dê para conferir depois',
    passos: [
      'Diga o que o site vai conseguir, numa frase: "reunir em um lugar a agenda, as autorizações e o contato do clube".',
      '"Divulgar o clube" é desejo, e não objetivo: não dá para conferir depois se aconteceu.',
      'O objetivo não repete a justificativa. Ela diz o porquê; ele diz aonde se quer chegar.',
    ],
    feita: ctx => {
      const { objetivo, justificativa } = ctx.projeto;
      return palavras(objetivo).length >= MINIMOS.objetivo && !objetivoVago(objetivo)
        && repeticaoDaJustificativa(objetivo, justificativa) < 0.6;
    },
    motivo: ctx => {
      const { objetivo } = ctx.projeto;
      if (palavras(objetivo).length < MINIMOS.objetivo) return `O objetivo tem ${palavras(objetivo).length} palavras; pede ${MINIMOS.objetivo}.`;
      if (objetivoVago(objetivo)) return 'O objetivo diz um desejo, como "divulgar o clube". Diga o que o site vai reunir ou resolver, de um jeito que se confira depois.';
      return 'O objetivo repete quase as mesmas palavras da justificativa. Ela diz o porquê; ele diz o que o site vai conseguir.';
    },
  },
  {
    id: 'publico',
    titulo: 'Dizer para quem é o site',
    passos: [
      'Em Público, acrescente quem vai usar o site, um grupo por vez.',
      'As famílias, os desbravadores, a igreja, quem procura um clube para o filho: cada um procura uma coisa.',
      'Pelo menos dois grupos.',
    ],
    feita: ctx => ctx.projeto.publico.filter(g => g.trim() !== '').length >= 2,
    motivo: ctx => `O público tem ${ctx.projeto.publico.filter(g => g.trim() !== '').length} grupo(s); pede pelo menos dois.`,
  },
  {
    id: 'mapa',
    titulo: 'Desenhar o mapa do site, com toda página alcançável a partir do Início',
    passos: [
      'Em Mapa do site, acrescente as páginas: Sobre o clube, Agenda, Cadastro, Contato.',
      'Em cada página, marque a que páginas ela leva. O Início leva às outras.',
      'Pelo menos quatro páginas, e nenhuma que link nenhum alcance.',
    ],
    feita: ctx => ctx.projeto.paginas.length >= 4 && paginasSemCaminho(ctx.projeto.paginas).length === 0,
    motivo: ctx => {
      const p = ctx.projeto.paginas;
      if (p.length < 4) return `O mapa tem ${p.length} página(s); pede pelo menos quatro.`;
      const soltas = paginasSemCaminho(p).map(x => x.nome || 'sem nome');
      return `Nenhum link leva a: ${soltas.join(', ')}. Partindo do Início, alguém precisa conseguir chegar a toda página.`;
    },
  },
  {
    id: 'conteudo',
    titulo: 'Dizer o que vai em cada página, e quem escreve',
    passos: [
      'Em cada página do mapa, escreva o que vai nela.',
      'E quem escreve e atualiza: a agenda é da secretaria, as fotos são do conselheiro de comunicação.',
      `Pelo menos ${MINIMOS.conteudo} palavras de conteúdo em cada página.`,
    ],
    feita: ctx => ctx.projeto.paginas.length >= 4 && conteudoFeito(ctx.projeto),
    motivo: ctx => {
      if (ctx.projeto.paginas.length < 4) return 'Primeiro desenhe o mapa, com pelo menos quatro páginas.';
      const curta = ctx.projeto.paginas.find(x => palavras(x.conteudo).length < MINIMOS.conteudo);
      if (curta) return `A página "${curta.nome || 'sem nome'}" tem ${palavras(curta.conteudo).length} palavra(s) de conteúdo; pede ${MINIMOS.conteudo}.`;
      const semDono = ctx.projeto.paginas.find(x => x.quemEscreve.trim() === '');
      return `A página "${semDono?.nome || 'sem nome'}" não diz quem escreve: sem dono, ela fica pela metade.`;
    },
  },
  {
    id: 'como',
    titulo: 'Dizer a cara do site, com que ele é feito e onde ele mora',
    passos: [
      `Em Layout, descreva as cores do clube, o emblema e como fica a tela no celular e no computador (pelo menos ${MINIMOS.layout} palavras).`,
      'Em Tecnologia, diga com que se faz: HTML, CSS e JavaScript, um servidor para o cadastro, ou um CMS.',
      'Em Domínio e hospedagem, escreva o endereço, onde os arquivos moram e no nome de quem o domínio fica registrado.',
    ],
    feita: ctx => {
      const p = ctx.projeto;
      return palavras(p.layout).length >= MINIMOS.layout && p.tecnologia.trim() !== ''
        && p.dominio.endereco.trim() !== '' && p.dominio.hospedagem.trim() !== '' && p.dominio.registradoEm === 'clube';
    },
    motivo: ctx => {
      const p = ctx.projeto;
      if (palavras(p.layout).length < MINIMOS.layout) return `O layout tem ${palavras(p.layout).length} palavra(s); pede ${MINIMOS.layout}.`;
      if (p.tecnologia.trim() === '') return 'Falta dizer com que tecnologia o site é feito.';
      if (p.dominio.endereco.trim() === '' || p.dominio.hospedagem.trim() === '') return 'Falta o endereço do site ou onde ele fica hospedado.';
      if (p.dominio.registradoEm === '') return 'Falta dizer no nome de quem o domínio fica registrado.';
      return 'O domínio no nome de uma pessoa vai embora com ela: quem programou muda de cidade, o conselheiro deixa o cargo, e o clube perde o endereço. Registre no nome do clube.';
    },
  },
  {
    id: 'cronograma',
    titulo: 'Montar o cronograma, em ordem e com um teste antes de publicar',
    passos: [
      'Em Cronograma, acrescente as etapas com as datas: o rascunho, as páginas, o teste, a publicação.',
      'As datas andam para a frente, de uma etapa para a seguinte.',
      'Uma das etapas é testar o site com algumas famílias antes de publicar.',
      'Pelo menos quatro etapas.',
    ],
    feita: ctx => {
      const c = ctx.projeto.cronograma;
      return c.length >= 4 && c.every(e => e.nome.trim() !== '' && dataValida(e.data)) && cronogramaEmOrdem(c) && temTeste(c);
    },
    motivo: ctx => {
      const c = ctx.projeto.cronograma;
      if (c.length < 4) return `O cronograma tem ${c.length} etapa(s); pede pelo menos quatro.`;
      if (!c.every(e => e.nome.trim() !== '' && dataValida(e.data))) return 'Toda etapa precisa de nome e de uma data que existe.';
      if (!cronogramaEmOrdem(c)) return 'As datas do cronograma voltam no tempo: uma etapa está marcada antes da anterior.';
      return 'Falta uma etapa de testar o site com quem vai usar, antes de publicar.';
    },
  },
  {
    id: 'responsaveis',
    titulo: 'Dizer quem cuida do site depois que ele estiver no ar',
    passos: [
      'Em Responsáveis, diga quem mantém o site atualizado depois da publicação.',
      'Site que ninguém mantém mostra o acampamento do ano passado.',
    ],
    feita: ctx => palavras(ctx.projeto.manutencao).length >= 3,
    motivo: () => 'Falta dizer quem cuida do site depois que ele estiver no ar.',
  },
  {
    id: 'conclusao',
    titulo: 'Fechar com a conclusão: o que se espera e o próximo passo',
    passos: [
      'Diga o que se espera do site pronto.',
      'E o próximo passo: quem aprova o projeto, e quando começa.',
      `Pelo menos ${MINIMOS.conclusao} palavras.`,
    ],
    feita: ctx => palavras(ctx.projeto.conclusao).length >= MINIMOS.conclusao && PROXIMO_PASSO.test(sem(ctx.projeto.conclusao)),
    motivo: ctx => (palavras(ctx.projeto.conclusao).length < MINIMOS.conclusao
      ? `A conclusão tem ${palavras(ctx.projeto.conclusao).length} palavras; pede ${MINIMOS.conclusao}.`
      : 'A conclusão não diz o próximo passo: quem aprova o projeto, ou quando ele começa.'),
  },
  {
    id: 'documento',
    titulo: 'Revisar o projeto montado como documento',
    passos: [
      'Com as outras partes feitas, clique em Ver o documento.',
      'Leia como a diretoria vai ler: capa, as partes do meio e a conclusão, uma depois da outra.',
      'Se mudar alguma coisa depois, abra o documento de novo.',
    ],
    feita: ctx => !!ctx.revisado && igual(ctx.revisado, ctx.projeto)
      && METAS_DO_PROJETO_DO_SITE.filter(m => m.id !== 'documento').every(m => m.feita(ctx)),
    motivo: ctx => {
      const faltam = METAS_DO_PROJETO_DO_SITE.filter(m => m.id !== 'documento' && !m.feita(ctx)).length;
      if (faltam > 0) return `Antes, termine as outras partes: falta${faltam === 1 ? '' : 'm'} ${faltam}.`;
      if (!ctx.revisado) return 'Abra o documento montado e leia do começo ao fim.';
      return 'O projeto mudou depois da última revisão. Abra o documento de novo.';
    },
  },
];
