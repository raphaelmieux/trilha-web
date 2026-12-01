import type { CSSProperties, ReactNode } from 'react';
import {
  Star, Heart, User, Users, UsersRound, House, Settings, Plus, Minus, Trash2, Pencil, Check, CheckCircle2, Circle, X,
  ChevronRight, ChevronLeft, Info, AlertTriangle, Flag, Trophy, Flame, Map, MapPin, Phone, Mail, Camera, Image, Calendar,
  Clock, Timer, Book, Leaf, TreePine, Tent, Footprints, Bus, Utensils, Music, PawPrint, Medal, Award, Sun, Moon, Bell, Lock,
  Eye, Search, List, LayoutGrid, RotateCcw, ArrowRight, ArrowLeft, PlusCircle, MinusCircle, ThumbsUp, Globe, Code2,
  Compass, Mountain, Droplet, Zap, type LucideIcon,
} from 'lucide-react';
import type { NoDeTela } from './appFlutter';

/**
 * A tela do iPhone: desenha a árvore que o `AppIos` monta.
 *
 * O desenho imita o iOS 18 — o título grande que encolhe na tela de
 * detalhe, a lista em grupos arredondados sobre o cinza do sistema, o botão
 * azul sem moldura, a chave verde. Não é o motor do SwiftUI: é uma tradução
 * para HTML do que cada tela pediu, e a tradução segue a regra de layout que
 * a vereda mostra — a pilha se ajusta ao conteúdo e fica no meio da tela,
 * e só o `Spacer` empurra.
 *
 * O ícone é o nome do SF Symbol que o programa escreveu, desenhado com o
 * mais parecido que a plataforma tem. O nome que não existe não desenha
 * nada, como no iPhone.
 */

const SIMBOLOS: Record<string, LucideIcon> = {
  star: Star, 'star.fill': Star, heart: Heart, 'heart.fill': Heart, person: User, 'person.fill': User,
  'person.2': Users, 'person.2.fill': Users, 'person.3': UsersRound, 'person.3.fill': UsersRound, house: House, 'house.fill': House,
  gear: Settings, gearshape: Settings, plus: Plus, minus: Minus, trash: Trash2, pencil: Pencil, checkmark: Check,
  'checkmark.circle': CheckCircle2, 'checkmark.circle.fill': CheckCircle2, circle: Circle, xmark: X, 'chevron.right': ChevronRight,
  'chevron.left': ChevronLeft, 'info.circle': Info, 'exclamationmark.triangle': AlertTriangle, 'exclamationmark.triangle.fill': AlertTriangle,
  flag: Flag, 'flag.fill': Flag, trophy: Trophy, 'trophy.fill': Trophy, flame: Flame, 'flame.fill': Flame, map: Map, mappin: MapPin,
  phone: Phone, 'phone.fill': Phone, envelope: Mail, camera: Camera, photo: Image, calendar: Calendar, clock: Clock, timer: Timer,
  book: Book, 'book.fill': Book, leaf: Leaf, 'leaf.fill': Leaf, tree: TreePine, tent: Tent, 'tent.fill': Tent, 'figure.walk': Footprints,
  'figure.hiking': Footprints, bus: Bus, 'fork.knife': Utensils, 'music.note': Music, pawprint: PawPrint, 'pawprint.fill': PawPrint,
  medal: Medal, 'medal.fill': Medal, rosette: Award, 'sun.max': Sun, 'sun.max.fill': Sun, moon: Moon, 'moon.fill': Moon, bell: Bell,
  lock: Lock, eye: Eye, magnifyingglass: Search, 'list.bullet': List, 'square.grid.2x2': LayoutGrid, 'arrow.counterclockwise': RotateCcw,
  'arrow.right': ArrowRight, 'arrow.left': ArrowLeft, 'plus.circle': PlusCircle, 'plus.circle.fill': PlusCircle, 'minus.circle': MinusCircle,
  'hand.thumbsup': ThumbsUp, globe: Globe, swift: Code2, safari: Compass, mountain: Mountain, 'mountain.2': Mountain, drop: Droplet,
  bolt: Zap, 'bolt.fill': Zap,
};
const PREENCHIDO = (s: string) => s.endsWith('.fill');

export function simboloExiste(nome: string): boolean { return nome in SIMBOLOS; }

export interface AcoesDoIos {
  aoTocar: (id: string) => void;
  aoAlternar: (id: string) => void;
  aoDigitar: (id: string, texto: string) => void;
  aoPasso: (id: string, delta: number) => void;
  aoVoltar: () => void;
}

const ALINHA: Record<string, string> = { leading: 'flex-start', center: 'center', trailing: 'flex-end', top: 'flex-start', bottom: 'flex-end' };

interface Ctx { acoes: AcoesDoIos; naLista: boolean; estiloBotao?: string }

function Icone({ nome }: { nome: string }) {
  const I = SIMBOLOS[nome];
  if (!I) return null;
  return <I className="ios-icone" size="1.05em" aria-hidden fill={PREENCHIDO(nome) ? 'currentColor' : 'none'} strokeWidth={2} />;
}

function Desenho({ no, ctx }: { no: NoDeTela | null; ctx: Ctx }): ReactNode {
  if (!no) return null;
  const p = no.props;
  const varios = (k: string, c: Ctx = ctx) => ((no.filhos[k] as NoDeTela[] | undefined) ?? []).map(f => <Desenho key={f.id} no={f} ctx={c} />);
  const um = (k: string, c: Ctx = ctx) => <Desenho no={no.filhos[k] as NoDeTela | null} ctx={c} />;
  switch (no.tipo) {
    case 'Pilha':
      return (
        <div className="ios-pilha">
          <div className={`ios-barra${p.grande ? ' ios-barra-grande' : ''}`}>
            {!!p.podeVoltar && (
              <button type="button" className="ios-voltar" onClick={ctx.acoes.aoVoltar}>
                <ChevronLeft size={22} aria-hidden /> Voltar
              </button>
            )}
            {!p.grande && <div className="ios-titulo-curto">{p.titulo as string}</div>}
          </div>
          {!!p.grande && !!p.titulo && <div className="ios-titulo-grande">{p.titulo as string}</div>}
          <div className="ios-conteudo">{um('conteudo')}</div>
        </div>
      );
    case 'VStack': case 'HStack': case 'ZStack': {
      const estilo: CSSProperties = {
        alignItems: no.tipo === 'VStack' ? ALINHA[p.alinhamento as string] ?? 'center' : ALINHA[p.alinhamento as string] ?? 'center',
        gap: p.espaco === null || p.espaco === undefined ? 8 : (p.espaco as number),
      };
      return <div className={`ios-${no.tipo.toLowerCase()}`} style={estilo}>{varios('itens', { ...ctx, naLista: false })}</div>;
    }
    case 'ScrollView': return <div className="ios-rolagem">{varios('itens', { ...ctx, naLista: false })}</div>;
    case 'Text': return <span className="ios-texto">{p.texto as string}</span>;
    case 'Image': return <Icone nome={p.simbolo as string} />;
    case 'Label':
      return <span className="ios-rotulo"><span className="ios-rotulo-icone"><Icone nome={p.simbolo as string} /></span>{p.titulo as string}</span>;
    case 'Spacer': return <div className="ios-espaco" />;
    case 'Divider': return <div className="ios-divisoria" />;
    case 'ProgressView': return <span className="ios-carregando" role="progressbar" aria-label={(p.titulo as string) || 'Carregando'}>{p.titulo as string}</span>;
    case 'Button': {
      const estilo = ctx.estiloBotao;
      return (
        <button type="button" className={`ios-botao${estilo ? ` ios-botao-${estilo}` : ''}${ctx.naLista ? ' ios-botao-linha' : ''}`}
          disabled={!p.tocavel} onClick={() => ctx.acoes.aoTocar(no.id)}>
          {p.titulo as string}{varios('label', { ...ctx, naLista: false })}
        </button>
      );
    }
    case 'Toggle':
      return (
        <label className="ios-alternar">
          <span>{p.titulo as string}</span>
          <button type="button" role="switch" aria-checked={!!p.ligado} aria-label={p.titulo as string} disabled={!p.tocavel}
            className={`ios-chave${p.ligado ? ' ios-ligada' : ''}`} onClick={() => ctx.acoes.aoAlternar(no.id)} />
        </label>
      );
    case 'TextField':
      return (
        <input className="ios-campo" type="text" placeholder={p.placeholder as string} value={p.valor as string}
          aria-label={p.placeholder as string} onChange={e => ctx.acoes.aoDigitar(no.id, e.target.value)} />
      );
    case 'Stepper':
      return (
        <div className="ios-passo">
          <span>{p.titulo as string}</span>
          <span className="ios-passo-botoes">
            <button type="button" aria-label="Diminuir" disabled={!p.tocavel} onClick={() => ctx.acoes.aoPasso(no.id, -1)}><Minus size={16} aria-hidden /></button>
            <button type="button" aria-label="Aumentar" disabled={!p.tocavel} onClick={() => ctx.acoes.aoPasso(no.id, 1)}><Plus size={16} aria-hidden /></button>
          </span>
        </div>
      );
    case 'List': {
      const linhas = (no.filhos.itens as NoDeTela[]) ?? [];
      const grupos: (NoDeTela | NoDeTela[])[] = [];
      for (const l of linhas) {
        if (l.tipo === 'Section') grupos.push(l);
        else if (Array.isArray(grupos[grupos.length - 1])) (grupos[grupos.length - 1] as NoDeTela[]).push(l);
        else grupos.push([l]);
      }
      return (
        <div className="ios-lista" role="list">
          {grupos.map((g, i) => (Array.isArray(g)
            ? <div key={i} className="ios-grupo">{g.map(l => <Linha key={l.id} no={l} ctx={ctx} />)}</div>
            : <Desenho key={g.id} no={g} ctx={ctx} />))}
        </div>
      );
    }
    case 'Section':
      return (
        <div className="ios-secao">
          {!!p.titulo && <div className="ios-secao-titulo">{p.titulo as string}</div>}
          <div className="ios-grupo">{((no.filhos.itens as NoDeTela[]) ?? []).map(l => <Linha key={l.id} no={l} ctx={ctx} />)}</div>
        </div>
      );
    case 'NavigationLink':
      return (
        <button type="button" className={`ios-link${ctx.naLista ? ' ios-link-linha' : ''}`} disabled={!p.tocavel} onClick={() => ctx.acoes.aoTocar(no.id)}>
          <span className="ios-link-rotulo">{p.titulo as string}{varios('label', { ...ctx, naLista: false })}</span>
          {ctx.naLista && <ChevronRight className="ios-seta" size={18} aria-hidden />}
        </button>
      );
    case 'Mod': {
      const e: CSSProperties = {};
      const pad = p.padding as number[] | undefined;
      if (pad) e.padding = `${pad[0]}px ${pad[1]}px ${pad[2]}px ${pad[3]}px`;
      const f = p.fonte as { tamanho: number; peso: number } | undefined;
      if (f) { e.fontSize = f.tamanho; e.fontWeight = f.peso; }
      if (p.negrito) e.fontWeight = 700;
      if (p.italico) e.fontStyle = 'italic';
      if (p.digitos) e.fontVariantNumeric = 'tabular-nums';
      if (p.cor) e.color = p.cor as string;
      if (p.fundo) e.background = p.fundo as string;
      if (p.largura !== undefined) e.width = p.largura as number;
      if (p.altura !== undefined) e.height = p.altura as number;
      if (p.maxLargura !== undefined) { e.maxWidth = p.maxLargura === Infinity ? '100%' : p.maxLargura as number; if (p.maxLargura === Infinity) e.width = '100%'; }
      if (p.maxAltura === Infinity) e.height = '100%';
      if (p.opacidade !== undefined) e.opacity = p.opacidade as number;
      if (p.cantos !== undefined) { e.borderRadius = p.cantos as number; e.overflow = 'hidden'; }
      if (p.alinhamentoTexto) e.textAlign = (p.alinhamentoTexto === 'leading' ? 'left' : p.alinhamentoTexto === 'trailing' ? 'right' : 'center');
      if (p.tint) (e as Record<string, unknown>)['--ios-tint'] = p.tint;
      if (p.alinhamento) { e.display = 'flex'; e.justifyContent = ALINHA[p.alinhamento as string] ?? 'center'; e.alignItems = 'center'; }
      const c2: Ctx = { ...ctx, naLista: false, estiloBotao: (p.estiloBotao as string | undefined) ?? ctx.estiloBotao };
      const conteudo = varios('itens', c2);
      if (p.tocavel) {
        return <div className="ios-mod ios-tocavel" style={e} role="button" tabIndex={0} onClick={() => ctx.acoes.aoTocar(no.id)}
          onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') ctx.acoes.aoTocar(no.id); }}>{conteudo}</div>;
      }
      return <div className={`ios-mod${p.desligado ? ' ios-desligado' : ''}`} style={e}>{conteudo}</div>;
    }
    default: return null;
  }
}

/** Uma linha de lista: o link ganha a seta, o resto fica como está. */
function Linha({ no, ctx }: { no: NoDeTela; ctx: Ctx }) {
  return <div className="ios-linha" role="listitem"><Desenho no={no} ctx={{ ...ctx, naLista: true }} /></div>;
}

/** A tela do aplicativo, sem a moldura do aparelho. */
export function TelaDoIos({ arvore, acoes }: { arvore: NoDeTela | null; acoes: AcoesDoIos }) {
  if (!arvore) return <div className="ios-app ios-vazio" />;
  const tela = arvore.filhos.tela as NoDeTela | null;
  const alertas = (arvore.filhos.alertas as NoDeTela[]) ?? [];
  const ctx: Ctx = { acoes, naLista: false };
  const temPilha = tela?.tipo === 'Pilha';
  return (
    <div className="ios-app">
      {temPilha ? <Desenho no={tela} ctx={ctx} /> : <div className="ios-conteudo ios-solta"><Desenho no={tela} ctx={ctx} /></div>}
      {alertas.map(a => (
        <div key={a.id} className="ios-veu">
          <div className="ios-alerta" role="alertdialog" aria-label={a.props.titulo as string}>
            <div className="ios-alerta-titulo">{a.props.titulo as string}</div>
            <div className="ios-alerta-botoes">
              {((a.filhos.botoes as NoDeTela[]) ?? []).map(b => (
                <button key={b.id} type="button" onClick={() => acoes.aoTocar(b.id)}>{b.props.titulo as string}</button>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* A tela do iPhone é clara, e diz a própria cor: a plataforma pinta os
   títulos de quase branco, que some no fundo claro. */
export const CSS_DO_IOS = `
.ios-app { position: absolute; inset: 0; display: flex; flex-direction: column; background: #FFFFFF; color: #000000;
  font-family: -apple-system, 'SF Pro Text', system-ui, sans-serif; font-size: 17px; line-height: 1.25; --ios-tint: #007AFF; }
.ios-app.ios-vazio { background: linear-gradient(160deg, #3A7BD5, #00D2FF); }
.ios-app h1, .ios-app h2, .ios-app h3 { color: #000000; }
.ios-conteudo { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: auto; }
.ios-solta { padding-bottom: 8px; }
.ios-pilha { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #F2F2F7; }
.ios-pilha .ios-conteudo { justify-content: flex-start; align-items: stretch; }
.ios-pilha .ios-conteudo > :not(.ios-lista) { margin: auto; }
.ios-barra { height: 44px; flex: none; position: relative; display: flex; align-items: center; padding: 0 8px; }
.ios-barra-grande { height: 8px; }
.ios-titulo-curto { position: absolute; left: 50%; transform: translateX(-50%); font-weight: 600; font-size: 17px; white-space: nowrap; }
.ios-titulo-grande { font-size: 34px; font-weight: 700; padding: 4px 16px 8px; letter-spacing: 0.01em; }
.ios-voltar { display: inline-flex; align-items: center; gap: 0; border: 0; background: none; color: var(--ios-tint); font: inherit; cursor: pointer; padding: 0; }
.ios-vstack { display: flex; flex-direction: column; }
.ios-hstack { display: flex; flex-direction: row; align-items: center; }
.ios-zstack { display: grid; place-items: center; }
.ios-zstack > * { grid-area: 1 / 1; }
.ios-rolagem { flex: 1; align-self: stretch; overflow: auto; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.ios-texto { white-space: pre-wrap; }
.ios-icone { flex: none; vertical-align: -0.15em; }
.ios-rotulo { display: inline-flex; align-items: center; gap: 8px; }
.ios-rotulo-icone { color: var(--ios-tint); display: inline-flex; }
.ios-vstack .ios-espaco { flex: 1; min-height: 8px; }
.ios-hstack .ios-espaco { flex: 1; min-width: 8px; }
.ios-espaco { flex: 1; }
.ios-divisoria { align-self: stretch; height: 1px; background: rgba(60,60,67,0.29); }
.ios-carregando { display: inline-flex; align-items: center; gap: 8px; color: rgba(60,60,67,0.6); }
.ios-carregando::before { content: ''; width: 18px; height: 18px; border-radius: 50%; border: 2px solid rgba(60,60,67,0.25); border-top-color: rgba(60,60,67,0.7); animation: ios-gira 0.9s linear infinite; }
@keyframes ios-gira { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ios-carregando::before { animation: none; } }
.ios-botao { border: 0; background: none; color: var(--ios-tint); font: inherit; cursor: pointer; padding: 2px 4px; display: inline-flex; align-items: center; gap: 6px; justify-content: center; }
.ios-botao:disabled { color: rgba(60,60,67,0.3); cursor: default; }
.ios-botao-borderedProminent { background: var(--ios-tint); color: #FFFFFF; border-radius: 999px; padding: 7px 14px; font-weight: 600; }
.ios-botao-bordered { background: rgba(0,122,255,0.15); border-radius: 999px; padding: 7px 14px; }
.ios-botao-borderedProminent:disabled { background: rgba(120,120,128,0.2); color: rgba(60,60,67,0.3); }
.ios-botao-linha { width: 100%; justify-content: flex-start; padding: 0; }
.ios-alternar { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; }
.ios-chave { flex: none; width: 51px; height: 31px; border-radius: 999px; border: 0; background: rgba(120,120,128,0.16); position: relative; cursor: pointer; transition: background .2s; }
.ios-chave::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 3px 8px rgba(0,0,0,.15), 0 1px 1px rgba(0,0,0,.16); transition: left .2s; }
.ios-chave.ios-ligada { background: #34C759; }
.ios-chave.ios-ligada::after { left: 22px; }
@media (prefers-reduced-motion: reduce) { .ios-chave, .ios-chave::after { transition: none; } }
.ios-campo { border: 0; background: transparent; font: inherit; color: #000000; padding: 2px 0; width: 100%; outline: none; }
.ios-campo::placeholder { color: rgba(60,60,67,0.3); }
.ios-app:not(:has(.ios-lista)) .ios-campo { border-bottom: 1px solid rgba(60,60,67,0.29); max-width: 260px; }
.ios-passo { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; }
.ios-passo-botoes { display: inline-flex; background: rgba(118,118,128,0.12); border-radius: 8px; overflow: hidden; }
.ios-passo-botoes button { width: 47px; height: 32px; border: 0; background: none; color: #000000; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.ios-passo-botoes button + button { border-left: 1px solid rgba(60,60,67,0.18); }
.ios-lista { align-self: stretch; padding: 0 16px 16px; display: flex; flex-direction: column; gap: 18px; overflow: auto; }
.ios-secao-titulo { font-size: 13px; text-transform: uppercase; color: rgba(60,60,67,0.6); padding: 0 16px 6px; letter-spacing: 0.02em; }
.ios-grupo { background: #FFFFFF; border-radius: 10px; overflow: hidden; }
.ios-linha { min-height: 44px; padding: 10px 16px; display: flex; align-items: center; position: relative; }
.ios-linha + .ios-linha::before { content: ''; position: absolute; top: 0; left: 16px; right: 0; height: 1px; background: rgba(60,60,67,0.18); }
.ios-link { border: 0; background: none; font: inherit; color: var(--ios-tint); cursor: pointer; padding: 0; display: inline-flex; align-items: center; gap: 8px; }
.ios-link-linha { width: 100%; color: #000000; justify-content: space-between; }
.ios-link-rotulo { display: inline-flex; align-items: center; gap: 8px; text-align: left; }
.ios-seta { color: rgba(60,60,67,0.3); flex: none; }
.ios-mod { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; }
.ios-linha > .ios-mod { align-items: flex-start; }
.ios-tocavel { cursor: pointer; }
.ios-desligado { opacity: 0.5; }
.ios-veu { position: absolute; inset: 0; background: rgba(0,0,0,0.2); display: flex; align-items: center; justify-content: center; z-index: 5; }
.ios-alerta { width: 270px; background: rgba(242,242,247,0.97); border-radius: 14px; text-align: center; overflow: hidden; }
.ios-alerta-titulo { font-weight: 600; font-size: 17px; padding: 19px 16px 15px; }
.ios-alerta-botoes { display: flex; border-top: 1px solid rgba(60,60,67,0.29); }
.ios-alerta-botoes button { flex: 1; border: 0; background: none; color: #007AFF; font: inherit; padding: 11px; cursor: pointer; }
.ios-alerta-botoes button + button { border-left: 1px solid rgba(60,60,67,0.29); font-weight: 600; }
.ios-app button:focus-visible, .ios-tocavel:focus-visible { outline: 2px solid #007AFF; outline-offset: 2px; }
`;
