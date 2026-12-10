import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, ArrowRight, RotateCw, Home, Lock, TriangleAlert, Star, Plus, X, Globe, Info,
} from 'lucide-react';
import { CAMADA_DO_MENU } from './camadas';

/**
 * A janela do navegador: abas, a barra com voltar, avançar, recarregar e
 * início, o campo de endereço com o cadeado, a estrela dos favoritos e a barra
 * de favoritos.
 *
 * Não imita marca nenhuma, pela regra do editor de código: o desbravador vai
 * encontrar o Chrome, o Edge ou o Firefox, e o que os três têm em comum é o
 * arranjo — abas em cima, a barra embaixo delas, o cadeado à esquerda do
 * endereço e a estrela à direita. É ele que se desenha aqui.
 *
 * Saiu antes da cópia, pela decisão de `word.tsx`: a pesquisa da AP045 tinha
 * a sua barra, e a navegação da AP034 ia ter a dela. Duas cópias divergem no
 * primeiro ajuste, e a trilha passaria a mostrar dois navegadores.
 *
 * Nenhuma peça guarda o que é do exercício. O que cada peça faz entra pela
 * presença do setter, como o `aoBuscar` do Explorador: sem `aoDigitar` o
 * endereço é só leitura, sem `aoNovaAba` não há "+", sem `aoFavoritar` não há
 * estrela. Prometer um gesto que não muda nada ensina a desconfiar do programa.
 * O que a peça guarda é só da tela — se o campo está sendo editado, se a
 * janela do cadeado está aberta.
 */

export interface AbaDoNavegador { id: string; titulo: string }

export function AbasDoNavegador({ abas, ativa, aoEscolher, aoFechar, aoNovaAba }: {
  abas: AbaDoNavegador[];
  ativa: string;
  aoEscolher?: (id: string) => void;
  aoFechar?: (id: string) => void;
  aoNovaAba?: () => void;
}) {
  return (
    <div className="nav-abas" role="tablist" aria-label="Abas">
      {abas.map(a => (
        <div key={a.id} className={`nav-aba${a.id === ativa ? ' ativa' : ''}`}>
          <button type="button" role="tab" aria-selected={a.id === ativa} className="nav-aba-titulo"
            title={a.titulo} onClick={() => aoEscolher?.(a.id)}>
            <Globe className="w-3.5 h-3.5 flex-shrink-0" aria-hidden />
            <span>{a.titulo}</span>
          </button>
          {aoFechar && (
            <button type="button" className="nav-aba-fechar" aria-label={`Fechar a aba ${a.titulo}`}
              title="Fechar a aba (Ctrl+W)" onClick={() => aoFechar(a.id)}>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      ))}
      {aoNovaAba && (
        <button type="button" className="nav-nova-aba" aria-label="Nova aba" title="Nova aba (Ctrl+T)" onClick={aoNovaAba}>
          <Plus className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

/** Como o navegador descreve a conexão: com cadeado, sem ele, ou página do próprio navegador. */
export type Conexao = 'segura' | 'nao-segura' | 'interna' | 'erro';

export interface PropsDaBarra {
  endereco: string;
  conexao: Conexao;
  podeVoltar?: boolean;
  podeAvancar?: boolean;
  aoVoltar?: () => void;
  aoAvancar?: () => void;
  aoRecarregar?: () => void;
  aoInicio?: () => void;
  /** Com ele, o endereço se edita e Enter navega. Sem ele, é só leitura. */
  aoDigitar?: (texto: string) => void;
  /** O nome do site, para a janela do cadeado. */
  site?: string;
  favorito?: boolean;
  aoFavoritar?: () => void;
  /** Botões do exercício, à direita da estrela. */
  extras?: ReactNode;
  /** Ref do campo, para o Ctrl+L. */
  campoRef?: React.RefObject<HTMLInputElement>;
}

/**
 * O endereço como o navegador o mostra: com o acento e o espaço, e não com o
 * %C3%AD que viaja pela rede. O campo, quando se edita, também mostra assim, e
 * o navegador codifica de novo ao abrir.
 */
function paraLer(url: string): string {
  try { return decodeURI(url); } catch { return url; }
}

export function BarraDoNavegador(p: PropsDaBarra) {
  const [editando, setEditando] = useState<string | null>(null);
  const [cadeadoAberto, setCadeadoAberto] = useState(false);
  const proprio = useRef<HTMLInputElement>(null);
  const campo = p.campoRef ?? proprio;

  /* O endereço mudou de fora (um link, voltar): o que estava sendo digitado
     sai, como no navegador. */
  useEffect(() => { setEditando(null); setCadeadoAberto(false); }, [p.endereco]);

  const Icone = p.conexao === 'segura' ? Lock : p.conexao === 'interna' ? Info : TriangleAlert;
  const rotulo = p.conexao === 'segura' ? 'Ver informações do site: conexão segura'
    : p.conexao === 'nao-segura' ? 'Ver informações do site: não seguro'
      : p.conexao === 'erro' ? 'Ver informações do site: erro de conexão' : 'Página do navegador';

  return (
    <div className="nav-barra">
      {p.aoVoltar && (
        <button type="button" className="nav-icone" aria-label="Voltar" title="Voltar (Alt+←)" onClick={p.aoVoltar} disabled={!p.podeVoltar}>
          <ArrowLeft className="w-4 h-4" />
        </button>
      )}
      {p.aoAvancar && (
        <button type="button" className="nav-icone" aria-label="Avançar" title="Avançar (Alt+→)" onClick={p.aoAvancar} disabled={!p.podeAvancar}>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
      {p.aoRecarregar && (
        <button type="button" className="nav-icone nav-some-no-celular" aria-label="Recarregar" title="Recarregar (F5)" onClick={p.aoRecarregar}>
          <RotateCw className="w-4 h-4" />
        </button>
      )}
      {p.aoInicio && (
        <button type="button" className="nav-icone" aria-label="Página inicial" title="Página inicial" onClick={p.aoInicio}>
          <Home className="w-4 h-4" />
        </button>
      )}
      <div className={`nav-endereco${editando !== null ? ' editando' : ''}`}>
        <button type="button" className={`nav-cadeado ${p.conexao}`} aria-label={rotulo} aria-expanded={cadeadoAberto}
          onClick={() => setCadeadoAberto(a => !a)}>
          <Icone className="w-3.5 h-3.5" />
          {p.conexao === 'nao-segura' && <span className="nav-nao-seguro">Não seguro</span>}
        </button>
        {p.aoDigitar ? (
          <form className="nav-form" role="search" onSubmit={e => {
            e.preventDefault();
            p.aoDigitar!(editando ?? paraLer(p.endereco));
            setEditando(null);
            campo.current?.blur();
          }}>
            <input ref={campo} className="nav-campo" aria-label="Endereço" spellCheck={false} autoComplete="off"
              placeholder="Pesquise ou digite um endereço"
              value={editando ?? paraLer(p.endereco)}
              onFocus={e => { setEditando(paraLer(p.endereco)); e.currentTarget.select(); }}
              onBlur={() => setEditando(null)}
              onKeyDown={e => { if (e.key === 'Escape') { setEditando(null); e.currentTarget.blur(); } }}
              onChange={e => setEditando(e.target.value)} />
          </form>
        ) : (
          <span className="nav-campo nav-so-leitura" aria-label="Endereço">{paraLer(p.endereco)}</span>
        )}
        {p.aoFavoritar && (
          <button type="button" className={`nav-estrela${p.favorito ? ' ligada' : ''}`}
            aria-label={p.favorito ? 'Tirar dos favoritos' : 'Adicionar aos favoritos'} aria-pressed={!!p.favorito}
            title={p.favorito ? 'Tirar dos favoritos' : 'Adicionar aos favoritos (Ctrl+D)'} onClick={p.aoFavoritar}>
            <Star className="w-4 h-4" fill={p.favorito ? 'currentColor' : 'none'} />
          </button>
        )}
        {cadeadoAberto && (
          <div className="nav-info" role="dialog" aria-label="Informações do site">
            {p.conexao === 'segura' && (<>
              <p className="nav-info-titulo"><Lock className="w-4 h-4" /> A conexão é segura</p>
              <p>As informações que você envia a <strong>{p.site}</strong> vão criptografadas: ninguém no caminho consegue ler.</p>
              <p className="nav-info-nota">O cadeado diz que a conversa é secreta, e não que o site é honesto. Quem é o dono diz o nome.</p>
            </>)}
            {p.conexao === 'nao-segura' && (<>
              <p className="nav-info-titulo nav-alerta"><TriangleAlert className="w-4 h-4" /> A conexão não é segura</p>
              <p>Não digite informações sensíveis, como senhas ou números de cartão, em <strong>{p.site}</strong>: elas viajam abertas e podem ser lidas no caminho.</p>
            </>)}
            {p.conexao === 'erro' && (<>
              <p className="nav-info-titulo nav-alerta"><TriangleAlert className="w-4 h-4" /> A conexão não é particular</p>
              <p>O certificado deste site não é de ninguém que o navegador conheça.</p>
            </>)}
            {p.conexao === 'interna' && <p>Esta é uma página do próprio navegador.</p>}
          </div>
        )}
      </div>
      {p.extras}
    </div>
  );
}

export function BarraDeFavoritos({ favoritos, aoAbrir }: {
  favoritos: { url: string; titulo: string }[];
  aoAbrir: (url: string) => void;
}) {
  return (
    <div className="nav-favoritos" aria-label="Barra de favoritos">
      {favoritos.length === 0
        ? <span className="nav-favoritos-vazia">Para ter acesso rápido, adicione favoritos na estrela da barra de endereço.</span>
        : favoritos.map(f => (
          <button key={f.url} type="button" className="nav-favorito" title={f.url} onClick={() => aoAbrir(f.url)}>
            <Star className="w-3 h-3" aria-hidden /> <span>{f.titulo}</span>
          </button>
        ))}
    </div>
  );
}

export const CSS_DA_JANELA_DO_NAVEGADOR = `
.nav-janela {
  background: #DEE1E6; color: #202124; flex: 1; min-height: 0;
  display: flex; flex-direction: column;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 14px;
}
.nav-abas { display: flex; align-items: flex-end; gap: 2px; padding: 6px 8px 0; background: #DEE1E6; overflow-x: auto; flex-shrink: 0; }
.nav-aba {
  display: flex; align-items: center; min-width: 0; max-width: 220px; flex: 0 1 220px;
  background: transparent; color: #3C4043; border-radius: 8px 8px 0 0;
}
.nav-aba.ativa { background: #FFFFFF; color: #202124; }
.nav-aba:not(.ativa):hover { background: #ECEEF1; }
.nav-aba-titulo {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 6px; padding: 7px 4px 7px 12px;
  background: none; border: none; color: inherit; font-size: 12.5px; cursor: pointer; text-align: left;
}
.nav-aba-titulo span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nav-aba-fechar, .nav-nova-aba {
  display: inline-flex; align-items: center; justify-content: center; border: none; background: none;
  color: #3C4043; border-radius: 50%; cursor: pointer;
}
.nav-aba-fechar { width: 20px; height: 20px; margin-right: 6px; flex-shrink: 0; }
.nav-nova-aba { width: 28px; height: 28px; margin: 0 0 3px 2px; flex-shrink: 0; }
.nav-aba-fechar:hover, .nav-nova-aba:hover { background: #D3D6DB; }
.nav-barra { display: flex; align-items: center; gap: 4px; padding: 6px 8px; background: #FFFFFF; flex-shrink: 0; }
.nav-icone {
  display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex-shrink: 0;
  background: none; border: none; border-radius: 50%; color: #3C4043; cursor: pointer;
}
.nav-icone:hover { background: #F1F3F4; }
.nav-icone:disabled { color: #9AA0A6; cursor: default; background: none; }
.nav-icone[aria-pressed="true"] { background: #E8F0FE; color: #174EA6; }
.nav-endereco {
  position: relative; flex: 1; min-width: 0; display: flex; align-items: center; gap: 4px; padding: 2px 4px 2px 6px;
  background: #F1F3F4; border-radius: 999px; border: 2px solid transparent;
}
.nav-endereco.editando { background: #FFFFFF; border-color: #1A73E8; }
.nav-cadeado {
  display: inline-flex; align-items: center; gap: 4px; padding: 4px 6px; border: none; border-radius: 999px;
  background: none; color: #3C4043; cursor: pointer; flex-shrink: 0; font-size: 12.5px;
}
.nav-cadeado:hover { background: #DADCE0; }
.nav-cadeado.nao-segura, .nav-cadeado.erro { color: #B3261E; }
.nav-nao-seguro { font-weight: 500; }
.nav-form { flex: 1; min-width: 0; display: flex; }
.nav-campo {
  flex: 1; min-width: 0; border: none; outline: none; background: none; color: #202124;
  font-size: 14px; padding: 5px 4px; font-family: inherit;
}
.nav-so-leitura { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nav-estrela {
  display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex-shrink: 0;
  border: none; border-radius: 50%; background: none; color: #5F6368; cursor: pointer;
}
.nav-estrela:hover { background: #DADCE0; }
.nav-estrela.ligada { color: #1A73E8; }
.nav-info {
  position: absolute; top: calc(100% + 6px); left: 0; z-index: ${CAMADA_DO_MENU}; width: min(340px, 86vw);
  background: #FFFFFF; color: #202124; border-radius: 8px; padding: 12px 14px;
  box-shadow: 0 2px 6px rgba(60,64,67,.3), 0 4px 16px rgba(60,64,67,.15);
  display: flex; flex-direction: column; gap: 6px; font-size: 13px; line-height: 1.45;
}
.nav-info-titulo { display: flex; align-items: center; gap: 6px; font-weight: 600; }
.nav-alerta { color: #B3261E; }
.nav-info-nota { color: #5F6368; font-size: 12px; }
.nav-favoritos {
  display: flex; align-items: center; gap: 2px; padding: 2px 8px 4px; background: #FFFFFF; flex-shrink: 0;
  border-bottom: 1px solid #DADCE0; overflow-x: auto; min-height: 30px;
}
.nav-favoritos-vazia { color: #5F6368; font-size: 12px; white-space: nowrap; }
.nav-favorito {
  display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; max-width: 220px; flex-shrink: 0;
  border: none; border-radius: 999px; background: none; color: #3C4043; font-size: 12px; cursor: pointer;
}
.nav-favorito span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nav-favorito:hover { background: #F1F3F4; }
@media (max-width: 767px) {
  .nav-some-no-celular { display: none; }
  .nav-aba { flex-basis: 140px; }
  .nav-barra { gap: 0; padding: 6px 4px; }
  .nav-icone { width: 30px; }
}
`;
