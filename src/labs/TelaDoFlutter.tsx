import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  Plus, Minus, Trash2, Pencil, Home, User, Users, UsersRound, Star, Heart, Settings, Search, Check, CheckCircle2, X,
  ArrowLeft, ArrowRight, ChevronRight, Info, AlertTriangle, AlertCircle, RefreshCw, Save, Menu, List, LayoutGrid,
  Calendar, CalendarDays, Flag, Trophy, Flame, Map, MapPin, Phone, Mail, Camera, Image, WifiOff, CloudOff,
  GraduationCap, Book, PartyPopper, Timer, Play, Pause, Square, ThumbsUp, MoreVertical, Share2, Bell, Lock, Eye,
  Trees, TreePine, Footprints, Compass, Bus, Utensils, Music, Volleyball, PawPrint, Medal, Award, Sun, Moon, RotateCw,
  Smartphone, PlusCircle, MinusCircle, LogOut, Wifi, Battery, Signal, type LucideIcon,
} from 'lucide-react';
import type { IconeDoFlutter } from './iconesDoFlutter';
import type { NoDeTela, Orientacao } from './appFlutter';
import { TAMANHO_DA_TELA, type Moldura } from './appFlutter';

/**
 * A tela do celular: desenha a árvore que o `AppFlutter` monta.
 *
 * O desenho imita o Material 3, que é o padrão do Flutter 3.24 — a barra do
 * alto clara, o botão flutuante de cantos arredondados, a cor do tema
 * saindo da semente. Não é o motor do Flutter: é uma tradução para HTML do
 * que cada widget pediu, e a tradução segue a regra de layout que importa
 * para a vereda — a coluna não dá altura a quem está dentro dela, e por isso
 * a lista precisa do `Expanded`.
 *
 * O que se toca chama o aplicativo (`aoTocar`), e o aplicativo devolve a
 * árvore nova. A tela não guarda estado de widget nenhum: o texto do campo
 * vem do aplicativo, como o do `TextEditingController`.
 */

const ICONES: Record<IconeDoFlutter, LucideIcon> = {
  add: Plus, remove: Minus, delete: Trash2, edit: Pencil, home: Home, person: User, people: Users, group: UsersRound,
  star: Star, star_border: Star, favorite: Heart, favorite_border: Heart, settings: Settings, search: Search,
  check: Check, check_circle: CheckCircle2, close: X, arrow_back: ArrowLeft, arrow_forward: ArrowRight,
  chevron_right: ChevronRight, info: Info, warning: AlertTriangle, error: AlertCircle, refresh: RefreshCw, save: Save,
  menu: Menu, list: List, grid_view: LayoutGrid, calendar_today: Calendar, event: CalendarDays, flag: Flag,
  emoji_events: Trophy, local_fire_department: Flame, map: Map, location_on: MapPin, phone: Phone, email: Mail,
  camera_alt: Camera, image: Image, wifi_off: WifiOff, cloud_off: CloudOff, school: GraduationCap, book: Book,
  celebration: PartyPopper, timer: Timer, play_arrow: Play, pause: Pause, stop: Square, thumb_up: ThumbsUp,
  more_vert: MoreVertical, share: Share2, notifications: Bell, lock: Lock, visibility: Eye, park: Trees,
  forest: TreePine, hiking: Footprints, explore: Compass, directions_bus: Bus, restaurant: Utensils,
  music_note: Music, sports_soccer: Volleyball, pets: PawPrint, military_tech: Medal, workspace_premium: Award,
  light_mode: Sun, dark_mode: Moon, rotate_right: RotateCw, phone_android: Smartphone, add_circle: PlusCircle,
  remove_circle: MinusCircle, logout: LogOut,
};
const PREENCHIDOS = new Set<string>(['star', 'favorite']);

export interface AcoesDaTela {
  aoTocar: (id: string) => void;
  aoTocarItem: (id: string, i: number) => void;
  aoDigitar: (id: string, texto: string) => void;
  aoEnviar: (id: string) => void;
  aoVoltar: () => void;
}

interface Limite { v: boolean; h: boolean }

const ALINHAR: Record<string, string> = {
  start: 'flex-start', end: 'flex-end', center: 'center', spaceBetween: 'space-between',
  spaceAround: 'space-around', spaceEvenly: 'space-evenly', stretch: 'stretch', baseline: 'baseline',
};

const margem = (m: unknown): string | undefined =>
  (Array.isArray(m) ? `${m[1]}px ${m[2]}px ${m[3]}px ${m[0]}px` : undefined);

function Desenho({ no, acoes, limite, podeVoltar }: { no: NoDeTela | null; acoes: AcoesDaTela; limite: Limite; podeVoltar: boolean }): ReactNode {
  if (!no) return null;
  const p = no.props;
  const um = (k: string, lim = limite) => <Desenho no={no.filhos[k] as NoDeTela | null} acoes={acoes} limite={lim} podeVoltar={podeVoltar} />;
  const varios = (k: string, lim = limite) => ((no.filhos[k] as NoDeTela[] | undefined) ?? []).map(f => (
    <Desenho key={f.id} no={f} acoes={acoes} limite={lim} podeVoltar={podeVoltar} />
  ));
  switch (no.tipo) {
    case 'Scaffold':
      return (
        <div className="fl-scaffold" style={{ background: p.fundo as string | undefined }}>
          {um('appBar')}
          <div className="fl-corpo">{um('body', { v: true, h: true })}</div>
          {no.filhos.floatingActionButton && <div className="fl-fab-lugar">{um('floatingActionButton')}</div>}
          {um('bottomNavigationBar')}
        </div>
      );
    case 'AppBar': {
      const temSeta = podeVoltar && !no.filhos.leading && p.setaAutomatica !== false;
      return (
        <div className="fl-appbar" style={{ background: p.fundo as string | undefined, color: p.frente as string | undefined }}>
          {no.filhos.leading ? <div className="fl-appbar-lead">{um('leading')}</div>
            : temSeta ? (
              <button type="button" className="fl-icone-botao" aria-label="Voltar" onClick={acoes.aoVoltar}>
                <ArrowLeft size={24} aria-hidden />
              </button>
            ) : null}
          <div className={`fl-appbar-titulo${p.centralizado ? ' fl-centro' : ''}`}>{um('title', { v: false, h: false })}</div>
          <div className="fl-appbar-acoes">{varios('actions')}</div>
        </div>
      );
    }
    case 'Text': {
      const e = (p.estilo ?? {}) as Record<string, number | string | boolean | undefined>;
      const linhas = p.linhas as number | undefined;
      const estilo: CSSProperties = {
        fontSize: e.tamanho as number | undefined, fontWeight: e.peso as number | undefined,
        fontStyle: e.italico ? 'italic' : undefined, color: e.cor as string | undefined,
        letterSpacing: e.espacamento as number | undefined, lineHeight: e.altura as number | undefined,
        textAlign: (p.alinhamento === 'start' ? 'left' : p.alinhamento === 'end' ? 'right' : p.alinhamento) as CSSProperties['textAlign'],
      };
      if (linhas) Object.assign(estilo, { display: '-webkit-box', WebkitLineClamp: linhas, WebkitBoxOrient: 'vertical', overflow: 'hidden' });
      return <div className="fl-texto" style={estilo}>{p.texto as string}</div>;
    }
    case 'Column': case 'Row': {
      const vertical = no.tipo === 'Column';
      const max = p.ocupaTudo !== false && (vertical ? limite.v : limite.h);
      const filhos = (no.filhos.children as NoDeTela[]) ?? [];
      return (
        <div className={vertical ? 'fl-coluna' : 'fl-linha'} style={{
          justifyContent: ALINHAR[p.principal as string] ?? 'flex-start',
          alignItems: ALINHAR[p.cruzado as string] ?? 'center',
          [vertical ? 'height' : 'width']: max ? '100%' : undefined,
        }}>
          {filhos.map(f => {
            const flex = f.tipo === 'Expanded' || f.tipo === 'Flexible' || f.tipo === 'Spacer';
            const lim = vertical ? { v: flex && limite.v, h: limite.h } : { v: limite.v, h: flex && limite.h };
            return <Desenho key={f.id} no={f} acoes={acoes} limite={lim} podeVoltar={podeVoltar} />;
          })}
        </div>
      );
    }
    case 'Wrap':
      return <div className="fl-wrap" style={{ columnGap: p.espaco as number | undefined, rowGap: p.espacoEntreLinhas as number | undefined }}>{varios('children')}</div>;
    case 'Expanded': case 'Flexible':
      return <div className="fl-flex" style={{ flex: `${p.flex as number} 1 ${p.aperta ? '0' : 'auto'}` }}>{um('child', { v: true, h: true })}</div>;
    case 'Spacer': return <div style={{ flex: `${p.flex as number} 1 0` }} />;
    case 'Center':
      return <div className="fl-centro-caixa" style={{ width: limite.h ? '100%' : undefined, height: limite.v ? '100%' : undefined }}>{um('child', { v: false, h: false })}</div>;
    case 'SafeArea': return <div className="fl-cheio">{um('child')}</div>;
    case 'Padding':
      return <div className="fl-padding" style={{ padding: margem(p.margens) }}>{um('child')}</div>;
    case 'SizedBox':
      return (
        <div className="fl-caixa" style={{ width: p.largura as number | undefined, height: p.altura as number | undefined }}>
          {um('child', { v: p.altura !== undefined || limite.v, h: p.largura !== undefined || limite.h })}
        </div>
      );
    case 'Container':
      return (
        <div className="fl-caixa" style={{
          width: p.largura as number | undefined, height: p.altura as number | undefined, background: p.cor as string | undefined,
          borderRadius: p.raio as number | undefined, padding: margem(p.preenchimento), margin: margem(p.margem),
        }}>
          {um('child', { v: p.altura !== undefined || limite.v, h: p.largura !== undefined || limite.h })}
        </div>
      );
    case 'ListView': case 'SingleChildScrollView':
      return (
        <div className={`fl-rolagem${p.horizontal ? ' fl-horizontal' : ''}`} style={{ padding: margem(p.preenchimento) }}>
          {no.tipo === 'ListView' ? varios('children', p.horizontal ? { v: limite.v, h: false } : { v: false, h: true })
            : um('child', p.horizontal ? { v: limite.v, h: false } : { v: false, h: true })}
        </div>
      );
    case 'GridView':
      return (
        <div className="fl-grade" style={{
          gridTemplateColumns: `repeat(${p.colunas as number}, minmax(0, 1fr))`, rowGap: p.espacoPrincipal as number | undefined,
          columnGap: p.espacoCruzado as number | undefined, padding: margem(p.preenchimento),
        }}>
          {((no.filhos.children as NoDeTela[]) ?? []).map(f => (
            <div key={f.id} className="fl-celula" style={{ aspectRatio: String(p.proporcao ?? 1) }}>
              <Desenho no={f} acoes={acoes} limite={{ v: true, h: true }} podeVoltar={podeVoltar} />
            </div>
          ))}
        </div>
      );
    case 'Icon': {
      const C = ICONES[p.icone as IconeDoFlutter];
      const tam = (p.tamanho as number | undefined) ?? 24;
      if (!C) return <span className="fl-icone" style={{ width: tam, height: tam }} />;
      return <C className="fl-icone" size={tam} color={p.cor as string | undefined} fill={PREENCHIDOS.has(p.icone as string) ? 'currentColor' : 'none'} aria-label={p.icone as string} />;
    }
    case 'CircleAvatar': {
      const r = ((p.raio as number | undefined) ?? 20) * 2;
      return <div className="fl-avatar" style={{ width: r, height: r, background: p.fundo as string | undefined, color: p.frente as string | undefined }}>{um('child', { v: false, h: false })}</div>;
    }
    case 'Card':
      return <div className="fl-card" style={{ background: p.cor as string | undefined, margin: margem(p.margem) }}>{um('child')}</div>;
    case 'Divider':
      return <div className="fl-divisor" style={{ height: (p.altura as number | undefined) ?? 16 }}><span style={{ height: (p.espessura as number | undefined) ?? 1, background: p.cor as string | undefined }} /></div>;
    case 'Chip': return <div className="fl-chip">{um('avatar')}{um('label', { v: false, h: false })}</div>;
    case 'ElevatedButton': case 'FilledButton': case 'TextButton': case 'OutlinedButton': {
      const classe = { ElevatedButton: 'fl-elevado', FilledButton: 'fl-cheio-botao', TextButton: 'fl-texto-botao', OutlinedButton: 'fl-contorno' }[no.tipo];
      return (
        <button type="button" className={`fl-botao ${classe}`} disabled={!!p.desligado} onClick={() => acoes.aoTocar(no.id)}>
          {um('child', { v: false, h: false })}
        </button>
      );
    }
    case 'IconButton':
      return (
        <button type="button" className="fl-icone-botao" disabled={!!p.desligado} title={p.dica as string | undefined}
          aria-label={(p.dica as string | undefined) ?? 'Botão'} style={{ color: p.cor as string | undefined }} onClick={() => acoes.aoTocar(no.id)}>
          {um('icon')}
        </button>
      );
    case 'FloatingActionButton':
      return (
        <button type="button" className="fl-fab" title={p.dica as string | undefined} aria-label={(p.dica as string | undefined) ?? 'Botão flutuante'}
          style={{ background: p.fundo as string | undefined }} onClick={() => acoes.aoTocar(no.id)}>
          {um('child', { v: false, h: false })}
        </button>
      );
    case 'ListTile': {
      const conteudo = (
        <>
          {no.filhos.leading && <div className="fl-tile-lead">{um('leading', { v: false, h: false })}</div>}
          <div className="fl-tile-textos">
            <div className="fl-tile-titulo">{um('title', { v: false, h: true })}</div>
            {no.filhos.subtitle && <div className="fl-tile-sub">{um('subtitle', { v: false, h: true })}</div>}
          </div>
          {no.filhos.trailing && <div className="fl-tile-trail">{um('trailing', { v: false, h: false })}</div>}
        </>
      );
      return p.tocavel
        ? <button type="button" className="fl-tile fl-tocavel" onClick={() => acoes.aoTocar(no.id)}>{conteudo}</button>
        : <div className="fl-tile">{conteudo}</div>;
    }
    case 'CircularProgressIndicator':
      return <div className="fl-giro" role="progressbar" aria-label="Carregando" style={{ borderTopColor: p.cor as string | undefined }} />;
    case 'LinearProgressIndicator':
      return <div className="fl-barra" role="progressbar" aria-label="Carregando"><span style={{ background: p.cor as string | undefined, width: p.valor === undefined ? undefined : `${(p.valor as number) * 100}%` }} className={p.valor === undefined ? 'fl-barra-anda' : ''} /></div>;
    case 'TextField':
      return (
        <label className={`fl-campo${p.contorno ? ' fl-campo-contorno' : ''}${p.erro ? ' fl-campo-erro' : ''}`}>
          {p.rotuloDoCampo !== null && p.rotuloDoCampo !== undefined && <span className="fl-campo-rotulo">{p.rotuloDoCampo as string}</span>}
          <span className="fl-campo-linha">
            {no.filhos.prefixIcon && um('prefixIcon')}
            <input
              value={p.valor as string}
              placeholder={(p.dica as string | undefined) ?? undefined}
              type={p.senha ? 'password' : 'text'}
              inputMode={p.numerico ? 'numeric' : undefined}
              onChange={e => acoes.aoDigitar(no.id, e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') acoes.aoEnviar(no.id); }}
            />
          </span>
          {typeof (p.erro ?? p.ajuda) === 'string' && <span className="fl-campo-ajuda">{(p.erro ?? p.ajuda) as string}</span>}
        </label>
      );
    case 'Checkbox':
      return (
        <button type="button" role="checkbox" aria-checked={!!p.marcado} aria-label="Caixa de marcar" className={`fl-checkbox${p.marcado ? ' fl-marcado' : ''}`}
          disabled={!p.tocavel} onClick={() => acoes.aoTocar(no.id)}>
          {p.marcado ? <Check size={14} strokeWidth={3} aria-hidden /> : null}
        </button>
      );
    case 'Switch':
      return (
        <button type="button" role="switch" aria-checked={!!p.ligado} aria-label="Chave" className={`fl-switch${p.ligado ? ' fl-ligado' : ''}`}
          disabled={!p.tocavel} onClick={() => acoes.aoTocar(no.id)}>
          <span />
        </button>
      );
    case 'BottomNavigationBar': {
      const rotulos = (p.rotulos as (string | null)[]) ?? [];
      const icones = (no.filhos.items as NoDeTela[]) ?? [];
      return (
        <div className="fl-barra-baixo">
          {icones.map((ic, i) => (
            <button type="button" key={ic.id} className={`fl-barra-item${i === p.atual ? ' fl-atual' : ''}`}
              onClick={() => acoes.aoTocarItem(no.id, i)}>
              <Desenho no={ic} acoes={acoes} limite={{ v: false, h: false }} podeVoltar={podeVoltar} />
              <span>{rotulos[i] ?? ''}</span>
            </button>
          ))}
        </div>
      );
    }
    case 'AlertDialog':
      return (
        <div className="fl-dialogo" role="dialog">
          {no.filhos.title && <div className="fl-dialogo-titulo">{um('title', { v: false, h: true })}</div>}
          {no.filhos.content && <div className="fl-dialogo-conteudo">{um('content', { v: false, h: true })}</div>}
          <div className={`fl-dialogo-acoes${p.empilhado ? ' fl-dialogo-pilha' : ''}`}>{varios('actions', { v: false, h: false })}</div>
        </div>
      );
    case 'Imagem':
      return (
        <div className="fl-imagem" role="img" aria-label={(p.descricao as string | undefined) ?? 'Imagem'}>
          <CenaDoEmulador />
        </div>
      );
    case 'Tocavel':
      return <div role="button" tabIndex={0} className="fl-tocavel fl-tocavel-caixa" onClick={() => acoes.aoTocar(no.id)}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acoes.aoTocar(no.id); } }}>{um('child')}</div>;
    case 'Camera':
      return (
        <div className="fl-camera">
          <div className="fl-camera-visor"><CenaDoEmulador /></div>
          <div className="fl-camera-barra">
            <button type="button" className="fl-camera-cancelar" onClick={() => acoes.aoTocar('camera:cancelar')}>Cancelar</button>
            <button type="button" className="fl-camera-disparo" aria-label="Tirar foto" onClick={() => acoes.aoTocar('camera:foto')} />
            <span className="fl-camera-vazio" />
          </div>
        </div>
      );
    case 'SnackBar': return <div className="fl-aviso">{um('content', { v: false, h: true })}</div>;
    case 'Erro': return <div className="fl-erro" role="alert">{p.mensagem as string}</div>;
    case 'Vazio': return null;
    default:
      return <div className="fl-desconhecido">{(p.classe as string) ?? no.tipo}{um('child')}</div>;
  }
}

/**
 * A cena que a câmera do emulador mostra: o Android Studio desenha uma sala
 * virtual, e é ela que sai na foto — o laboratório não liga a câmera de quem
 * estuda, porque a lição é sobre pedir a permissão, e não sobre a foto.
 */
function CenaDoEmulador() {
  return (
    <svg viewBox="0 0 120 160" preserveAspectRatio="xMidYMid slice" className="fl-cena" aria-hidden>
      <rect width="120" height="96" fill="#C9D6DF" />
      <rect x="62" y="16" width="40" height="44" fill="#8EC5E8" stroke="#F2F2F2" strokeWidth="3" />
      <line x1="82" y1="16" x2="82" y2="60" stroke="#F2F2F2" strokeWidth="2" />
      <rect y="96" width="120" height="64" fill="#A47A55" />
      <rect x="14" y="70" width="44" height="8" fill="#5B3F2A" />
      <rect x="18" y="78" width="4" height="30" fill="#5B3F2A" /><rect x="50" y="78" width="4" height="30" fill="#5B3F2A" />
      <circle cx="36" cy="62" r="8" fill="#2E7D32" /><rect x="33" y="62" width="6" height="8" fill="#8D6E63" />
    </svg>
  );
}

/** A tela do aplicativo, sem a moldura do aparelho. */
export function TelaDoAplicativo({ arvore, acoes, release = false }: { arvore: NoDeTela | null; acoes: AcoesDaTela; release?: boolean }) {
  if (!arvore || arvore.tipo !== 'MaterialApp') {
    return <div className="fl-app"><Desenho no={arvore} acoes={acoes} limite={{ v: true, h: true }} podeVoltar={false} /></div>;
  }
  const p = arvore.props;
  const tema = (p.tema ?? {}) as Record<string, string | undefined>;
  const tela = arvore.filhos.tela as NoDeTela | null;
  const podeVoltar = !!tela?.props.podeVoltar;
  const estilo = {
    '--fl-primaria': tema.primaria ?? '#6750A4', '--fl-suave': tema.suave ?? '#EADDFF',
    '--fl-inversa': tema.inversa ?? '#D0BCFF', '--fl-fundo': tema.fundo ?? '#FEF7FF',
  } as CSSProperties;
  return (
    <div className="fl-app" style={estilo}>
      <Desenho no={tela} acoes={acoes} limite={{ v: true, h: true }} podeVoltar={podeVoltar} />
      {((arvore.filhos.dialogos as NoDeTela[]) ?? []).map(d => (
        <div key={d.id} className="fl-veu"><Desenho no={d} acoes={acoes} limite={{ v: false, h: false }} podeVoltar={false} /></div>
      ))}
      {arvore.filhos.aviso && <div className="fl-aviso-lugar"><Desenho no={arvore.filhos.aviso as NoDeTela} acoes={acoes} limite={{ v: false, h: true }} podeVoltar={false} /></div>}
      {p.faixaDeDepuracao !== false && !release && <div className="fl-debug" aria-hidden>DEBUG</div>}
    </div>
  );
}

/** O aparelho inteiro: a moldura, a barra de status e a tela, na escala que couber. */
export function Celular({ aparelho, orientacao, children, rotulo, alturaMaxima }: {
  aparelho: Moldura; orientacao: Orientacao; children: ReactNode; rotulo?: string;
  /** A altura que o aparelho pode ocupar na página: em pé, ele encolhe para o console caber embaixo. */
  alturaMaxima?: number;
}) {
  const t = TAMANHO_DA_TELA[aparelho];
  const largura = orientacao === 'retrato' ? t.largura : t.altura;
  const altura = orientacao === 'retrato' ? t.altura : t.largura;
  const borda = 12;
  const ref = useRef<HTMLDivElement>(null);
  const [disponivel, setDisponivel] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setDisponivel(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pelaAltura = alturaMaxima ? alturaMaxima / (altura + borda * 2) : 1;
  const escala = Math.min(1, pelaAltura, disponivel ? disponivel / (largura + borda * 2) : 1);
  const hora = '9:41';
  return (
    <div ref={ref} className="fl-lugar-do-celular" style={{ height: (altura + borda * 2) * escala }}>
      <div className={`fl-celular fl-${aparelho}${aparelho === 'ipad' ? ' fl-iphone' : aparelho === 'tablet' ? ' fl-android' : ''}`} aria-label={rotulo ?? `Tela do ${aparelho === 'android' ? 'Android' : aparelho === 'tablet' ? 'tablet' : aparelho === 'ipad' ? 'iPad' : 'iPhone'}`}
        style={{ width: largura + borda * 2, height: altura + borda * 2, transform: `scale(${escala})` }}>
        <div className="fl-vidro" style={{ width: largura, height: altura }}>
          <div className="fl-status">
            <span>{hora}</span>
            {aparelho === 'iphone' && orientacao === 'retrato' && <span className="fl-ilha" />}
            <span className="fl-status-icones"><Signal size={12} aria-hidden /><Wifi size={12} aria-hidden /><Battery size={14} aria-hidden /></span>
          </div>
          <div className="fl-area">{children}</div>
          {aparelho === 'android' || aparelho === 'tablet' ? <div className="fl-nav-android" /> : <div className="fl-indicador-ios" />}
        </div>
      </div>
    </div>
  );
}

/* A tela do aplicativo é clara como a de um celular, e diz a própria cor:
   a plataforma pinta os títulos de quase branco, que some no fundo claro. */
export const CSS_DO_FLUTTER = `
.fl-lugar-do-celular { width: 100%; display: flex; justify-content: center; }
.fl-celular { transform-origin: top center; flex: none; border-radius: 34px; background: #1B1B1F; padding: 12px;
  box-shadow: 0 10px 30px rgba(0,0,0,.45); }
.fl-iphone { border-radius: 46px; }
.fl-vidro { position: relative; overflow: hidden; border-radius: 24px; background: #FEF7FF; display: flex; flex-direction: column;
  font-family: Roboto, 'Segoe UI', system-ui, sans-serif; color: #1D1B20; font-size: 14px; line-height: 1.35; }
.fl-iphone .fl-vidro { border-radius: 36px; font-family: -apple-system, 'SF Pro Text', Roboto, system-ui, sans-serif; }
.fl-status { height: 28px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 18px;
  font-size: 12px; font-weight: 600; color: #1D1B20; position: relative; }
.fl-iphone .fl-status { height: 44px; padding: 0 30px; }
.fl-ilha { position: absolute; left: 50%; top: 10px; width: 110px; height: 28px; transform: translateX(-50%); background: #000; border-radius: 16px; }
.fl-status-icones { display: inline-flex; gap: 4px; align-items: center; }
.fl-area { flex: 1; min-height: 0; position: relative; }
.fl-nav-android { height: 18px; flex: none; display: flex; justify-content: center; align-items: center; }
.fl-nav-android::after { content: ''; width: 90px; height: 4px; border-radius: 2px; background: #49454F; }
.fl-indicador-ios { height: 20px; flex: none; display: flex; justify-content: center; align-items: center; }
.fl-indicador-ios::after { content: ''; width: 120px; height: 5px; border-radius: 3px; background: #1D1B20; }
.fl-app { position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--fl-fundo, #FEF7FF); color: #1D1B20; overflow: hidden; }
.fl-app h1, .fl-app h2, .fl-app h3 { color: inherit; }
.fl-scaffold { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; background: var(--fl-fundo, #FEF7FF); }
.fl-corpo { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden; }
.fl-corpo > * { flex: 1; min-height: 0; }
.fl-appbar { height: 64px; flex: none; display: flex; align-items: center; gap: 4px; padding: 0 4px 0 4px; background: var(--fl-fundo, #FEF7FF); color: #1D1B20; }
.fl-appbar-titulo { flex: 1; min-width: 0; padding-left: 12px; font-size: 22px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fl-appbar-titulo.fl-centro { text-align: center; }
.fl-appbar-titulo .fl-texto { font-size: inherit; }
.fl-appbar-lead { padding-left: 4px; }
.fl-appbar-acoes { display: flex; align-items: center; }
.fl-texto { white-space: pre-wrap; overflow-wrap: anywhere; min-width: 0; }
.fl-coluna { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
.fl-linha { display: flex; flex-direction: row; min-width: 0; }
.fl-wrap { display: flex; flex-wrap: wrap; }
.fl-flex { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.fl-flex > * { flex: 1; min-height: 0; min-width: 0; }
.fl-centro-caixa { display: flex; align-items: center; justify-content: center; min-height: 0; }
.fl-cheio { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.fl-padding { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.fl-caixa { display: flex; flex-direction: column; flex: none; min-width: 0; box-sizing: border-box; }
.fl-rolagem { overflow: auto; height: 100%; display: flex; flex-direction: column; min-height: 0; }
.fl-rolagem > * { flex: none; }
.fl-rolagem.fl-horizontal { flex-direction: row; overflow-x: auto; overflow-y: hidden; }
.fl-grade { display: grid; overflow: auto; height: 100%; align-content: start; }
.fl-celula { min-width: 0; display: flex; flex-direction: column; }
.fl-celula > * { flex: 1; min-height: 0; }
.fl-icone { flex: none; color: #49454F; }
.fl-avatar { border-radius: 50%; display: flex; align-items: center; justify-content: center; background: var(--fl-suave, #EADDFF);
  color: #21005D; font-weight: 500; flex: none; overflow: hidden; }
.fl-card { background: #F7F2FA; border-radius: 12px; margin: 4px; box-shadow: 0 1px 2px rgba(0,0,0,.3), 0 1px 3px 1px rgba(0,0,0,.15); overflow: hidden; }
.fl-divisor { display: flex; align-items: center; flex: none; }
.fl-divisor span { display: block; width: 100%; background: #CAC4D0; }
.fl-chip { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 1px solid #79747E; border-radius: 8px; font-size: 14px; }
.fl-botao { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 24px;
  border-radius: 20px; border: 0; font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; flex: none; }
.fl-botao .fl-texto { color: inherit; }
.fl-botao .fl-icone { color: inherit; }
.fl-elevado { background: #F7F2FA; color: var(--fl-primaria, #6750A4); box-shadow: 0 1px 2px rgba(0,0,0,.3), 0 1px 3px 1px rgba(0,0,0,.15); }
.fl-cheio-botao { background: var(--fl-primaria, #6750A4); color: #fff; }
.fl-texto-botao { background: transparent; color: var(--fl-primaria, #6750A4); padding: 0 12px; }
.fl-contorno { background: transparent; color: var(--fl-primaria, #6750A4); border: 1px solid #79747E; }
.fl-botao:disabled { background: rgba(29,27,32,.12); color: rgba(29,27,32,.45); box-shadow: none; cursor: default; }
.fl-texto-botao:disabled, .fl-contorno:disabled { background: transparent; }
.fl-icone-botao { width: 48px; height: 48px; border: 0; border-radius: 50%; background: transparent; color: #49454F;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex: none; }
.fl-icone-botao .fl-icone { color: inherit; }
.fl-icone-botao:hover { background: rgba(29,27,32,.08); }
.fl-icone-botao:disabled { opacity: .38; cursor: default; }
.fl-fab-lugar { position: absolute; right: 16px; bottom: 16px; }
.fl-scaffold:has(.fl-barra-baixo) .fl-fab-lugar { bottom: 96px; }
.fl-fab { width: 56px; height: 56px; border-radius: 16px; border: 0; background: var(--fl-suave, #EADDFF); color: #21005D;
  display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 3px 6px rgba(0,0,0,.25); }
.fl-fab .fl-icone { color: inherit; }
.fl-tile { display: flex; align-items: center; gap: 16px; width: 100%; min-height: 56px; padding: 8px 16px; box-sizing: border-box;
  background: transparent; border: 0; text-align: left; font: inherit; color: inherit; }
.fl-tocavel { cursor: pointer; }
.fl-tocavel:hover { background: rgba(29,27,32,.06); }
.fl-tile-textos { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.fl-tile-titulo { font-size: 16px; color: #1D1B20; }
.fl-tile-sub { font-size: 14px; color: #49454F; }
.fl-tile-lead, .fl-tile-trail { flex: none; display: flex; align-items: center; }
.fl-giro { width: 36px; height: 36px; flex: none; border-radius: 50%; border: 4px solid rgba(103,80,164,.18); border-top-color: var(--fl-primaria, #6750A4);
  animation: fl-gira 1s linear infinite; }
@keyframes fl-gira { to { transform: rotate(360deg); } }
.fl-barra { height: 4px; width: 100%; background: rgba(103,80,164,.18); overflow: hidden; flex: none; }
.fl-barra span { display: block; height: 100%; background: var(--fl-primaria, #6750A4); }
.fl-barra-anda { width: 40%; animation: fl-anda 1.4s ease-in-out infinite; }
@keyframes fl-anda { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
@media (prefers-reduced-motion: reduce) { .fl-giro { animation-duration: 3s; } .fl-barra-anda { animation: none; width: 100%; opacity: .6; } }
.fl-campo { display: flex; flex-direction: column; gap: 2px; width: 100%; box-sizing: border-box; }
.fl-campo-rotulo { font-size: 12px; color: var(--fl-primaria, #6750A4); }
.fl-campo-linha { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid #49454F; background: #F3EDF7; border-radius: 4px 4px 0 0; padding: 0 12px; }
.fl-campo-contorno .fl-campo-linha { border: 1px solid #79747E; border-radius: 4px; background: transparent; }
.fl-campo-erro .fl-campo-linha { border-color: #B3261E; }
.fl-campo-erro .fl-campo-rotulo, .fl-campo-erro .fl-campo-ajuda { color: #B3261E; }
.fl-campo input { flex: 1; min-width: 0; height: 48px; border: 0; background: transparent; font: inherit; font-size: 16px; color: #1D1B20; outline: none; }
.fl-campo-linha:focus-within { border-bottom: 2px solid var(--fl-primaria, #6750A4); }
.fl-campo-ajuda { font-size: 12px; color: #49454F; padding: 0 12px; }
.fl-checkbox { width: 20px; height: 20px; margin: 14px; border: 2px solid #49454F; border-radius: 2px; background: transparent;
  display: inline-flex; align-items: center; justify-content: center; color: #fff; cursor: pointer; flex: none; padding: 0; }
.fl-checkbox.fl-marcado { background: var(--fl-primaria, #6750A4); border-color: var(--fl-primaria, #6750A4); }
.fl-switch { width: 52px; height: 32px; border-radius: 16px; border: 2px solid #79747E; background: #E6E0E9; position: relative; cursor: pointer; flex: none; padding: 0; }
.fl-switch span { position: absolute; top: 6px; left: 6px; width: 16px; height: 16px; border-radius: 50%; background: #79747E; transition: left .15s; }
.fl-switch.fl-ligado { background: var(--fl-primaria, #6750A4); border-color: var(--fl-primaria, #6750A4); }
.fl-switch.fl-ligado span { left: 24px; top: 2px; width: 24px; height: 24px; background: #fff; }
.fl-barra-baixo { height: 80px; flex: none; display: flex; background: #F3EDF7; }
.fl-barra-item { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 0;
  background: transparent; font: inherit; font-size: 12px; color: #49454F; cursor: pointer; }
.fl-barra-item.fl-atual { color: var(--fl-primaria, #6750A4); font-weight: 600; }
.fl-barra-item .fl-icone { color: inherit; }
.fl-veu { position: absolute; inset: 0; background: rgba(0,0,0,.32); display: flex; align-items: center; justify-content: center; padding: 24px; z-index: 3; }
.fl-dialogo { background: #ECE6F0; border-radius: 28px; padding: 24px; width: 100%; max-width: 312px; box-sizing: border-box; display: flex; flex-direction: column; gap: 16px; }
.fl-dialogo-titulo { font-size: 24px; }
.fl-dialogo-conteudo { color: #49454F; }
.fl-dialogo-acoes { display: flex; justify-content: flex-end; gap: 8px; }
.fl-dialogo-pilha { flex-direction: column; align-items: stretch; gap: 0; }
.fl-dialogo-pilha .fl-botao { justify-content: center; }
.fl-imagem { width: 100%; aspect-ratio: 3 / 4; max-height: 260px; overflow: hidden; border-radius: 12px; flex: none; }
.fl-cena { width: 100%; height: 100%; display: block; }
.fl-tocavel-caixa { display: flex; flex-direction: column; min-width: 0; }
.fl-camera { position: absolute; inset: 0; background: #000; display: flex; flex-direction: column; z-index: 2; }
.fl-camera-visor { flex: 1; min-height: 0; }
.fl-camera-barra { height: 110px; flex: none; display: flex; align-items: center; justify-content: space-between; padding: 0 24px; }
.fl-camera-cancelar { background: transparent; border: 0; color: #fff; font: inherit; font-size: 15px; cursor: pointer; width: 72px; text-align: left; }
.fl-camera-disparo { width: 68px; height: 68px; border-radius: 50%; background: #fff; border: 5px solid #9E9E9E; cursor: pointer; }
.fl-camera-vazio { width: 72px; }
.fl-aviso-lugar { position: absolute; left: 12px; right: 12px; bottom: 12px; z-index: 4; }
.fl-aviso { background: #322F35; color: #F5EFF7; border-radius: 4px; padding: 14px 16px; box-shadow: 0 3px 6px rgba(0,0,0,.3); }
.fl-aviso .fl-texto { color: inherit; }
.fl-erro { background: #CC0000; color: #FFFF00; font-family: ui-monospace, monospace; font-size: 11px; padding: 8px; white-space: pre-wrap; overflow: auto; flex: 1; }
.fl-desconhecido { border: 1px dashed #79747E; padding: 4px; font-size: 11px; color: #49454F; }
.fl-debug { position: absolute; top: 9px; right: -27px; transform: rotate(45deg); background: #B71C1C; color: #fff; font-size: 9px;
  font-weight: 700; letter-spacing: .06em; width: 90px; text-align: center; padding: 1px 0; z-index: 5; pointer-events: none; }
`;
