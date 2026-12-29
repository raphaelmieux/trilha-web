import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import { disporMapa, grupoQueAbre, type NoDoMapa } from '../../lib/mapaDoInicio';
import EmblemaComAnel from './EmblemaComAnel';

/*
 * Os dois mapas da página inicial: o das trilhas e o das veredas.
 *
 * ── A linha é a exigência ────────────────────────────────────────────────
 * Cada nó é um emblema com o anel do andamento, e a linha entre dois nós diz
 * que um pede o outro antes. Ela fica vermelha e cheia quando quem vem antes
 * já foi concluído — o caminho andado —, e cinza tracejada enquanto não. É a
 * mesma gramática da linha das placas na tela da trilha, que é onde o
 * desbravador aprendeu a ler.
 *
 * ── As trilhas por família, as veredas por grupo ─────────────────────────
 * As trilhas são poucas e as exigências delas correm dentro da família: uma
 * fileira por família basta, e ela já é o mapa inteiro. As veredas são
 * cinquenta e uma, com exigências que se ramificam (a CC-ES012 pede três), e
 * caber todas numa tela só seria um novelo. Então um grupo por vez, com abas;
 * o que abre é o grupo de onde a pessoa está.
 *
 * ── No celular, de cima para baixo ───────────────────────────────────────
 * A árvore de Escritório tem sete colunas de profundidade, e deitada ela não
 * cabe em 390 pixels nem encolhida. Em pé, a largura é a do grupo mais cheio
 * de uma camada, que é quatro. As fileiras de trilhas continuam deitadas, com
 * o passo menor e só o código embaixo do emblema — o nome está no leitor de
 * tela e na página a que o nó leva.
 *
 * Todo nó é um link, inclusive o trancado: a página da trilha e a da vereda
 * dizem o que falta para abrir, e o mapa não precisa repetir — mas precisa
 * levar até lá.
 */

interface Geometria {
  tamanho: number;
  largura: number;
  comNome: boolean;
}

const LARGO: Geometria = { tamanho: 56, largura: 92, comNome: true };
const ESTREITO: Geometria = { tamanho: 42, largura: 60, comNome: false };

function No({ n, x, y, aqui, g }: { n: NoDoMapa; x: number; y: number; aqui: boolean; g: Geometria }) {
  return (
    /* O nó se põe pelo centro do anel, e não pelo topo: é por ali que a linha
       da exigência passa, e o anel muda de tamanho no celular. */
    <Link to={n.rota} className="ini-no"
      style={{ left: x, top: y, width: g.largura, translate: `-50% -${(g.tamanho + 16) / 2}px` }}
      aria-label={aqui ? `${n.rotulo}. Você está aqui` : n.rotulo}
      aria-current={aqui ? 'step' : undefined}>
      {aqui && <span className="ini-aqui" aria-hidden="true">{g.comNome ? 'Você está aqui' : 'Aqui'}</span>}
      <EmblemaComAnel code={n.code} tamanho={g.tamanho} pct={n.pct} estado={n.estado} />
      <small aria-hidden="true"><b>{n.code}</b>{g.comNome && n.nome}</small>
    </Link>
  );
}

/** A linha de uma exigência: cheia e vermelha se quem vem antes já foi concluído. */
const traco = (antes: NoDoMapa) => (antes.estado === 'feita'
  ? { stroke: 'var(--color-primary)', strokeWidth: 3 }
  : { stroke: 'var(--ini-linha)', strokeWidth: 2, strokeDasharray: '5 6' });

/* ── As trilhas ──────────────────────────────────────────────────────────── */

export function MapaDasTrilhas({ familias, aqui, estreita }: {
  familias: { nome: string; nos: NoDoMapa[] }[];
  aqui?: string;
  estreita: boolean;
}) {
  const g = estreita ? ESTREITO : LARGO;
  /* Cinco trilhas (Computação) cabem em 390 px sem rolar com este passo. */
  const passo = estreita ? 62 : 140;
  /* A etiqueta "Você está aqui" é mais larga que o nó, e a primeira da fileira
     não pode sair pela esquerda da rolagem, que a cortaria. */
  const margem = estreita ? g.largura / 2 : 64;
  const meio = estreita ? 46 : 54;
  return (
    <section className="card ini-mapa-cartao" aria-labelledby="ini-mapa-trilhas">
      <div className="ini-mapa-cabeca">
        <h2 id="ini-mapa-trilhas" className="ini-rotulo">O mapa das trilhas</h2>
        <Legenda />
      </div>
      <div className="ini-fileiras">
        {familias.map(f => {
          const largura = margem * 2 + (f.nos.length - 1) * passo;
          const x = (i: number) => margem + i * passo;
          const indice = new Map(f.nos.map((n, i) => [n.id, i]));
          return (
            <div key={f.nome} className="ini-fileira">
              <h3 className="ini-familia">{f.nome}</h3>
              <div className="ini-rolagem">
                {/* Alto o bastante para um nome de três linhas embaixo do nó:
                    a rolagem de lado corta o que passa embaixo. */}
                <div className="ini-mapa" style={{ width: largura, height: estreita ? 96 : 140 }}>
                  <svg className="ini-linhas" width={largura} height={meio * 2} aria-hidden="true">
                    {f.nos.flatMap((n, i) => n.antes.filter(a => indice.has(a)).map(a => (
                      <line key={`${a}-${n.id}`} x1={x(indice.get(a)!)} x2={x(i)} y1={meio} y2={meio}
                        {...traco(f.nos[indice.get(a)!])} />
                    )))}
                  </svg>
                  {f.nos.map((n, i) => <No key={n.id} n={n} x={x(i)} y={meio} aqui={n.id === aqui} g={g} />)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ── As veredas ──────────────────────────────────────────────────────────── */

function Arvore({ nos, aqui, estreita }: { nos: NoDoMapa[]; aqui?: string; estreita: boolean }) {
  const d = useMemo(() => disporMapa(nos), [nos]);
  const g = estreita ? ESTREITO : LARGO;
  /* Em pé, a coluna da conta vira linha da tela e vice-versa. */
  const [passoProfundo, passoLado] = estreita ? [96, 74] : [136, 108];
  const margemLado = estreita ? g.largura / 2 + 4 : 56;
  const margemProfunda = estreita ? 56 : 64;
  const xy = (id: string) => {
    const { coluna, linha } = d.lugar.get(id)!;
    return estreita
      ? { x: margemLado + linha * passoLado, y: margemProfunda + coluna * passoProfundo }
      : { x: margemProfunda + coluna * passoProfundo, y: margemLado + linha * passoLado };
  };
  const colunas = d.colunas.length;
  const largura = estreita
    ? margemLado * 2 + (d.altura - 1) * passoLado
    : margemProfunda * 2 + (colunas - 1) * passoProfundo;
  const altura = estreita
    ? margemProfunda + (colunas - 1) * passoProfundo + 56
    : margemLado + (d.altura - 1) * passoLado + 80;
  const porId = new Map(nos.map(n => [n.id, n]));

  return (
    <div className="ini-rolagem">
      <div className="ini-mapa" style={{ width: largura, height: altura, marginInline: 'auto' }}>
        <svg className="ini-linhas" width={largura} height={altura} aria-hidden="true">
          {nos.flatMap(n => n.antes.filter(a => porId.has(a)).map(a => {
            const p = xy(a);
            const q = xy(n.id);
            const curva = estreita
              ? `M ${p.x} ${p.y} C ${p.x} ${(p.y + q.y) / 2}, ${q.x} ${(p.y + q.y) / 2}, ${q.x} ${q.y}`
              : `M ${p.x} ${p.y} C ${(p.x + q.x) / 2} ${p.y}, ${(p.x + q.x) / 2} ${q.y}, ${q.x} ${q.y}`;
            return <path key={`${a}-${n.id}`} d={curva} fill="none" {...traco(porId.get(a)!)} />;
          }))}
        </svg>
        {nos.map(n => {
          const p = xy(n.id);
          return <No key={n.id} n={n} x={p.x} y={p.y} aqui={n.id === aqui} g={g} />;
        })}
      </div>
    </div>
  );
}

export function MapaDasVeredas({ grupos, aqui, estreita }: {
  grupos: { nome: string; nos: NoDoMapa[] }[];
  /** O `id` da vereda do destaque, se ele for uma vereda. */
  aqui?: string;
  estreita: boolean;
}) {
  const [aberto, setAberto] = useState(() => grupoQueAbre(grupos, aqui));
  const grupo = grupos.find(x => x.nome === aberto) ?? grupos[0];
  const feitas = grupos.reduce((s, x) => s + x.nos.filter(n => n.estado === 'feita').length, 0);
  const todas = grupos.reduce((s, x) => s + x.nos.length, 0);
  if (!grupo) return null;
  return (
    <section className="card ini-mapa-cartao" aria-labelledby="ini-mapa-veredas">
      <div className="ini-mapa-cabeca">
        <h2 id="ini-mapa-veredas" className="ini-rotulo">O mapa das veredas</h2>
        <p className="text-xs" style={{ color: 'var(--color-text-dim)' }}>
          {feitas} de {todas} concluídas · curtas, de bônus, e abrem outras
        </p>
      </div>
      {/* Botões que alternam, e não abas de verdade: cada grupo é só outro
          desenho do mesmo mapa, e o Tab passa por eles na ordem em que se
          leem. `aria-pressed` diz qual está aberto. */}
      <div className="ini-abas" role="group" aria-label="Grupos de veredas">
        {grupos.map(x => {
          const deste = x.nos.filter(n => n.estado === 'feita').length;
          return (
            <button key={x.nome} type="button" aria-pressed={x.nome === grupo.nome}
              onClick={() => setAberto(x.nome)}
              aria-label={`${x.nome}, ${deste} de ${x.nos.length} concluídas`}>
              {x.nome}<em aria-hidden="true">{deste}/{x.nos.length}</em>
            </button>
          );
        })}
      </div>
      <Arvore key={grupo.nome} nos={grupo.nos} aqui={aqui} estreita={estreita} />
    </section>
  );
}

function Legenda() {
  return (
    <ul className="ini-legenda" aria-label="Legenda">
      <li><Check className="w-3 h-3" style={{ color: 'var(--color-secondary)' }} aria-hidden="true" /> concluída</li>
      <li><i className="ini-legenda-andando" aria-hidden="true" /> em andamento</li>
      <li><i className="ini-legenda-livre" aria-hidden="true" /> pode começar</li>
      <li><Lock className="w-3 h-3" aria-hidden="true" /> trancada</li>
    </ul>
  );
}
