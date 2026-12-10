import { useEffect, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { BUSCADOR, type Origem, type Resultado, type Visita } from './redeDoNavegador';
import { CAMADA_DO_MENU, CAMADA_DO_VEU_DO_MENU } from './camadas';

/*
 * As páginas que todo navegador de laboratório mostra, qualquer que seja a
 * rede: o buscador, os resultados, o histórico e as duas páginas de erro —
 * o site que não existe e a página que o site não tem.
 *
 * Moram aqui pela razão de `navegador.tsx`: são do programa, e não do
 * exercício. A AP034 e a AP044 abrem o mesmo Buscador, e ele não pode ter
 * duas caras. Os sites de cada rede, esses, moram no laboratório dela.
 */

type Ir = (url: string, origem: Origem) => void;

/** Um link de página: abre o endereço nesta aba, como o clique comum. */
export function LinkDaPagina({ para, ir, origem = 'link', children, className }: {
  para: string; ir: Ir; origem?: Origem; children: ReactNode; className?: string;
}) {
  return (
    <a href={para} className={className ?? 'rd-a'} onClick={e => { e.preventDefault(); ir(para, origem); }}>{children}</a>
  );
}

export function CaixaDeBusca({ inicial = '', pesquisar, grande }: { inicial?: string; pesquisar: (q: string) => void; grande?: boolean }) {
  const [q, setQ] = useState(inicial);
  useEffect(() => setQ(inicial), [inicial]);
  return (
    <form className={`rd-busca${grande ? ' grande' : ''}`} role="search" onSubmit={e => { e.preventDefault(); pesquisar(q); }}>
      <Search className="w-4 h-4 flex-shrink-0" aria-hidden />
      <input value={q} onChange={e => setQ(e.target.value)} aria-label="Pesquisar no Buscador" placeholder="Pesquisar no Buscador" spellCheck={false} />
      <button type="submit" className="rd-botao">Pesquisar</button>
    </form>
  );
}

export function InicioDoBuscador({ pesquisar, dica }: { pesquisar: (q: string) => void; dica: ReactNode }) {
  return (
    <div className="rd-inicio">
      <p className="rd-logo">Buscador</p>
      <CaixaDeBusca pesquisar={pesquisar} grande />
      <p className="rd-cinza">{dica}</p>
    </div>
  );
}

/**
 * A página de resultados. O patrocinado vem marcado, em cima, como o buscador
 * de verdade o põe: é o primeiro que aparece, e por isso é o que mais gente
 * abre sem ler o que é.
 */
export function ResultadosDoBuscador({ consulta, resultados, ir, pesquisar }: {
  consulta: string; resultados: Resultado[]; ir: Ir; pesquisar: (q: string) => void;
}) {
  return (
    <div className="rd-resultados">
      <div className="rd-topo-busca">
        <LinkDaPagina para={`https://${BUSCADOR}/`} ir={ir} className="rd-logo pequeno">Buscador</LinkDaPagina>
        <CaixaDeBusca inicial={consulta} pesquisar={pesquisar} />
      </div>
      {resultados.length === 0
        ? <p className="rd-cinza">Nenhum resultado para <strong>{consulta}</strong>. Confira se as aspas e os operadores estão certos, ou use menos palavras.</p>
        : <p className="rd-cinza">Cerca de {resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'}</p>}
      <ol className="rd-lista">
        {resultados.map(r => (
          <li key={r.url}>
            {r.patrocinado && <span className="rd-patrocinado">Patrocinado</span>}
            <p className="rd-site">{r.site} <span>· {r.url}</span></p>
            <LinkDaPagina para={r.url} ir={ir} origem="busca" className="rd-titulo-resultado">{r.titulo}</LinkDaPagina>
            <p className="rd-resumo">{r.resumo}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function HistoricoDoNavegador({ visitas, titulo, ir }: { visitas: Visita[]; titulo: (url: string) => string; ir: Ir }) {
  return (
    <div className="rd-corpo">
      <h1>Histórico</h1>
      {visitas.length === 0 && <p className="rd-cinza">As páginas que você visitar aparecem aqui.</p>}
      <ul className="rd-historico">
        {[...visitas].reverse().map((v, i) => (
          <li key={`${v.url}-${i}`}><LinkDaPagina para={v.url} ir={ir} origem="historico">{titulo(v.url)}</LinkDaPagina> <span className="rd-cinza">{v.url}</span></li>
        ))}
      </ul>
    </div>
  );
}

/** O site existe, e a página não. */
export function PaginaInexistente({ host, ir }: { host: string; ir: Ir }) {
  return (
    <div className="rd-erro">
      <h1>404</h1>
      <p>Esta página não existe em <strong>{host}</strong>.</p>
      {host.includes('.') && <LinkDaPagina para={`https://${host}/`} ir={ir}>Ir para a primeira página do site</LinkDaPagina>}
    </div>
  );
}

/** Ninguém responde por esse nome: é o que a internet diz de um endereço que não existe. */
export function SemSite({ host }: { host: string }) {
  return (
    <div className="rd-erro">
      <h1>Não é possível acessar esse site</h1>
      <p>Não foi possível encontrar o endereço do servidor de <strong>{host}</strong>.</p>
      <ul><li>Confira se o endereço foi digitado certo.</li><li>Ou pesquise o nome do site no Buscador.</li></ul>
    </div>
  );
}

/* O painel lateral e as janelas ficam acima da bolha de tarefas, que no
   celular ocupa a metade de baixo da tela — ver `camadas.ts`. */
export const CSS_DAS_PAGINAS = `
.rd-area { flex: 1; min-height: 0; display: flex; position: relative; background: #FFFFFF; }
.rd-pagina { flex: 1; min-width: 0; overflow-y: auto; background: #FFFFFF; color: #202124; padding-bottom: 96px; line-height: 1.5; }
/* A plataforma pinta h1..h4 de quase branco, e a página é branca: cada site diz a própria cor. */
.rd-pagina :is(h1, h2, h3) { color: #202124; }
.rd-recuperado { margin: 10px 16px 0; background: #E6F4EA; color: #0D652D; padding: 6px 8px; border-radius: 6px; font-size: 12.5px; }
.rd-cinza { color: #5F6368; font-size: 12.5px; }
.rd-vermelho { color: #B3261E; font-size: 13px; }
.rd-mono { font-family: ui-monospace, Consolas, monospace; font-size: 13px; word-break: break-all; }
.rd-a { color: #1A0DAB; background: none; border: none; padding: 0; cursor: pointer; text-decoration: underline; font: inherit; text-align: left; }
.rd-link-azul { color: #1A73E8; background: none; border: none; padding: 4px 0; cursor: pointer; font-size: 13px; }
.rd-botao { padding: 7px 14px; background: #1A73E8; color: #FFFFFF; border: none; border-radius: 999px; cursor: pointer; font-weight: 500; font-size: 13px; }
.rd-botao:hover { background: #1765CC; }
.rd-botao-sec { padding: 5px 12px; background: #FFFFFF; color: #202124; border: 1px solid #DADCE0; border-radius: 999px; cursor: pointer; font-size: 12.5px; }
.rd-botao-sec[aria-pressed="true"] { background: #E8F0FE; border-color: #1A73E8; color: #174EA6; font-weight: 600; }
.rd-inicio { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 12vh 16px 0; text-align: center; }
.rd-logo { font-size: 34px; font-weight: 700; color: #1A73E8; letter-spacing: -.02em; text-decoration: none; }
.rd-logo.pequeno { font-size: 20px; }
.rd-busca { display: flex; align-items: center; gap: 8px; width: min(560px, 100%); padding: 5px 5px 5px 14px; border: 1px solid #DADCE0; border-radius: 999px; background: #FFFFFF; color: #5F6368; }
.rd-busca.grande { box-shadow: 0 1px 6px rgba(32,33,36,.18); }
.rd-busca input { flex: 1; min-width: 0; border: none; outline: none; background: none; color: #202124; font-size: 15px; }
.rd-resultados { padding: 12px 20px; }
.rd-topo-busca { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
.rd-lista { display: flex; flex-direction: column; gap: 18px; max-width: 640px; margin-top: 10px; }
.rd-site { color: #202124; font-size: 12.5px; word-break: break-all; }
.rd-site span { color: #4D5156; }
.rd-titulo-resultado { color: #1A0DAB; font-size: 18px; line-height: 1.3; text-decoration: none; }
.rd-titulo-resultado:hover { text-decoration: underline; }
.rd-resumo { color: #4D5156; font-size: 13.5px; }
.rd-cabecalho { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding: 12px 20px; }
.rd-marca { font-size: 20px; font-weight: 700; color: inherit; text-decoration: none; }
.rd-menu { display: flex; gap: 14px; }
.rd-menu .rd-a, .rd-cabecalho .rd-a { color: inherit; }
.rd-corpo { padding: 16px 20px; max-width: 760px; }
.rd-corpo h1 { font-size: 24px; font-weight: 700; color: #202124; margin-bottom: 8px; line-height: 1.25; }
.rd-corpo h2 { font-size: 17px; font-weight: 700; color: #202124; margin: 16px 0 6px; }
.rd-corpo p { margin-bottom: 8px; }
.rd-historico { list-style: none; padding-left: 0; display: flex; flex-direction: column; gap: 6px; }
.rd-erro { padding: 10vh 24px 0; max-width: 620px; margin: 0 auto; color: #202124; display: flex; flex-direction: column; gap: 10px; }
.rd-erro ul { list-style: disc; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
.rd-patrocinado { display: inline-block; font-weight: 700; color: #202124; font-size: 12px; margin-bottom: 2px; }
.rd-erro h1 { font-size: 24px; font-weight: 600; }
.rd-painel { position: absolute; top: 6px; right: 8px; z-index: ${CAMADA_DO_MENU}; width: min(380px, calc(100% - 16px)); background: #FFFFFF; color: #202124;
  border-radius: 8px; padding: 12px; box-shadow: 0 2px 6px rgba(60,64,67,.3), 0 4px 16px rgba(60,64,67,.15); display: flex; flex-direction: column; gap: 8px; }
.rd-veu { position: absolute; inset: 0; z-index: ${CAMADA_DO_VEU_DO_MENU}; background: rgba(32,33,36,.35); display: flex; align-items: center; justify-content: center; padding: 16px; }
.rd-dialogo { width: min(440px, 100%); background: #FFFFFF; color: #202124; border-radius: 8px; padding: 16px; display: flex; flex-direction: column; gap: 10px;
  box-shadow: 0 8px 28px rgba(0,0,0,.3); font-size: 13.5px; }
.rd-dialogo-titulo { display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 15px; }
.rd-campo-dialogo { display: grid; grid-template-columns: 110px minmax(0, 1fr); align-items: center; gap: 8px; }
.rd-campo-dialogo input { padding: 6px 8px; border: 1px solid #8A8886; border-radius: 3px; color: #202124; background: #FFFFFF; font: inherit; }
.rd-dialogo-botoes { display: flex; gap: 8px; justify-content: flex-end; flex-wrap: wrap; }
.rd-sistema { border-top: 4px solid #B3261E; }
@media (max-width: 767px) {
  .rd-veu { align-items: flex-start; padding-top: 24px; }
  .rd-campo-dialogo { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .rd-corpo, .rd-resultados { padding: 12px; }
}
`;
