import { useEffect, useRef, useState } from 'react';
import { NOVA_GUIA } from './redeDoNavegador';

/*
 * As abas do navegador e os atalhos dele, para todo laboratório que o abre.
 *
 * Cada aba tem a sua pilha de endereços — voltar e avançar andam nela, e
 * abrir um endereço depois de voltar corta o que estava à frente, como em
 * todo navegador. É o comportamento que ninguém nota até ele faltar, e por
 * isso mora num lugar só: a AP034 e a AP044 abrem o mesmo programa, e duas
 * cópias acabariam com um voltar que anda diferente conforme a trilha.
 *
 * O que abrir uma página registra é do exercício, e não daqui: o laboratório
 * chama `empilhar` dentro do seu `ir`, e anota o que precisar.
 */

export interface Aba { id: string; pilha: string[]; pos: number }

let proximaAba = 1;
const novaAba = (url = NOVA_GUIA): Aba => ({ id: `aba-${proximaAba++}`, pilha: [url], pos: 0 });

/**
 * `inicial` é onde a primeira aba abre, e onde Recomeçar a devolve. A AP034 e
 * a AP044 abrem na nova guia; a pesquisa da AP045 abre no Buscador, porque o
 * laboratório dela é uma busca e a primeira coisa a fazer é buscar.
 */
export function useAbasDoNavegador(inicial = NOVA_GUIA) {
  const [abas, setAbas] = useState<Aba[]>(() => [novaAba(inicial)]);
  const [ativa, setAtiva] = useState(() => abas[0].id);

  /* Fechar a única aba abre uma nova guia no lugar, em vez de fechar o
     navegador — o laboratório não tem para onde ir sem janela. */
  useEffect(() => { if (!abas.some(a => a.id === ativa)) setAtiva(abas[0].id); }, [abas, ativa]);

  const aba = abas.find(a => a.id === ativa) ?? abas[0];
  const url = aba.pilha[aba.pos];

  const empilhar = (destino: string) =>
    setAbas(as => as.map(a => (a.id !== aba.id ? a : { ...a, pilha: [...a.pilha.slice(0, a.pos + 1), destino], pos: a.pos + 1 })));

  const andar = (passo: -1 | 1) =>
    setAbas(as => as.map(a => (a.id !== aba.id ? a : { ...a, pos: Math.min(Math.max(a.pos + passo, 0), a.pilha.length - 1) })));

  const abrir = (destino = NOVA_GUIA) => {
    const nova = novaAba(destino);
    setAbas(as => [...as, nova]);
    setAtiva(nova.id);
  };

  const fechar = (id: string) => {
    if (abas.length === 1) { setAbas([novaAba()]); return; }
    const i = abas.findIndex(a => a.id === id);
    const resto = abas.filter(a => a.id !== id);
    setAbas(resto);
    if (id === ativa) setAtiva(resto[Math.max(0, i - 1)].id);
  };

  const reiniciar = () => {
    const nova = novaAba(inicial);
    setAbas([nova]);
    setAtiva(nova.id);
  };

  return {
    abas, aba, url,
    escolher: setAtiva,
    podeVoltar: aba.pos > 0,
    podeAvancar: aba.pos < aba.pilha.length - 1,
    empilhar, andar, abrir, fechar, reiniciar,
  };
}

/**
 * Os atalhos do navegador: Ctrl e uma letra, Alt e as setas, F5. Cada
 * laboratório diz o que cada letra faz nele — a AP034 tem favoritos e
 * downloads, a AP044 não —, e letra sem ação não é capturada: o Ctrl+D do
 * laboratório que não tem favoritos fica com o navegador de verdade.
 *
 * As setas e o F5 não valem dentro de campo de texto, onde Alt+← é do campo.
 */
export function useAtalhosDoNavegador(acoes: {
  ctrl: Record<string, (() => void) | undefined>;
  voltar: () => void;
  avancar: () => void;
  recarregar: () => void;
}) {
  const atual = useRef(acoes);
  atual.current = acoes;
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => {
      const a = atual.current;
      if (e.ctrlKey && !e.altKey) {
        const acao = a.ctrl[e.key.toLowerCase()];
        if (acao) { e.preventDefault(); acao(); }
        return;
      }
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest('input, textarea, select, [contenteditable="true"], [contenteditable="plaintext-only"]')) return;
      if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); a.voltar(); }
      if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); a.avancar(); }
      if (e.key === 'F5') { e.preventDefault(); a.recarregar(); }
    };
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, []);
}
