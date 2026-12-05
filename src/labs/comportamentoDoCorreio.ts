import { useEffect, useRef, useState } from 'react';
import { useAgendar } from '../hooks/useAgendar';

/*
 * O comportamento do correio que não se desenha: andar de linha em linha, o
 * aviso que some sozinho e as teclas de uma letra.
 *
 * Mora fora de `correio.tsx` porque aquele arquivo só exporta componentes — o
 * recarregamento rápido do servidor de desenvolvimento só funciona assim —, e
 * fora de `caixaDoCorreio.ts` porque estas regras mexem na página (o foco, o
 * teclado, o relógio) e aquelas são puras.
 */

/** Leva o foco à linha vizinha da que está com ele. Devolve se andou. */
export function andarNaLista(lista: ParentNode, passo: number): boolean {
  const linhas = [...lista.querySelectorAll<HTMLElement>('.co-linha-abrir')]
    .filter(b => b.tagName === 'BUTTON');
  if (!linhas.length) return false;
  const atual = linhas.findIndex(b => b === document.activeElement
    || b.closest('.co-linha')?.contains(document.activeElement));
  const destino = atual < 0 ? (passo > 0 ? 0 : linhas.length - 1) : atual + passo;
  const alvo = linhas[Math.max(0, Math.min(linhas.length - 1, destino))];
  alvo.focus();
  return true;
}


export interface AvisoComDesfazer {
  texto: string;
  aoDesfazer?: () => void;
}

/**
 * O aviso que o correio dá depois de um comando — "Conversa arquivada.
 * Desfazer" —, que some sozinho depois de alguns segundos.
 *
 * Enviar não tem Desfazer aqui, e é de propósito: a lição da AP044 é que o que
 * sai não volta. O correio de verdade segura o envio por alguns segundos, mas
 * quem conta com isso descobre no primeiro dia de pressa que eles passaram.
 */
export function useAvisoDoCorreio(duracao = 8000) {
  const [aviso, setAviso] = useState<(AvisoComDesfazer & { n: number }) | null>(null);
  const agendar = useAgendar();
  const contador = useRef(0);
  const avisar = (texto: string, aoDesfazer?: () => void) => {
    const n = ++contador.current;
    setAviso({ texto, aoDesfazer, n });
    agendar(() => setAviso(a => (a?.n === n ? null : a)), duracao);
  };
  return { aviso, avisar, fechar: () => setAviso(null) };
}


export interface AtalhosDoCorreio {
  escrever?: () => void;
  maisAntiga?: () => void;
  maisRecente?: () => void;
  voltar?: () => void;
  arquivar?: () => void;
  excluir?: () => void;
  denunciar?: () => void;
  responder?: () => void;
  encaminhar?: () => void;
  estrela?: () => void;
  selecionar?: () => void;
  marcarLida?: () => void;
  marcarNaoLida?: () => void;
}

/** A tecla, o que ela faz, e o nome do comando. */
export const TECLAS_DO_CORREIO: [string, string, keyof AtalhosDoCorreio | 'buscar' | 'ajuda'][] = [
  ['c', 'Escrever uma mensagem', 'escrever'],
  ['/', 'Ir para a pesquisa', 'buscar'],
  ['j', 'Mensagem mais antiga (ou a linha de baixo)', 'maisAntiga'],
  ['k', 'Mensagem mais recente (ou a linha de cima)', 'maisRecente'],
  ['u', 'Voltar para a lista', 'voltar'],
  ['x', 'Selecionar a linha', 'selecionar'],
  ['s', 'Marcar ou tirar a estrela', 'estrela'],
  ['e', 'Arquivar', 'arquivar'],
  ['#', 'Excluir', 'excluir'],
  ['!', 'Denunciar spam', 'denunciar'],
  ['r', 'Responder', 'responder'],
  ['f', 'Encaminhar', 'encaminhar'],
  ['Shift + i', 'Marcar como lida', 'marcarLida'],
  ['Shift + u', 'Marcar como não lida', 'marcarNaoLida'],
  ['?', 'Mostrar esta lista', 'ajuda'],
];

const ehCampo = (alvo: EventTarget | null) => {
  const el = alvo as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable;
};

/**
 * As teclas de uma letra do correio.
 *
 * São as do correio de navegador mais usado, e ficam ligadas desde o começo,
 * como no correio corporativo — quem já as conhece trabalha aqui como lá, e
 * quem não conhece acha a lista no teclado do topo ou no `?`.
 *
 * Elas **nunca** valem dentro de um campo de texto: o `e` de quem está
 * escrevendo "enviei" arquivaria a mensagem aberta.
 */
export function useAtalhosDoCorreio(atalhos: AtalhosDoCorreio) {
  const [ajuda, setAjuda] = useState(false);
  const atual = useRef(atalhos);
  atual.current = atalhos;
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || ehCampo(e.target) || e.defaultPrevented) return;
      const a = atual.current;
      const mapa: Record<string, (() => void) | undefined> = {
        c: a.escrever, j: a.maisAntiga, k: a.maisRecente, u: a.voltar, e: a.arquivar,
        '#': a.excluir, '!': a.denunciar, r: a.responder, f: a.encaminhar, s: a.estrela,
        x: a.selecionar, I: a.marcarLida, U: a.marcarNaoLida,
        '?': () => setAjuda(v => !v),
        '/': () => document.querySelector<HTMLInputElement>('[data-busca-do-correio]')?.focus(),
      };
      if (e.key === 'Escape' && ajuda) { setAjuda(false); return; }
      const f = mapa[e.key];
      if (!f) return;
      e.preventDefault();
      f();
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [ajuda]);
  return { ajuda, abrirAjuda: () => setAjuda(true), fecharAjuda: () => setAjuda(false) };
}


/**
 * O que os atalhos de linha fazem na lista: andar e escolher a que tem o foco.
 * Na mensagem aberta, `j` e `k` vão à vizinha; na lista, andam de linha.
 */
export function atalhosDaLista(alternar: (id: string) => void): Pick<AtalhosDoCorreio, 'maisAntiga' | 'maisRecente' | 'selecionar'> {
  const lista = () => document.querySelector<HTMLElement>('.co-lista');
  return {
    maisAntiga: () => { const l = lista(); if (l) andarNaLista(l, 1); },
    maisRecente: () => { const l = lista(); if (l) andarNaLista(l, -1); },
    selecionar: () => {
      const id = (document.activeElement?.closest('.co-linha') as HTMLElement | null)?.dataset.id;
      if (id) alternar(id);
    },
  };
}

