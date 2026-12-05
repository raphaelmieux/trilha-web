import { useCallback, useState } from 'react';

/*
 * O que o correio lembra de cada mensagem, além do que o exercício lembra.
 *
 * ── Por que isto existe ──────────────────────────────────────────────────
 * Os quatro correios da plataforma mostravam a mesma lista sem memória: a
 * mensagem aberta continuava igual às que ninguém abriu, não havia como
 * escolher várias, a estrela só avisava que não fazia parte do exercício, e a
 * barra em cima da lista não existia. Um correio de verdade lembra, de cada
 * mensagem, se ela foi lida, se tem estrela, se está escolhida e em que pasta
 * está — e é por essas quatro marcas que se trabalha numa caixa de entrada.
 *
 * ── E por que mora fora de cada laboratório ──────────────────────────────
 * Quatro laboratórios escrevendo a sua lida e a sua seleção dariam quatro
 * correios diferentes, que é a razão de `correio.tsx` existir. As regras
 * moram aqui, puras, e o gancho é só a casca que as guarda.
 *
 * ── O que fica com o exercício ───────────────────────────────────────────
 * O que as tarefas leem continua sendo do laboratório: o arquivamento da
 * AP044 e a pasta da CC-ES007 são estado do exercício, e a lida da CC-ES007
 * mora no contexto dela. Por isso a lida pode vir **de fora** (`controle`):
 * duas fontes para a mesma marca divergiriam no primeiro clique.
 */

export type CriterioDeSelecao =
  | 'todas' | 'nenhuma' | 'lidas' | 'nao-lidas' | 'com-estrela' | 'sem-estrela';

export const CRITERIOS_DE_SELECAO: { id: CriterioDeSelecao; nome: string }[] = [
  { id: 'todas', nome: 'Todas' },
  { id: 'nenhuma', nome: 'Nenhuma' },
  { id: 'lidas', nome: 'Lidas' },
  { id: 'nao-lidas', nome: 'Não lidas' },
  { id: 'com-estrela', nome: 'Com estrela' },
  { id: 'sem-estrela', nome: 'Sem estrela' },
];

export interface EstadoDaCaixa {
  lidas: string[];
  estrelas: string[];
  selecionadas: string[];
  /** A pasta de cada mensagem que saiu da de partida. Ausente é a de partida. */
  pastas: Record<string, string>;
}

export const estadoVazio = (inicio: Partial<EstadoDaCaixa> = {}): EstadoDaCaixa => ({
  lidas: [], estrelas: [], selecionadas: [], pastas: {}, ...inicio,
});

const com = (lista: string[], ids: string[], dentro: boolean) =>
  (dentro
    ? [...lista, ...ids.filter(id => !lista.includes(id))]
    : lista.filter(id => !ids.includes(id)));

export const marcarLidas = (e: EstadoDaCaixa, ids: string[], lida: boolean): EstadoDaCaixa =>
  ({ ...e, lidas: com(e.lidas, ids, lida) });

export const alternarEstrela = (e: EstadoDaCaixa, id: string): EstadoDaCaixa =>
  ({ ...e, estrelas: com(e.estrelas, [id], !e.estrelas.includes(id)) });

export const alternarSelecao = (e: EstadoDaCaixa, id: string): EstadoDaCaixa =>
  ({ ...e, selecionadas: com(e.selecionadas, [id], !e.selecionadas.includes(id)) });

/**
 * O menu da caixinha de cima da lista.
 *
 * O critério vale **só para o que está à vista**, como no correio de verdade:
 * "Todas" na caixa de entrada não escolhe o que está arquivado, e um comando
 * seguinte que agisse sobre o que ninguém vê é a forma mais rápida de apagar
 * o que não se queria.
 */
export function selecionarPor(
  e: EstadoDaCaixa, visiveis: string[], criterio: CriterioDeSelecao,
  ehLida: (id: string) => boolean = id => e.lidas.includes(id),
): EstadoDaCaixa {
  const escolha = (() => {
    switch (criterio) {
      case 'todas': return visiveis;
      case 'nenhuma': return [];
      case 'lidas': return visiveis.filter(ehLida);
      case 'nao-lidas': return visiveis.filter(id => !ehLida(id));
      case 'com-estrela': return visiveis.filter(id => e.estrelas.includes(id));
      case 'sem-estrela': return visiveis.filter(id => !e.estrelas.includes(id));
      default: {
        const nunca: never = criterio;
        throw new Error(`critério desconhecido: ${String(nunca)}`);
      }
    }
  })();
  return { ...e, selecionadas: escolha };
}

/**
 * A seleção que vale: a guardada, podada contra o que está à vista.
 *
 * É a regra da seleção do Explorador: o id de uma mensagem que mudou de pasta
 * continuaria lá, e o Excluir seguinte agiria sobre o que ninguém vê.
 */
export const selecaoVisivel = (e: EstadoDaCaixa, visiveis: string[]): string[] =>
  e.selecionadas.filter(id => visiveis.includes(id));

/** O desenho da caixinha de cima: vazia, com traço ou marcada. */
export function caixaDeSelecao(e: EstadoDaCaixa, visiveis: string[]): 'nenhuma' | 'algumas' | 'todas' {
  const n = selecaoVisivel(e, visiveis).length;
  if (n === 0) return 'nenhuma';
  return n === visiveis.length ? 'todas' : 'algumas';
}

export const moverPara = (e: EstadoDaCaixa, ids: string[], pasta: string): EstadoDaCaixa => ({
  ...e,
  pastas: { ...e.pastas, ...Object.fromEntries(ids.map(id => [id, pasta])) },
  /* O que muda de pasta sai da seleção, como no correio de verdade: a linha
     some da vista, e continuar escolhida seria continuar sujeita ao próximo
     comando. */
  selecionadas: e.selecionadas.filter(id => !ids.includes(id)),
});

export const pastaDe = (e: EstadoDaCaixa, id: string, partida = 'entrada'): string =>
  e.pastas[id] ?? partida;

/** A vizinha de uma mensagem na ordem da lista — é o "mais nova/mais antiga". */
export function vizinha(ordem: string[], atual: string, passo: 1 | -1): string | undefined {
  const i = ordem.indexOf(atual);
  if (i < 0) return undefined;
  return ordem[i + passo];
}

/* ── A busca ───────────────────────────────────────────────────────────────── */

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** A busca de sempre: tudo, menos o spam e a lixeira — como em provedor nenhum. */
export function buscarNaCaixa<M extends { assunto: string; corpo: string; deNome: string; de: string; pasta: string }>(
  mensagens: M[], termo: string, papeis: { spam?: string; lixeira: string },
): M[] {
  const t = semAcento(termo.trim());
  if (!t) return [];
  return mensagens.filter(m => m.pasta !== papeis.lixeira && m.pasta !== papeis.spam
    && [m.assunto, m.corpo, m.deNome, m.de].some(x => semAcento(x).includes(t)));
}

/* ── A data na lista ──────────────────────────────────────────────────────── */

const MESES = ['jan.', 'fev.', 'mar.', 'abr.', 'mai.', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const MESES_POR_EXTENSO = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/**
 * Como a data aparece na ponta da linha.
 *
 * Os exercícios escrevem a data de dois jeitos — `2026-06-22`, que é dia de
 * calendário, e `hoje, 08:14`, que é como a caixa da CC-ES005 conta o tempo —,
 * e a linha mostra o que o correio de verdade mostra: a hora para o que chegou
 * hoje, o dia e o mês para o resto do ano, e a data inteira para o ano
 * passado. O que não se reconhece sai como veio: inventar uma data seria pior.
 */
export function dataNaLista(quando: string | undefined, hoje?: string): string {
  if (!quando) return '';
  const hora = /^hoje,?\s*(\d{1,2}:\d{2})$/i.exec(quando.trim());
  if (hora) return hora[1];
  const dia = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?$/.exec(quando.trim());
  if (!dia) {
    const relativo = /^(ontem|anteontem)\b/i.exec(quando.trim());
    return relativo ? relativo[1].toLowerCase() : quando;
  }
  const [, ano, mes, d, hh] = dia;
  if (hoje && quando.slice(0, 10) === hoje && hh) return hh;
  if (hoje && ano !== hoje.slice(0, 4)) return `${d}/${mes}/${ano}`;
  return `${Number(d)} de ${MESES[Number(mes) - 1]}`;
}

/** A data por extenso, no cabeçalho da mensagem aberta. */
export function dataPorExtenso(quando: string | undefined): string {
  if (!quando) return '';
  const dia = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}:\d{2}))?$/.exec(quando.trim());
  if (!dia) return quando;
  const [, ano, mes, d, hh] = dia;
  return `${Number(d)} de ${MESES_POR_EXTENSO[Number(mes) - 1]} de ${ano}${hh ? `, ${hh}` : ''}`;
}

/* ── O círculo de quem mandou ─────────────────────────────────────────────── */

const CORES_DO_AVATAR = ['#1A73E8', '#D93025', '#188038', '#E37400', '#9334E6', '#007B83', '#C5221F', '#3949AB'];

/**
 * A letra e a cor do círculo de quem mandou.
 *
 * A cor sai do **endereço**, e não do nome: o nome é livre, e duas mensagens
 * de "Banco do Brasil" escritas de domínios diferentes saem de cores
 * diferentes — que é uma pista a mais, e verdadeira.
 */
export function avatarDe(nome: string, endereco: string): { letra: string; cor: string } {
  const letra = (nome.trim()[0] ?? endereco.trim()[0] ?? '?').toUpperCase();
  let soma = 0;
  for (const ch of endereco.toLowerCase()) soma = (soma * 31 + ch.charCodeAt(0)) >>> 0;
  return { letra, cor: CORES_DO_AVATAR[soma % CORES_DO_AVATAR.length] };
}

/**
 * A linha "para mim, Ana e mais 49" do cabeçalho.
 *
 * Ela conta **todo mundo** que está no Para e no Cc, que é o que a mensagem de
 * verdade mostra a quem a recebe — e é por ela que se vê que alguém mandou a
 * cinquenta famílias sem esconder ninguém. O Cco não entra: quem recebe não o
 * vê, e é para isso que ele existe.
 */
export function resumoDosDestinatarios(
  para: string[] | undefined, cc: string[] = [], eu?: string, mostrarAte = 2,
): string {
  if (!para) return 'para mim';
  const todos = [...para, ...cc];
  const nomes = todos.map(e => (eu && e === eu ? 'mim' : e));
  nomes.sort((a, b) => (a === 'mim' ? -1 : b === 'mim' ? 1 : 0));
  if (nomes.length === 0) return 'para destinatários ocultos';
  const vistos = nomes.slice(0, mostrarAte);
  const resto = nomes.length - vistos.length;
  return `para ${vistos.join(', ')}${resto > 0 ? ` e mais ${resto}` : ''}`;
}

/* ── O gancho ─────────────────────────────────────────────────────────────── */

export interface ControleDaLida {
  ehLida: (id: string) => boolean;
  marcar: (ids: string[], lida: boolean) => void;
}

/**
 * O estado do correio, guardado.
 *
 * `controle` entrega a lida a quem já a guarda: na CC-ES007 ela é do contexto
 * do exercício, e uma segunda cópia aqui divergiria no primeiro clique.
 */
export function useCaixaDoCorreio(inicio: Partial<EstadoDaCaixa> = {}, controle?: ControleDaLida) {
  const [estado, setEstado] = useState<EstadoDaCaixa>(() => estadoVazio(inicio));

  const ehLida = useCallback(
    (id: string) => (controle ? controle.ehLida(id) : estado.lidas.includes(id)),
    [controle, estado.lidas],
  );
  const marcar = useCallback((ids: string[], lida: boolean) => {
    if (controle) controle.marcar(ids, lida);
    else setEstado(e => marcarLidas(e, ids, lida));
  }, [controle]);

  return {
    estado,
    ehLida,
    marcar,
    abrir: (id: string) => marcar([id], true),
    temEstrela: (id: string) => estado.estrelas.includes(id),
    alternarEstrela: (id: string) => setEstado(e => alternarEstrela(e, id)),
    estaSelecionada: (id: string) => estado.selecionadas.includes(id),
    alternarSelecao: (id: string) => setEstado(e => alternarSelecao(e, id)),
    selecionar: (visiveis: string[], criterio: CriterioDeSelecao) =>
      setEstado(e => selecionarPor(e, visiveis, criterio, ehLida)),
    limparSelecao: () => setEstado(e => ({ ...e, selecionadas: [] })),
    selecionadas: (visiveis: string[]) => selecaoVisivel(estado, visiveis),
    caixaDeSelecao: (visiveis: string[]) => caixaDeSelecao(estado, visiveis),
    pastaDe: (id: string, partida = 'entrada') => pastaDe(estado, id, partida),
    mover: (ids: string[], pasta: string) => setEstado(e => moverPara(e, ids, pasta)),
    recomecar: () => setEstado(estadoVazio(inicio)),
  };
}

export type CaixaDoCorreio = ReturnType<typeof useCaixaDoCorreio>;
