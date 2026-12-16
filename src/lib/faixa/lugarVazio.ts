import { getSpecialty, preRequisitoCumprido } from '../../curriculum';
import { VEREDAS, getVereda, codigoDaInsigniaDaVereda, licoesDaVereda, veredasQueFaltamAntes, alternativasQueFaltam, type Vereda } from '../../curriculum/veredas';
import { ESCADAS } from '../escadasDeInsignia';
import { codigoDaInsigniaDaTrilha, insigniasDosLaboratoriosDeVereda, type ResumoDoDesbravador } from '../insignias';
import { mestrados } from '../mestrados';
import { CLASSES } from '../nivelDaInsignia';
import { nadaAnunciado } from '../totaisDaPlataforma';
import { getProgressPercent, statusDasLicoes, type ProgressMap } from '../progress';
import { licaoVencida, licoesVencidas, type PercursoDeVereda } from '../veredas';
import { trilhaParaContinuar, trilhaParaComecar, veredaParaContinuar, veredaParaComecar } from '../continuar';
import { veredasQueFaltam } from '../recomendacoes';
import { DATAS, proximaJanela, type ContagemDaCuriosidade } from '../curiosidades';
import { nomeCompleto, type Specialty } from '../../types';
import type { PecaPosta } from './empacotarFaixa';

/*
  O que um lugar vazio da Faixa diz a quem clica nele.

  A peça acesa abre o que ela rendeu — o Token.Web() emoldurado ou a
  explicação da insígnia. O lugar vazio abria nada, e a Faixa inteira é feita
  de lugares vazios: seiscentos contornos de giz com um código escrito, e
  nenhum jeito de saber o que pôr ali. Um quadro de metas que não diz qual é a
  meta é só um desenho.

  ── O que cada lugar responde ─────────────────────────────────────────────
  As duas perguntas de quem olha um contorno são "o que é isto?" e "como eu
  ponho isto aqui?". O nome, a classe e a família respondem à primeira; à
  segunda, a frase do catálogo — a mesma que a peça acesa mostra como "o que
  rendeu", porque o que se pede e o que se ganhou são o mesmo feito — e,
  quando há para onde ir, o caminho: a trilha, a vereda, ou o que falta de um
  Mestrado.

  ── O segredo continua segredo ────────────────────────────────────────────
  O lugar vazio do segredo diz a dica, e nada mais: nem o nome, nem a forma,
  nem a família. O nome é a resposta, e é a regra que a Faixa já desenha — o
  "?" de giz é do mesmo tamanho para todo segredo, inclusive o ME006.
  ── E o que falta, contado ────────────────────────────────────────────────
  A frase do catálogo diz o que a peça pede; ela não diz onde a pessoa está.
  "Concluir a trilha inteira" para quem já fez onze das doze lições é a mesma
  frase que para quem nunca abriu a trilha, e a única pergunta que sobra —
  "quanto falta?" — ficava para a pessoa contar sozinha, abrindo trilha por
  trilha. Com o progresso da pessoa, cada lugar responde com o número, o que
  já foi e o que não foi, o que tranca antes, e um clique até a próxima lição
  dele — e não até a capa da trilha, que obrigaria a procurar de novo lá.

  Sem o progresso (antes de ele chegar, ou sem ninguém entrado), o lugar diz o
  que dizia: o que é e como se conquista. Nada aqui inventa número.

  As contas não são escritas de novo: a da trilha e da vereda é a de
  `continuar.ts`, a da escada é a `medir` dela, a da curiosidade é a da regra
  (`contagensDasCuriosidades`) e a janela de calendário sai da mesma `DATAS`.
  Duas cópias diriam "falta um" a quem a regra já premiou.
*/


/**
 * As veredas de `umaDestas`, numa linha só: basta uma, e uma linha por vereda
 * leria como cinco exigências. Ela leva à primeira aberta.
 */
function umaDasAlternativas(v: Vereda, concluida: (id: string) => boolean) {
  const faltam = alternativasQueFaltam(v, concluida);
  if (faltam.length === 0) return [];
  const aberta = faltam.find(x => !x.emConstrucao);
  return [{ nome: `Uma destas: ${faltam.map(x => nomeCompleto(x)).join(', ')}`, feito: false, para: aberta ? `/vereda/${aberta.code}` : undefined }];
}

export interface ItemDaLista {
  nome: string;
  feito: boolean;
  /** Para onde ir, se o item ainda não foi feito e dá para ir. */
  para?: string;
}

export interface LugarVazio {
  /** O nome da peça; no segredo, "Segredo". */
  titulo: string;
  /** Classe e família, ou o tipo da peça, numa linha. */
  subtitulo: string;
  /** Como se conquista. */
  como: string;
  /** Dica do segredo — o único texto que ele mostra. */
  dica?: string;
  /** O percurso ainda está sendo escrito. */
  emBreve?: boolean;
  /** Quanto já foi, de quanto: o número e a frase que a barra mostra. */
  falta?: { feito: number; alvo: number; texto: string };
  /** O que compõe a meta, cada parte com o que já foi feito. */
  lista?: { rotulo: string; itens: ItemDaLista[] };
  /** O que tranca antes: o que precisa estar concluído para a meta abrir. */
  antes?: ItemDaLista[];
  /** A próxima janela de uma curiosidade de calendário, por extenso. */
  quando?: { texto: string; agora: boolean };
  /** Um aviso curto que não cabe nas linhas acima. */
  nota?: string;
  /** Para onde ir. */
  caminho?: { para: string; rotulo: string };
}

/**
 * O que se sabe da pessoa para dizer o que falta. Tudo opcional, porque cada
 * parte chega por uma consulta diferente: o que já chegou já conta.
 */
export interface ProgressoDaPessoa {
  hoje: string;
  /** Requisitos e lições de trilha. */
  progress?: ProgressMap;
  licoesFeitas?: Set<string>;
  /** O percurso de cada vereda, pelo id. */
  percursoDe?: (id: string) => PercursoDeVereda | undefined;
  resumo?: ResumoDoDesbravador;
  curiosidades?: Map<string, ContagemDaCuriosidade>;
  aniversario?: { de: string; ate: string };
}

const familiaDaEscada = (code: string) => ESCADAS.find(e => e.degraus.some(d => d.code === code));

/** O caminho até uma trilha ou vereda pelo código; nenhum, se ela ainda não abriu. */
function caminhoDoPercurso(codigo: string): LugarVazio['caminho'] {
  const trilha = getSpecialty(codigo);
  if (trilha && !trilha.emConstrucao) return { para: `/especialidade/${trilha.code}`, rotulo: `Abrir ${nomeCompleto(trilha)}` };
  const vereda = getVereda(codigo);
  if (vereda && !vereda.emConstrucao) return { para: `/vereda/${vereda.code}`, rotulo: `Abrir ${nomeCompleto(vereda)}` };
  return undefined;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* ── A trilha ───────────────────────────────────────────────────────────── */

const trilhaConcluida = (code: string, progress: ProgressMap) => {
  const t = getSpecialty(code);
  return !!t && t.requirements.length > 0 && getProgressPercent(t.requirements.map(r => r.code), progress) === 100;
};

/** O que tranca a trilha: o pré-requisito e as veredas essenciais. É a regra do painel. */
function travasDaTrilha(t: Specialty, pr: ProgressoDaPessoa): ItemDaLista[] {
  const antes: ItemDaLista[] = [];
  if (pr.progress && !preRequisitoCumprido(t, c => trilhaConcluida(c, pr.progress!))) {
    const pre = getSpecialty(t.preRequisito!);
    antes.push({ nome: pre ? nomeCompleto(pre) : t.preRequisito!, feito: false, para: pre ? `/especialidade/${pre.code}` : undefined });
  }
  if (pr.percursoDe) {
    const feitas = VEREDAS.filter(v => {
      const total = licoesDaVereda(v).length;
      return total > 0 && licoesVencidas(v, pr.percursoDe!(v.id)) === total;
    }).map(v => v.id);
    for (const r of veredasQueFaltam(t.code, feitas))
      antes.push({ nome: nomeCompleto(r.aberta), feito: false, para: `/vereda/${r.aberta.code}` });
  }
  return antes;
}

function oQueFaltaNaTrilha(t: Specialty, pr: ProgressoDaPessoa): Partial<LugarVazio> {
  if (!pr.progress || !pr.licoesFeitas) return {};
  const todas = t.modules.flatMap(m => m.lessons.map(l => ({ l, m })));
  const status = statusDasLicoes(todas.map(x => x.l), pr.progress, pr.licoesFeitas);
  const feita = (code: string) => status[code] === 'completed';
  const licoes = todas.filter(x => x.l.type !== 'final');
  const vencidas = licoes.filter(x => feita(x.l.code)).length;
  const finais = todas.filter(x => x.l.type === 'final');
  const finalFeita = finais.every(x => feita(x.l.code));

  const faltam = licoes.length - vencidas;
  const texto = faltam === 0
    ? finalFeita ? 'Todas as lições e a avaliação final vencidas.' : 'Todas as lições vencidas: falta a avaliação final.'
    : `${plural(faltam, 'lição falta', 'lições faltam')}${finais.length > 0 && !finalFeita ? ', e depois a avaliação final' : ''}.`;

  const itens: ItemDaLista[] = t.modules
    .filter(m => m.lessons.some(l => l.type !== 'final'))
    .map(m => {
      const daqui = m.lessons.filter(l => l.type !== 'final');
      const primeira = daqui.find(l => !feita(l.code));
      const feitasAqui = daqui.length - daqui.filter(l => !feita(l.code)).length;
      return {
        nome: `${m.title} · ${feitasAqui} de ${daqui.length}`,
        feito: !primeira,
        para: primeira ? `/licao/${t.code}/${m.code}/${primeira.code}` : undefined,
      };
    });

  const antes = travasDaTrilha(t, pr);
  const seguir = trilhaParaContinuar(t, pr.progress, pr.licoesFeitas, undefined)
    ?? trilhaParaComecar(t, pr.progress, pr.licoesFeitas, undefined);
  const caminho = antes.length > 0 || !seguir ? undefined : {
    para: seguir.proxima.rota,
    rotulo: `${seguir.estado === 'para-comecar' ? 'Começar' : 'Continuar'}: ${seguir.proxima.titulo}`,
  };
  return {
    falta: { feito: vencidas, alvo: licoes.length, texto },
    lista: { rotulo: 'Módulos', itens },
    antes: antes.length > 0 ? antes : undefined,
    caminho,
    nota: faltam === 0 && finalFeita
      ? 'Tudo vencido: a peça é costurada na sua próxima atividade, quando as conquistas são conferidas.'
      : undefined,
  };
}

/* ── A vereda ───────────────────────────────────────────────────────────── */

function oQueFaltaNaVereda(v: Vereda, pr: ProgressoDaPessoa): Partial<LugarVazio> {
  if (!pr.percursoDe) return {};
  const feito = pr.percursoDe(v.id);
  const licoes = licoesDaVereda(v);
  if (licoes.length === 0) return {};
  const vencidas = licoes.filter(l => licaoVencida(l, feito)).length;
  const faltam = licoes.length - vencidas;

  const itens: ItemDaLista[] = v.modulos.filter(m => m.licoes.length > 0).map(m => {
    const primeira = m.licoes.find(l => !licaoVencida(l, feito));
    const feitasAqui = m.licoes.filter(l => licaoVencida(l, feito)).length;
    return {
      nome: `${m.titulo} · ${feitasAqui} de ${m.licoes.length}`,
      feito: !primeira,
      para: primeira ? `/vereda/${v.code}?licao=${encodeURIComponent(primeira.id)}` : undefined,
    };
  });

  const concluida = (id: string) => {
    const outra = getVereda(id);
    if (!outra) return false;
    const total = licoesDaVereda(outra).length;
    return total > 0 && licoesVencidas(outra, pr.percursoDe!(id)) === total;
  };
  const antes = [
    ...veredasQueFaltamAntes(v, concluida)
      .map(x => ({ nome: nomeCompleto(x), feito: false, para: x.emConstrucao ? undefined : `/vereda/${x.code}` })),
    ...umaDasAlternativas(v, concluida),
  ];
  const seguir = veredaParaContinuar(v, feito) ?? veredaParaComecar(v, feito);
  return {
    falta: {
      feito: vencidas, alvo: licoes.length,
      texto: faltam === 0 ? 'Todas as lições vencidas.' : `${plural(faltam, 'lição falta', 'lições faltam')}.`,
    },
    lista: { rotulo: 'Módulos', itens },
    antes: antes.length > 0 ? antes : undefined,
    caminho: antes.length > 0 || !seguir ? undefined : {
      para: seguir.proxima.rota,
      rotulo: `${seguir.estado === 'para-comecar' ? 'Começar' : 'Continuar'}: ${seguir.proxima.titulo}`,
    },
    nota: faltam === 0 ? 'Tudo vencido: a peça é costurada na sua próxima atividade, quando as conquistas são conferidas.' : undefined,
  };
}

/* ── O calendário ───────────────────────────────────────────────────────── */

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "9 de março", com o ano quando não é o de hoje. */
function porExtenso(dia: string, hoje: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  return `${d} de ${MESES[m - 1]}${String(a) === hoje.slice(0, 4) ? '' : ` de ${a}`}`;
}

/** "de 11 a 17 de março", "de 28 de fevereiro a 6 de março": o mês e o ano só uma vez quando se repetem. */
function intervaloPorExtenso(de: string, ate: string, hoje: string): string {
  if (de.slice(0, 7) === ate.slice(0, 7)) return `de ${Number(de.slice(8))} a ${porExtenso(ate, hoje)}`;
  if (de.slice(0, 4) === ate.slice(0, 4)) return `de ${porExtenso(`${hoje.slice(0, 4)}${de.slice(4)}`, hoje)} a ${porExtenso(ate, hoje)}`;
  return `de ${porExtenso(de, hoje)} a ${porExtenso(ate, hoje)}`;
}

function janelaPorExtenso(j: { de: string; ate: string }, hoje: string): LugarVazio['quando'] {
  const agora = j.de <= hoje && hoje <= j.ate;
  if (j.de === j.ate) {
    return agora
      ? { agora, texto: 'É hoje! Qualquer lição ou laboratório feito hoje traz esta peça.' }
      : { agora, texto: `Só em ${porExtenso(j.de, hoje)}. Qualquer lição ou laboratório feito nesse dia traz esta peça.` };
  }
  return agora
    ? { agora, texto: `A janela está aberta agora, até ${porExtenso(j.ate, hoje)}: qualquer lição ou laboratório feito até lá traz esta peça.` }
    : { agora, texto: `A próxima janela vai ${intervaloPorExtenso(j.de, j.ate, hoje)}. Qualquer lição ou laboratório feito nesses dias traz esta peça.` };
}

/* ── A curiosidade ──────────────────────────────────────────────────────── */

function oQueFaltaNaCuriosidade(code: string, pr: ProgressoDaPessoa): Partial<LugarVazio> {
  if (DATAS[code]) {
    const j = proximaJanela(code, pr.hoje);
    return j ? { quando: janelaPorExtenso(j, pr.hoje) } : {};
  }
  if (code === 'um_ano_de_faixa') {
    if (!pr.curiosidades) return {};
    return pr.aniversario
      ? { quando: janelaPorExtenso(pr.aniversario, pr.hoje) }
      : { nota: 'A conta começa no seu primeiro dia de estudo.' };
  }
  const c = pr.curiosidades?.get(code);
  if (!c) return {};
  const faltam = c.alvo - c.feito;
  const falta = { feito: c.feito, alvo: c.alvo, texto: faltam <= 0 ? 'Completo: a peça chega na sua próxima atividade.' : `${faltam === 1 ? 'Falta' : 'Faltam'} ${faltam} ${c.unidade}.` };
  if (c.itens) return { falta, lista: { rotulo: 'O que já veio', itens: c.itens.map(i => ({ nome: i.nome, feito: i.feito })) } };
  if (c.vistos && c.vistos.length > 0) return { falta, nota: `Já foram: ${c.vistos.join(', ')}.` };
  return { falta };
}

export function explicarLugarVazio(p: PecaPosta, conquistadas: ReadonlySet<string>, pr?: ProgressoDaPessoa): LugarVazio {
  if (p.dica) {
    return {
      titulo: 'Segredo', subtitulo: 'Ainda não achado',
      como: 'Os segredos não dizem o que são: a dica é tudo o que se sabe antes de achá-los.',
      dica: p.dica,
    };
  }

  const classe = p.classe ? CLASSES[p.classe].nome : undefined;
  const comClasse = (resto: string) => (classe ? `${classe} · ${resto}` : resto);

  /* O Mestrado: a família inteira, com o que já está feito. Escondê-la
     mandaria a pessoa contar as peças da família na própria Faixa. */
  const mestrado = mestrados().find(m => m.code === p.insignia);
  if (mestrado) {
    const itens: (ItemDaLista & { emBreve: boolean })[] = [
      ...mestrado.trilhas.map(code => {
        const t = getSpecialty(code);
        const feito = conquistadas.has(codigoDaInsigniaDaTrilha(code));
        return { nome: t ? nomeCompleto(t) : code, feito, emBreve: !!t?.emConstrucao, para: !feito && t && !t.emConstrucao ? `/especialidade/${t.code}` : undefined };
      }),
      ...mestrado.veredas.map(id => {
        const v = getVereda(id);
        const feito = conquistadas.has(codigoDaInsigniaDaVereda(id));
        return { nome: v ? nomeCompleto(v) : id, feito, emBreve: !!v?.emConstrucao, para: !feito && v && !v.emConstrucao ? `/vereda/${v.code}` : undefined };
      }),
    ];
    const feitos = itens.filter(x => x.feito).length;
    const deQue = mestrado.trilhas.length > 0 ? 'trilhas' : 'veredas';
    const alvo = mestrado.oficial ? mestrado.minimo : itens.length;
    const como = mestrado.oficial
      ? `Concluir nesta plataforma ${mestrado.minimo} das ${itens.length} trilhas da lista oficial do Mestrado em Ciência e Tecnologia. Você tem ${feitos}.`
      : `Concluir todas as ${itens.length} ${deQue} da família. Você tem ${feitos}.`;
    const faltam = Math.max(0, alvo - feitos);
    return {
      titulo: p.nome,
      subtitulo: mestrado.oficial ? 'Mestrado oficial' : 'Mestrado da plataforma',
      como,
      emBreve: itens.some(x => x.emBreve),
      falta: { feito: Math.min(feitos, alvo), alvo, texto: faltam === 0 ? 'Completo: a peça chega na sua próxima atividade.' : `${plural(faltam, deQue === 'trilhas' ? 'trilha falta' : 'vereda falta', `${deQue} faltam`)}.` },
      lista: { rotulo: 'O que fecha este Mestrado', itens: itens.map(({ nome, feito, para }) => ({ nome, feito, para })) },
    };
  }

  if (p.material === 'patch' || p.material === 'button') {
    const tipo = p.material === 'patch' ? 'Trilha' : 'Vereda';
    const base: LugarVazio = {
      titulo: p.nome, subtitulo: comClasse(tipo),
      como: p.emBreve
        ? `Esta ${tipo.toLowerCase()} ainda está sendo escrita. O lugar dela já está reservado na sua faixa.`
        : `Concluir a ${tipo.toLowerCase()} inteira. A peça é costurada aqui, e o Token.Web() sai junto.`,
      emBreve: p.emBreve,
      caminho: p.token ? caminhoDoPercurso(p.token) : undefined,
    };
    if (p.emBreve || !p.token || !pr) return base;
    const trilha = p.material === 'patch' ? getSpecialty(p.token) : undefined;
    const vereda = p.material === 'button' ? getVereda(p.token) : undefined;
    const resto = trilha ? oQueFaltaNaTrilha(trilha, pr) : vereda ? oQueFaltaNaVereda(vereda, pr) : {};
    return { ...base, ...resto, caminho: resto.caminho ?? (resto.antes ? undefined : base.caminho) };
  }

  /* O satélite: o laboratório mora na unidade da trilha ou da vereda dele, e
     o código da unidade é o do percurso. */
  if (p.icone === 'lab' && p.material === 'pin' && !familiaDaEscada(p.insignia ?? '')) {
    const caminho = caminhoDoPercurso(p.unidade);
    if (!p.insignia) {
      return {
        titulo: p.nome, subtitulo: comClasse('Laboratório previsto'),
        como: `${p.descricao.replace(/\.$/, '')}. A lição ainda está sendo escrita, e o lugar dela já está reservado.`,
        emBreve: true,
      };
    }
    const base: LugarVazio = {
      titulo: p.nome, subtitulo: comClasse('Laboratório'),
      como: `Vencer este laboratório, em ${p.descricao.replace(/^Laboratório de /, '').replace(/\.$/, '')}.`,
      caminho,
    };
    return pr ? { ...base, ...oQueFaltaNoLaboratorio(p.insignia, p.unidade, pr) } : base;
  }

  const escada = familiaDaEscada(p.insignia ?? '');
  if (escada) {
    const degrau = escada.degraus.find(d => d.code === p.insignia)!;
    const base: LugarVazio = {
      titulo: p.nome, subtitulo: comClasse(`${escada.familia}, degrau ${degrau.degrau} de ${escada.degraus.length}`),
      como: p.descricao,
    };
    if (!pr?.resumo) return base;
    const medido = escada.medir(pr.resumo);
    const faltam = Math.max(0, degrau.alvo - medido);
    const anunciado = !!degrau.todos && !nadaAnunciado();
    return {
      ...base,
      falta: {
        feito: Math.min(medido, degrau.alvo), alvo: degrau.alvo,
        texto: faltam > 0
          ? `Você tem ${medido} de ${degrau.alvo} ${escada.mede}: faltam ${faltam}.`
          : anunciado ? `Você tem ${medido} ${escada.mede}.` : 'Alcançado: a peça chega na sua próxima atividade.',
      },
      nota: anunciado
        ? 'Este degrau é o fim da plataforma escrita, e só vale quando nenhuma trilha ou vereda estiver mais anunciada: ainda há conteúdo por vir.'
        : undefined,
    };
  }

  const base: LugarVazio = { titulo: p.nome, subtitulo: 'Curiosidade', como: p.descricao };
  return pr && p.insignia ? { ...base, ...oQueFaltaNaCuriosidade(p.insignia, pr) } : base;
}

/* ── O laboratório ──────────────────────────────────────────────────────── */

/**
 * O laboratório leva à lição dele, e não à capa da trilha: o pin é de um
 * laboratório só, e mandar a pessoa achá-lo entre doze lições é o que o
 * cartão existe para evitar.
 */
function oQueFaltaNoLaboratorio(insignia: string, unidade: string, pr: ProgressoDaPessoa): Partial<LugarVazio> {
  const deVereda = insigniasDosLaboratoriosDeVereda().find(x => x.code === insignia);
  if (deVereda) {
    const v = getVereda(deVereda.veredaId);
    const l = v ? licoesDaVereda(v).find(x => x.id === deVereda.licaoId) : undefined;
    if (!v || !l) return {};
    const concluida = (id: string) => {
      const outra = getVereda(id);
      const total = outra ? licoesDaVereda(outra).length : 0;
      return !!outra && !!pr.percursoDe && total > 0 && licoesVencidas(outra, pr.percursoDe(id)) === total;
    };
    const antes = pr.percursoDe
      ? [
        ...veredasQueFaltamAntes(v, concluida).map(x => ({ nome: nomeCompleto(x), feito: false, para: x.emConstrucao ? undefined : `/vereda/${x.code}` })),
        ...umaDasAlternativas(v, concluida),
      ]
      : [];
    const feito = pr.percursoDe ? licaoVencida(l, pr.percursoDe(v.id)) : false;
    return {
      lista: { rotulo: 'Onde ele está', itens: [{ nome: `${nomeCompleto(v)} · ${l.modulo}`, feito }] },
      antes: antes.length > 0 ? antes : undefined,
      caminho: antes.length > 0 ? undefined : { para: `/vereda/${v.code}?licao=${encodeURIComponent(l.id)}`, rotulo: `Abrir o laboratório: ${l.titulo}` },
      nota: feito ? 'Vencido: a peça chega na sua próxima atividade.' : undefined,
    };
  }

  const t = getSpecialty(unidade);
  const tipo = insignia.replace(/^lab_/, '');
  if (!t) return {};
  for (const m of t.modules) {
    const l = m.lessons.find(x => x.labType === tipo);
    if (!l) continue;
    const antes = travasDaTrilha(t, pr);
    const feito = !!pr.progress && !!pr.licoesFeitas
      && statusDasLicoes([l], pr.progress, pr.licoesFeitas)[l.code] === 'completed';
    return {
      lista: { rotulo: 'Onde ele está', itens: [{ nome: `${nomeCompleto(t)} · ${m.title}`, feito }] },
      antes: antes.length > 0 ? antes : undefined,
      caminho: antes.length > 0 ? undefined : { para: `/licao/${t.code}/${m.code}/${l.code}`, rotulo: `Abrir o laboratório: ${l.title}` },
      nota: feito ? 'Vencido: a peça chega na sua próxima atividade.' : undefined,
    };
  }
  return {};
}
