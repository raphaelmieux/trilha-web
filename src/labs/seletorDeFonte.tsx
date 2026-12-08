import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { FAMILIAS, LISTA_DE_FAMILIAS, NOME_DA_CLASSIFICACAO, type Familia } from './design';
import { ORDEM_DAS_CLASSIFICACOES as ORDEM, fontesProcuradas, linhaDaPrevia } from './listaDeFontes';

/**
 * A lista de fontes do editor de design, com cada nome desenhado na fonte dele.
 *
 * ── Por que não um `<select>` ────────────────────────────────────────────
 * O `<select>` nativo escreve as opções na fonte do sistema, em qualquer
 * navegador: o desbravador lia "Georgia — serifada" e "Impact — decorativa" na
 * mesma letra e escolhia pelo nome, que é o contrário do que a lição de
 * tipografia pede. Todo programa de criação mostra a fonte na própria fonte —
 * o Canva, o Figma, o Illustrator, o Word — porque é olhando que se escolhe.
 *
 * ── O que ela mostra ─────────────────────────────────────────────────────
 * As fontes agrupadas pela classificação, que é a matéria da CC-DG001: a
 * classificação deixou de ser um sufixo depois do travessão e passou a ser o
 * título do grupo. Em cima, a prévia: o texto que está selecionado na prancha,
 * escrito na fonte sob o ponteiro — é o "ver antes de aplicar" que todo
 * programa de verdade oferece, e não muda nada no arquivo até o clique.
 *
 * ── Teclado ──────────────────────────────────────────────────────────────
 * É um combobox: o botão abre com Enter, Espaço ou seta para baixo, a caixa
 * de procurar recebe o foco, as setas andam entre as fontes à vista, Enter
 * escolhe, Esc fecha e devolve o foco ao botão. Quem navega por teclado
 * chega a toda fonte sem mouse nenhum.
 */

/* Comentário dentro deste template não leva crase: fecha a string. */
export const CSS_DO_SELETOR_DE_FONTE = `
.dz-fonte { position: relative; }
.dz-fonte-botao {
  width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px;
  background: #1E1F22; color: #E6E6E6; border: 1px solid #4A4D55; border-radius: 4px;
  padding: 3px 6px; font-size: 14px; cursor: pointer; text-align: left; min-height: 28px;
}
.dz-fonte-botao:focus-visible, .dz-fonte-botao[aria-expanded="true"] { outline: none; border-color: #3D6FE0; }
.dz-fonte-botao-nome { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dz-fonte-painel {
  position: absolute; z-index: 45; left: 0; right: 0; top: calc(100% + 2px); min-width: 228px;
  background: #2B2D31; border: 1px solid #4A4D55; border-radius: 6px; box-shadow: 0 10px 24px rgba(0,0,0,.5);
  display: flex; flex-direction: column; max-height: min(430px, 62vh);
}
.dz-fonte-procura { display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-bottom: 1px solid #3A3C42; color: #9A9DA5; }
.dz-fonte-procura input {
  flex: 1; min-width: 0; background: #1E1F22; color: #E6E6E6; border: 1px solid #4A4D55;
  border-radius: 4px; padding: 3px 6px; font-size: 12px; font-family: inherit;
}
.dz-fonte-procura input:focus { outline: none; border-color: #3D6FE0; }
.dz-fonte-previa {
  padding: 8px 10px; border-bottom: 1px solid #3A3C42; background: #FFFFFF; color: #1F2A24;
  font-size: 20px; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dz-fonte-previa-rotulo { display: block; font: 10px system-ui, 'Segoe UI', Roboto, sans-serif; color: #6B6E76; margin-bottom: 2px; text-transform: uppercase; letter-spacing: .05em; }
.dz-fonte-lista { overflow-y: auto; padding: 4px; }
.dz-fonte-grupo { padding: 6px 8px 2px; font-size: 10.5px; color: #9A9DA5; text-transform: uppercase; letter-spacing: .06em; }
.dz-fonte-opcao {
  display: flex; align-items: center; gap: 8px; padding: 5px 8px; border-radius: 4px; cursor: pointer;
  color: #E6E6E6; font-size: 16px; line-height: 1.25;
}
.dz-fonte-opcao[data-ativa="true"] { background: #3D6FE0; color: #FFFFFF; }
.dz-fonte-opcao-nome { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dz-fonte-opcao-amostra { flex: none; font-size: 13px; opacity: .75; }
.dz-fonte-marca { width: 14px; flex: none; }
.dz-fonte-vazio { padding: 10px; font-size: 12px; color: #9A9DA5; }
`;

export function SeletorDeFonte({ valor, aoEscolher, amostra }: {
  /** A família da seleção; ausente quando os textos escolhidos têm várias. */
  valor: Familia | undefined;
  aoEscolher: (f: Familia) => void;
  /** O texto que a prévia escreve: o da seleção. */
  amostra?: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [procura, setProcura] = useState('');
  const [ativa, setAtiva] = useState<Familia | null>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const procuraRef = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const id = useId();

  const visiveis = useMemo(() => fontesProcuradas(procura), [procura]);

  const abrir = () => {
    setProcura('');
    setAtiva(valor ?? LISTA_DE_FAMILIAS[0]);
    setAberto(true);
  };
  const fechar = (devolverFoco = true) => {
    setAberto(false);
    if (devolverFoco) botao.current?.focus();
  };
  const escolher = (f: Familia) => { aoEscolher(f); fechar(); };

  useEffect(() => { if (aberto) procuraRef.current?.focus(); }, [aberto]);

  /* Clicar fora fecha sem escolher nada. */
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  /* A opção ativa fica à vista quando as setas a levam para fora da lista. */
  useEffect(() => {
    if (!aberto || !ativa) return;
    const el = [...(lista.current?.querySelectorAll<HTMLElement>('[data-familia]') ?? [])].find(e => e.dataset.familia === ativa);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [aberto, ativa]);

  const teclasDaProcura = (e: React.KeyboardEvent) => {
    const k = ativa ? visiveis.indexOf(ativa) : -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!visiveis.length) return;
      const passo = e.key === 'ArrowDown' ? 1 : -1;
      const proxima = k < 0 ? 0 : (k + passo + visiveis.length) % visiveis.length;
      setAtiva(visiveis[proxima]);
    } else if (e.key === 'Home' && visiveis.length) { e.preventDefault(); setAtiva(visiveis[0]); }
    else if (e.key === 'End' && visiveis.length) { e.preventDefault(); setAtiva(visiveis[visiveis.length - 1]); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const f = ativa && visiveis.includes(ativa) ? ativa : visiveis[0];
      if (f) escolher(f);
    } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fechar(); }
    else if (e.key === 'Tab') setAberto(false);
  };

  const naPrevia = ativa ?? valor;
  const grupos = ORDEM.map(c => ({ c, fontes: visiveis.filter(f => FAMILIAS[f].classificacao === c) }))
    .filter(g => g.fontes.length > 0);

  return (
    <div className="dz-fonte" ref={raiz}>
      <button type="button" ref={botao} className="dz-fonte-botao" role="combobox" aria-label="Família"
        aria-haspopup="listbox" aria-expanded={aberto} aria-controls={`${id}-lista`} data-valor={valor ?? ''}
        style={valor ? { fontFamily: FAMILIAS[valor].pilha } : undefined}
        onClick={() => (aberto ? fechar() : abrir())}
        onKeyDown={e => {
          if (!aberto && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(); }
        }}>
        <span className="dz-fonte-botao-nome">{valor ?? 'Várias'}</span>
        <ChevronDown className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
      </button>
      {aberto && (
        <div className="dz-fonte-painel">
          <label className="dz-fonte-procura">
            <Search className="w-3.5 h-3.5 flex-none" aria-hidden="true" />
            <input ref={procuraRef} type="text" aria-label="Procurar fonte" placeholder="Procurar fonte"
              value={procura} role="searchbox" aria-controls={`${id}-lista`}
              aria-activedescendant={ativa && visiveis.includes(ativa) ? `${id}-${LISTA_DE_FAMILIAS.indexOf(ativa)}` : undefined}
              onChange={e => {
                setProcura(e.target.value);
                const primeira = fontesProcuradas(e.target.value)[0];
                setAtiva(primeira ?? null);
              }}
              onKeyDown={teclasDaProcura} />
          </label>
          <div className="dz-fonte-previa" aria-live="polite"
            style={naPrevia ? { fontFamily: FAMILIAS[naPrevia].pilha } : undefined}>
            <span className="dz-fonte-previa-rotulo">Prévia{naPrevia ? ` — ${naPrevia}` : ''}</span>
            {linhaDaPrevia(amostra)}
          </div>
          <div className="dz-fonte-lista" id={`${id}-lista`} role="listbox" aria-label="Fontes" ref={lista}>
            {grupos.length === 0 && <div className="dz-fonte-vazio">Nenhuma fonte com esse nome.</div>}
            {grupos.map(g => (
              <div key={g.c} role="group" aria-label={NOME_DA_CLASSIFICACAO[g.c]}>
                <div className="dz-fonte-grupo" aria-hidden="true">{NOME_DA_CLASSIFICACAO[g.c]}</div>
                {g.fontes.map(f => (
                  <div key={f} id={`${id}-${LISTA_DE_FAMILIAS.indexOf(f)}`} role="option" className="dz-fonte-opcao"
                    data-familia={f} aria-selected={f === valor} data-ativa={f === ativa}
                    title={`${f} — ${NOME_DA_CLASSIFICACAO[g.c].toLowerCase()}`}
                    onPointerEnter={() => setAtiva(f)}
                    onPointerDown={e => e.preventDefault()}
                    onClick={() => escolher(f)}>
                    <span className="dz-fonte-marca" aria-hidden="true">{f === valor && <Check className="w-3.5 h-3.5" />}</span>
                    <span className="dz-fonte-opcao-nome" style={{ fontFamily: FAMILIAS[f].pilha }}>{f}</span>
                    <span className="dz-fonte-opcao-amostra" style={{ fontFamily: FAMILIAS[f].pilha }} aria-hidden="true">Aa</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
