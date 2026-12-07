import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Download, FileBox, MessageCircle, RotateCcw, Settings, Smartphone, Mail, Store, Plane } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import { Celular, CSS_DO_FLUTTER, TelaDoAplicativo, type AcoesDaTela } from '../labs/TelaDoFlutter';
import { TelaDoIos, CSS_DO_IOS, type AcoesDoIos } from '../labs/TelaDoSwiftUI';
import {
  abrirNoAndroid, abrirNoFlutter, abrirNoIphone, hospedeiroDoProjeto,
  type AppDoProjeto, type PlataformaMobile,
} from '../labs/appDoProjeto';
import { projetoFlutterDaEtapa, type EtapaDoApp } from '../labs/saidasDoClubeFlutter';
import { projetoAndroidDaEtapa } from '../labs/saidasDoClubeAndroid';
import { projetoIosDaEtapa } from '../labs/saidasDoClubeIos';
import {
  EMAIL_DA_ANA, HOJE_DO_INSTALAVEL, METAS_DO_INSTALAVEL, abrirApp, aceitarConvite, arquivar, buildDisponivel, comandoDoFlutter,
  contextoDoInstalavel, convidar, distribuir, enviar, gerarAssinado, instalar, instalarTestFlight, irPara,
  permitirDesconhecidos, problemaDaChave, terminarProcessamento, tocarNoArquivo,
  type ContextoDoInstalavel, type EscolhaDoAssistente,
} from '../labs/instalavelDoApp';
import type { Vereda } from '../curriculum/veredas';

/*
 * O módulo 8 da CC-MB005: gerar o instalável e pô-lo no celular da Ana.
 *
 * ── Duas metades, e nenhuma é a IDE rodando no aparelho ──────────────────
 * À esquerda, o computador da pessoa, na plataforma dela: o terminal do
 * Flutter, o assistente de assinatura do Android Studio, ou o Archive do
 * Xcode com o App Store Connect. À direita, o celular da Ana, que nunca viu o
 * projeto: o arquivo chega pelo chat do clube, ou o convite pelo e-mail.
 * Cada tela do celular é a que o sistema mostra — a licença de instalar apps
 * desconhecidos, o TestFlight —, porque é nelas que quem recebe trava.
 *
 * ── O app que abre é o app de verdade ────────────────────────────────────
 * Aberto no celular da Ana, o aplicativo é o mesmo simulador das lições, na
 * etapa do arquivo instalado: o APK da semana passada abre com as quatro
 * telas e sem o aviso, que é como se descobre que ele era o velho. O relógio
 * do aparelho anda com o da página, para a BrasilAPI responder.
 */

type Props = {
  vereda: Vereda;
  titulo: string;
  plataforma: PlataformaMobile;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  extra?: ReactNode;
};

const PROJETO: Record<PlataformaMobile, (e: EtapaDoApp) => Record<string, string>> = {
  flutter: projetoFlutterDaEtapa, android: projetoAndroidDaEtapa, ios: projetoIosDaEtapa,
};
const ABRIR: Record<PlataformaMobile, (p: Record<string, string>) => AppDoProjeto | null> = {
  flutter: abrirNoFlutter, android: abrirNoAndroid, ios: abrirNoIphone,
};

const nomeDoArquivo = (caminho: string) => caminho.split('/').pop() ?? caminho;
const dataCurta = (d: string) => d.split('-').reverse().slice(0, 2).join('/');

export default function LaboratorioDoInstalavel({ vereda, titulo, plataforma, aoVencer, aoSair, extra }: Props) {
  const [ctx, setCtx] = useState<ContextoDoInstalavel>(() => contextoDoInstalavel(plataforma));
  const [salvando, setSalvando] = useState(false);
  const [vida, setVida] = useState(0);

  const tarefas = useMemo(() => METAS_DO_INSTALAVEL.map(m => ({
    id: m.id, titulo: m.titulo, passos: m.passos[plataforma], feita: m.feita(ctx), detalhe: m.feita(ctx) ? undefined : m.detalhe?.(ctx),
  })), [ctx, plataforma]);
  const tudoFeito = tarefas.every(t => t.feita);

  const acoes = (
    <div className="flex flex-col gap-2">
      {extra}
      <button onClick={async () => { setSalvando(true); await aoVencer(); aoSair(); }} disabled={!tudoFeito || salvando}
        className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {tudoFeito ? 'Concluir a lição' : `Faltam ${tarefas.filter(t => !t.feita).length}`}
      </button>
      <button onClick={() => { setCtx(contextoDoInstalavel(plataforma)); setVida(v => v + 1); }}
        className="btn-ghost text-sm w-full inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={titulo}
      programa="instalavel" tarefas={tarefas} acoes={acoes} rodape={0}>
      <style>{CSS_DO_FLUTTER}{CSS_DO_IOS}{CSS_DO_INSTALAVEL}</style>
      <div className="mb8-mesa" key={vida}>
        <section className="mb8-computador" aria-label="Seu computador">
          <h2 className="mb8-rotulo">Seu computador</h2>
          {plataforma === 'flutter' && <TerminalDoFlutter ctx={ctx} mudar={setCtx} />}
          {plataforma === 'android' && <AssistenteDoAndroid ctx={ctx} mudar={setCtx} />}
          {plataforma === 'ios' && <OrganizerDoXcode ctx={ctx} mudar={setCtx} />}
          {ctx.pasta.length > 0 && <MandarAAna ctx={ctx} mudar={setCtx} />}
        </section>
        <section className="mb8-ana" aria-label="O celular da Ana">
          <h2 className="mb8-rotulo">O celular da Ana</h2>
          <Celular aparelho={plataforma === 'ios' ? 'iphone' : 'android'} orientacao="retrato" rotulo="Celular da Ana" alturaMaxima={620}>
            <CelularDaAna ctx={ctx} mudar={setCtx} plataforma={plataforma} />
          </Celular>
        </section>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

type Mexer = { ctx: ContextoDoInstalavel; mudar: (c: ContextoDoInstalavel) => void };

/* ── Flutter: o terminal ────────────────────────────────────────────────── */

function TerminalDoFlutter({ ctx, mudar }: Mexer) {
  const [linhas, setLinhas] = useState<string[]>([]);
  const [entrada, setEntrada] = useState('');
  const rodar = () => {
    const r = comandoDoFlutter(ctx, entrada);
    setLinhas(l => [...l, `~/saidas$ ${entrada}`, ...r.saida]);
    setEntrada('');
    mudar(r.ctx);
  };
  return (
    <div className="mb8-terminal">
      <pre aria-live="polite">{linhas.length ? linhas.join('\n') : 'Terminal na pasta do projeto das Saídas.'}</pre>
      <form onSubmit={e => { e.preventDefault(); rodar(); }}>
        <span aria-hidden>~/saidas$</span>
        <input aria-label="Linha de comando" value={entrada} onChange={e => setEntrada(e.target.value)} autoComplete="off" spellCheck={false} />
      </form>
    </div>
  );
}

/* ── Android: Build › Generate Signed App Bundle or APK ─────────────────── */

function AssistenteDoAndroid({ ctx, mudar }: Mexer) {
  const [menu, setMenu] = useState(false);
  const [passo, setPasso] = useState<0 | 1 | 2 | 3>(0);
  /* O Android Studio propõe o App Bundle primeiro, porque é o que a loja pede. */
  const [escolha, setEscolha] = useState<EscolhaDoAssistente>({ formato: 'aab', chave: { caminho: '', senha: '', apelido: '' }, variante: 'release' });
  const [pronto, setPronto] = useState<string | null>(null);
  const problema = problemaDaChave(escolha);
  const chave = (k: keyof EscolhaDoAssistente['chave'], v: string) => setEscolha(e => ({ ...e, chave: { ...e.chave, [k]: v } }));
  return (
    <div className="mb8-janela">
      <div className="mb8-menus">
        <span>File</span><span>Edit</span><span>View</span>
        <button type="button" aria-expanded={menu} onClick={() => setMenu(m => !m)}>Build</button>
        <span>Run</span><span>Tools</span>
      </div>
      {menu && (
        <div className="mb8-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => { setMenu(false); setPasso(1); setPronto(null); }}>Generate Signed App Bundle or APK…</button>
        </div>
      )}
      {passo === 1 && (
        <div className="mb8-dialogo" role="dialog" aria-label="Generate Signed App Bundle or APK">
          <p className="mb8-titulo-dialogo">Generate Signed App Bundle or APK</p>
          {(['aab', 'apk'] as const).map(f => (
            <label key={f} className="mb8-opcao">
              <input type="radio" name="formato" checked={escolha.formato === f} onChange={() => setEscolha(e => ({ ...e, formato: f }))} />
              <span><b>{f === 'aab' ? 'Android App Bundle' : 'APK'}</b><br />
                <small>{f === 'aab' ? 'Generate a signed app bundle for upload to app stores.' : 'Build a signed APK that you can deploy to a device.'}</small></span>
            </label>
          ))}
          <div className="mb8-botoes"><button type="button" onClick={() => setPasso(0)}>Cancel</button><button type="button" className="mb8-principal" onClick={() => setPasso(2)}>Next</button></div>
        </div>
      )}
      {passo === 2 && (
        <div className="mb8-dialogo" role="dialog" aria-label="Key store">
          <p className="mb8-titulo-dialogo">Key store</p>
          <label className="mb8-campo">Key store path<input value={escolha.chave.caminho} onChange={e => chave('caminho', e.target.value)} placeholder="/home/desbravador/chaves/saidas.jks" /></label>
          <label className="mb8-campo">Password<input type="password" value={escolha.chave.senha} onChange={e => chave('senha', e.target.value)} /></label>
          <label className="mb8-campo">Key alias<input value={escolha.chave.apelido} onChange={e => chave('apelido', e.target.value)} /></label>
          {problema && <p className="mb8-recado">{problema}</p>}
          <div className="mb8-botoes"><button type="button" onClick={() => setPasso(1)}>Previous</button><button type="button" className="mb8-principal" disabled={!!problema} onClick={() => setPasso(3)}>Next</button></div>
        </div>
      )}
      {passo === 3 && (
        <div className="mb8-dialogo" role="dialog" aria-label="Build variant">
          <p className="mb8-titulo-dialogo">Build Variants</p>
          {(['release', 'debug'] as const).map(v => (
            <label key={v} className="mb8-opcao"><input type="radio" name="variante" checked={escolha.variante === v} onChange={() => setEscolha(e => ({ ...e, variante: v }))} /> {v}</label>
          ))}
          <div className="mb8-botoes">
            <button type="button" onClick={() => setPasso(2)}>Previous</button>
            <button type="button" className="mb8-principal" onClick={() => {
              const novo = gerarAssinado(ctx, escolha);
              mudar(novo);
              setPronto(novo.pasta[novo.pasta.length - 1].caminho);
              setPasso(0);
            }}>Create</button>
          </div>
        </div>
      )}
      {pronto && <p className="mb8-aviso">Generate Signed {pronto.endsWith('.aab') ? 'Bundle' : 'APK'}: gerado em {pronto}</p>}
      {passo === 0 && !pronto && <p className="mb8-dica">Projeto Saidas aberto. O instalável sai pelo menu Build.</p>}
    </div>
  );
}

/* ── iPhone: Archive, Organizer e App Store Connect ─────────────────────── */

function OrganizerDoXcode({ ctx, mudar }: Mexer) {
  const [metodo, setMetodo] = useState<'testflight' | 'depuracao'>('testflight');
  const [email, setEmail] = useState('');
  return (
    <div className="mb8-janela">
      <div className="mb8-menus"><span>Xcode</span><span>File</span><span>Edit</span>
        <button type="button" onClick={() => mudar(arquivar(ctx))}>Product › Archive</button>
      </div>
      <div className="mb8-organizer">
        <p className="mb8-titulo-dialogo">Organizer — Archives</p>
        {ctx.arquivados.length === 0 ? <p className="mb8-dica">Nenhum arquivo ainda. Product › Archive gera um.</p> : (
          <>
            <ul className="mb8-lista">{ctx.arquivados.map((_, i) => <li key={i}>Saídas — {dataCurta(HOJE_DO_INSTALAVEL)}, arquivo {i + 1}</li>)}</ul>
            <fieldset className="mb8-metodos"><legend>Distribute App</legend>
              <label className="mb8-opcao"><input type="radio" name="metodo" checked={metodo === 'testflight'} onChange={() => setMetodo('testflight')} /> TestFlight & App Store</label>
              <label className="mb8-opcao"><input type="radio" name="metodo" checked={metodo === 'depuracao'} onChange={() => setMetodo('depuracao')} /> Debugging (só aparelhos registrados)</label>
            </fieldset>
            <button type="button" className="mb8-principal" onClick={() => mudar(distribuir(ctx, metodo))}>Distribute</button>
          </>
        )}
      </div>
      <div className="mb8-organizer">
        <p className="mb8-titulo-dialogo">App Store Connect — TestFlight</p>
        <ul className="mb8-lista">
          {ctx.testflight.map(b => <li key={b.numero}>Build {b.numero} — {b.processado ? 'Pronto para testar' : 'Processando…'}</li>)}
        </ul>
        <button type="button" onClick={() => mudar(terminarProcessamento(ctx))}>Atualizar</button>
        <form className="mb8-convite" onSubmit={e => { e.preventDefault(); mudar(convidar(ctx, email)); setEmail(''); }}>
          <label className="mb8-campo">E-mail do testador<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <button type="submit">Convidar</button>
        </form>
        {ctx.convidados.length > 0 && <p className="mb8-dica">Convidados: {ctx.convidados.join(', ')}</p>}
        <p className="mb8-cartao">Ana Ribeiro, conselheira — {EMAIL_DA_ANA}</p>
      </div>
    </div>
  );
}

/* ── O chat do clube ────────────────────────────────────────────────────── */

function MandarAAna({ ctx, mudar }: Mexer) {
  const [escolhido, setEscolhido] = useState(ctx.pasta[0]?.caminho ?? '');
  return (
    <div className="mb8-mandar">
      <p className="mb8-titulo-dialogo"><MessageCircle className="w-4 h-4" aria-hidden /> Mandar à Ana pelo chat do clube</p>
      <ul className="mb8-lista" role="radiogroup" aria-label="Arquivo para mandar">
        {ctx.pasta.map(a => (
          <li key={a.caminho}>
            <label className="mb8-opcao">
              <input type="radio" name="arquivo" checked={escolhido === a.caminho} onChange={() => setEscolhido(a.caminho)} />
              <FileBox className="w-4 h-4" aria-hidden /> <span><b>{nomeDoArquivo(a.caminho)}</b> <small>{a.caminho} · {dataCurta(a.data)} · {a.tamanho} MB</small></span>
            </label>
          </li>
        ))}
      </ul>
      <button type="button" className="mb8-principal" disabled={!escolhido} onClick={() => mudar(enviar(ctx, escolhido))}>Mandar</button>
      {ctx.enviado && <p className="mb8-dica">Mandado: {nomeDoArquivo(ctx.enviado.caminho)} de {dataCurta(ctx.enviado.data)}.</p>}
    </div>
  );
}

/* ── O celular da Ana ───────────────────────────────────────────────────── */

function CelularDaAna({ ctx, mudar, plataforma }: Mexer & { plataforma: PlataformaMobile }) {
  const a = ctx.ana;
  const ir = (t: Parameters<typeof irPara>[1]) => mudar(irPara(ctx, t));
  const ios = plataforma === 'ios';
  const barra = (titulo: string, voltar: Parameters<typeof irPara>[1] = 'inicio') => (
    <div className="mb8-topo"><button type="button" aria-label="Voltar" onClick={() => ir(voltar)}><ArrowLeft className="w-4 h-4" /></button>{titulo}</div>
  );
  switch (a.tela) {
    case 'inicio': return (
      <div className={`mb8-inicio${ios ? ' mb8-ios' : ''}`}>
        <button type="button" onClick={() => ir('chat')}><MessageCircle aria-hidden />Chat do clube{a.recebido ? ' •' : ''}</button>
        {ios && <button type="button" onClick={() => ir('app-store')}><Store aria-hidden />App Store</button>}
        {ios && <button type="button" onClick={() => ir('email')}><Mail aria-hidden />E-mail{ctx.convidados.includes(EMAIL_DA_ANA) && !a.conviteAceito ? ' •' : ''}</button>}
        {ios && a.testflight && <button type="button" onClick={() => ir('testflight')}><Plane aria-hidden />TestFlight</button>}
        {!ios && <button type="button" onClick={() => ir('configuracoes')}><Settings aria-hidden />Configurações</button>}
        {a.instalado && <button type="button" onClick={() => mudar(abrirApp(ctx))}><Smartphone aria-hidden />Saídas</button>}
      </div>
    );
    case 'chat': return (
      <div className="mb8-sistema">
        {barra('Chat do clube')}
        <p className="mb8-balao">Ana, segue o app das Saídas para você testar.</p>
        {a.recebido
          ? <button type="button" className="mb8-anexo" onClick={() => mudar(tocarNoArquivo(ctx))}><Download className="w-4 h-4" aria-hidden /> {nomeDoArquivo(a.recebido.caminho)} · {a.recebido.tamanho} MB</button>
          : <p className="mb8-dica">Nenhum arquivo ainda.</p>}
      </div>
    );
    case 'sem-app-para-abrir': return (
      <div className="mb8-sistema">
        <div className="mb8-caixa" role="alertdialog">
          <p>Não foi possível abrir o arquivo.</p>
          <p className="mb8-dica">Nenhum app deste {ios ? 'iPhone' : 'celular'} abre {a.recebido ? nomeDoArquivo(a.recebido.caminho) : 'este arquivo'}.</p>
          <div className="mb8-botoes"><button type="button" onClick={() => ir('chat')}>OK</button></div>
        </div>
      </div>
    );
    case 'bloqueado': return (
      <div className="mb8-sistema">
        <div className="mb8-caixa" role="alertdialog">
          <p>Por segurança, seu telefone não tem permissão para instalar apps desconhecidos desta fonte.</p>
          <div className="mb8-botoes"><button type="button" onClick={() => ir('chat')}>Cancelar</button><button type="button" onClick={() => ir('configuracoes')}>Configurações</button></div>
        </div>
      </div>
    );
    case 'configuracoes': return (
      <div className="mb8-sistema">
        {barra('Instalar apps desconhecidos', a.recebido?.formato === 'apk' && a.permiteDesconhecidos ? 'instalar' : 'inicio')}
        <p className="mb8-dica">Chat do clube</p>
        <label className="mb8-chave"><span>Permitir desta fonte</span>
          <input type="checkbox" role="switch" checked={a.permiteDesconhecidos} onChange={e => mudar(permitirDesconhecidos(ctx, e.target.checked))} />
        </label>
      </div>
    );
    case 'instalar': return (
      <div className="mb8-sistema">
        <div className="mb8-caixa" role="alertdialog">
          <p><b>Saídas</b></p><p>Quer instalar este app?</p>
          <div className="mb8-botoes"><button type="button" onClick={() => ir('chat')}>Cancelar</button><button type="button" onClick={() => mudar(instalar(ctx))}>Instalar</button></div>
        </div>
      </div>
    );
    case 'instalado': return (
      <div className="mb8-sistema">
        <div className="mb8-caixa" role="alertdialog">
          <p><b>Saídas</b></p><p>App instalado.</p>
          <div className="mb8-botoes"><button type="button" onClick={() => ir('inicio')}>Concluído</button><button type="button" onClick={() => mudar(abrirApp(ctx))}>Abrir</button></div>
        </div>
      </div>
    );
    case 'app-store': return (
      <div className="mb8-sistema">
        {barra('App Store')}
        <div className="mb8-item"><Plane aria-hidden /><span><b>TestFlight</b><br /><small>Apple</small></span>
          <button type="button" onClick={() => mudar(instalarTestFlight(ctx))} disabled={a.testflight}>{a.testflight ? 'Instalado' : 'Obter'}</button></div>
      </div>
    );
    case 'email': return (
      <div className="mb8-sistema">
        {barra('E-mail')}
        {ctx.convidados.includes(EMAIL_DA_ANA) ? (
          <div className="mb8-balao">
            <p><b>TestFlight</b>: você foi convidada para testar o app Saídas.</p>
            <button type="button" onClick={() => mudar(aceitarConvite(ctx))}>Ver no TestFlight</button>
            {!a.testflight && <p className="mb8-dica">Instale o TestFlight pela App Store para aceitar.</p>}
          </div>
        ) : <p className="mb8-dica">Nenhum e-mail novo.</p>}
      </div>
    );
    case 'testflight': {
      const b = buildDisponivel(ctx);
      return (
        <div className="mb8-sistema">
          {barra('TestFlight')}
          {a.conviteAceito && b ? (
            <div className="mb8-item"><Smartphone aria-hidden /><span><b>Saídas</b><br /><small>Build {b.numero}</small></span>
              {a.instalado && a.instalado === b.etapa
                ? <button type="button" onClick={() => mudar(abrirApp(ctx))}>Abrir</button>
                : <button type="button" onClick={() => mudar(instalar(ctx))}>{a.instalado ? 'Atualizar' : 'Instalar'}</button>}
            </div>
          ) : <p className="mb8-dica">Nenhum app para testar ainda.</p>}
        </div>
      );
    }
    case 'app': return (
      <div className="mb8-app">
        <AppDaAna key={a.instalado} plataforma={plataforma} etapa={a.instalado!} />
        <button type="button" className="mb8-home" aria-label="Tela inicial" onClick={() => ir('inicio')} />
      </div>
    );
    default: {
      const nada: never = a.tela;
      return nada;
    }
  }
}

/** O app instalado, rodando no celular da Ana: é o simulador das lições, na etapa do arquivo. */
function AppDaAna({ plataforma, etapa }: { plataforma: PlataformaMobile; etapa: EtapaDoApp }) {
  const app = useRef<AppDoProjeto | null>(null);
  if (!app.current) app.current = ABRIR[plataforma](PROJETO[plataforma](etapa));
  const [, redesenhar] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    /* O relógio do aparelho anda com o da página: é nele que a BrasilAPI responde. */
    const id = window.setInterval(() => { app.current?.esperar(100); redesenhar(); }, 100);
    return () => window.clearInterval(id);
  }, []);
  const a = app.current;
  if (!a) return <div className="fl-vazio">O app não abriu.</div>;
  const h = hospedeiroDoProjeto(a);
  const depois = () => { a.esperar(300); redesenhar(); };
  const licenca = a.pedindoLicenca() && (
    <div className="mb8-caixa mb8-licenca" role="alertdialog">
      <p>Permitir que <b>Saídas</b> envie notificações?</p>
      <div className="mb8-botoes">
        <button type="button" onClick={() => { a.responderLicenca(false); redesenhar(); }}>Não permitir</button>
        <button type="button" onClick={() => { a.responderLicenca(true); redesenhar(); }}>Permitir</button>
      </div>
    </div>
  );
  if (h.plataforma === 'ios') {
    const acoes: AcoesDoIos = {
      aoTocar: id => { h.app.tocar(id); depois(); },
      aoAlternar: id => { h.app.alternar(id); depois(); },
      aoDigitar: (id, t) => { h.app.digitar(id, t); depois(); },
      aoPasso: (id, d) => { h.app.passo(id, d); depois(); },
      aoVoltar: () => { h.app.voltar(); depois(); },
    };
    return <><TelaDoIos arvore={h.app.arvore()} acoes={acoes} />{licenca}</>;
  }
  const acoes: AcoesDaTela = {
    aoTocar: id => { h.app.tocar(id); depois(); },
    aoTocarItem: () => undefined,
    aoDigitar: (id, t) => { h.app.digitar(id, t); depois(); },
    aoEnviar: () => undefined,
    aoVoltar: () => { h.app.voltar(); depois(); },
  };
  return <><TelaDoAplicativo arvore={h.app.arvore()} acoes={acoes} release />{licenca}</>;
}

export const CSS_DO_INSTALAVEL = `
.mb8-mesa { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 380px); gap: 16px; padding: 16px; height: 100%; overflow: auto; background: #E6E6E6; color: #1F1F1F; }
@media (max-width: 860px) { .mb8-mesa { grid-template-columns: minmax(0, 1fr); padding-bottom: 96px; } }
.mb8-rotulo { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: #4A4A4A; margin: 0 0 8px; }
.mb8-computador { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.mb8-ana { min-width: 0; }
.mb8-janela, .mb8-mandar { background: #FFFFFF; border: 1px solid #C8C8C8; border-radius: 8px; padding: 10px; position: relative; color: #1F1F1F; }
.mb8-menus { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; border-bottom: 1px solid #DDD; padding-bottom: 6px; margin-bottom: 8px; }
.mb8-menus button { font: inherit; background: #EEF2F8; border: 1px solid #B8C4D6; border-radius: 4px; padding: 1px 8px; color: #1F1F1F; }
.mb8-menu { position: absolute; top: 36px; left: 80px; z-index: 5; background: #FFFFFF; border: 1px solid #B8B8B8; border-radius: 6px; box-shadow: 0 6px 18px rgba(0,0,0,.18); padding: 4px; }
.mb8-menu button { display: block; font: inherit; font-size: 13px; background: none; border: 0; padding: 6px 10px; color: #1F1F1F; text-align: left; }
.mb8-menu button:hover, .mb8-menu button:focus-visible { background: #E2EAF6; }
.mb8-dialogo, .mb8-organizer { border: 1px solid #D0D0D0; border-radius: 6px; padding: 10px; margin-top: 8px; display: flex; flex-direction: column; gap: 8px; }
.mb8-titulo-dialogo { font-weight: 700; font-size: 14px; margin: 0; display: inline-flex; gap: 6px; align-items: center; }
.mb8-opcao { display: flex; gap: 8px; align-items: flex-start; font-size: 13px; }
.mb8-opcao small, .mb8-dica { color: #555555; font-size: 12px; margin: 0; }
.mb8-campo { display: flex; flex-direction: column; gap: 2px; font-size: 12px; color: #333333; }
.mb8-campo input { font: inherit; font-size: 13px; padding: 4px 6px; border: 1px solid #B8B8B8; border-radius: 4px; background: #FFFFFF; color: #1F1F1F; }
.mb8-botoes { display: flex; justify-content: flex-end; gap: 8px; }
.mb8-janela button, .mb8-mandar button, .mb8-sistema button, .mb8-caixa button { font: inherit; font-size: 13px; border: 1px solid #B8B8B8; background: #F4F4F4; color: #1F1F1F; border-radius: 4px; padding: 4px 10px; }
.mb8-janela button:disabled, .mb8-mandar button:disabled, .mb8-sistema button:disabled { opacity: .55; }
button.mb8-principal { background: #3574F0; border-color: #2A5FC7; color: #FFFFFF; }
.mb8-recado { color: #A4262C; font-size: 12px; margin: 0; }
.mb8-aviso { background: #E8F4EA; border: 1px solid #9CCBA5; color: #1E4D2B; font-size: 12px; border-radius: 4px; padding: 6px 8px; margin: 8px 0 0; }
.mb8-lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.mb8-metodos { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 4px; }
.mb8-metodos legend { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
.mb8-convite { display: flex; gap: 8px; align-items: flex-end; flex-wrap: wrap; }
.mb8-cartao { font-size: 12px; background: #FFF8DB; border: 1px dashed #C9A93A; border-radius: 4px; padding: 6px 8px; margin: 0; color: #4A3B00; }
.mb8-mandar { display: flex; flex-direction: column; gap: 8px; }
.mb8-terminal { background: #10141C; color: #D7DCE6; border-radius: 8px; padding: 10px; font-family: ui-monospace, monospace; font-size: 12px; }
.mb8-terminal pre { margin: 0 0 6px; min-height: 120px; max-height: 260px; overflow: auto; white-space: pre-wrap; }
.mb8-terminal form { display: flex; gap: 6px; align-items: center; color: #7FB685; }
.mb8-terminal input { flex: 1; min-width: 0; background: #10141C; color: #D7DCE6; border: 1px solid #2A2F3A; border-radius: 4px; padding: 4px 6px; font: inherit; }
.mb8-inicio { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; padding: 28px 14px; height: 100%; background: linear-gradient(160deg, #1B4D3E, #2E6F5A); align-content: start; }
.mb8-inicio.mb8-ios { background: linear-gradient(160deg, #23395B, #406E8E); }
.mb8-inicio button { display: flex; flex-direction: column; align-items: center; gap: 6px; background: none; border: 0; color: #FFFFFF; font-size: 11px; }
.mb8-inicio button svg { width: 44px; height: 44px; padding: 10px; border-radius: 12px; background: rgba(255,255,255,.92); color: #1B4D3E; }
.mb8-sistema { height: 100%; background: #F6F6F6; color: #1F1F1F; display: flex; flex-direction: column; gap: 10px; padding: 0 0 12px; position: relative; }
.mb8-topo { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; padding: 12px; background: #FFFFFF; border-bottom: 1px solid #E0E0E0; }
.mb8-topo button { border: 0 !important; background: none !important; padding: 2px !important; }
.mb8-balao { margin: 0 12px; background: #FFFFFF; border-radius: 12px; padding: 10px; font-size: 13px; display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
.mb8-sistema .mb8-dica { padding: 0 12px; }
.mb8-anexo { margin: 0 12px; display: inline-flex; gap: 6px; align-items: center; align-self: flex-start; background: #DCF3E4 !important; border-color: #9CCBA5 !important; }
.mb8-caixa { margin: auto 16px; background: #FFFFFF; border-radius: 14px; padding: 16px; box-shadow: 0 8px 28px rgba(0,0,0,.22); font-size: 13px; display: flex; flex-direction: column; gap: 8px; color: #1F1F1F; }
.mb8-caixa p { margin: 0; }
.mb8-chave { display: flex; justify-content: space-between; align-items: center; margin: 0 12px; background: #FFFFFF; border-radius: 10px; padding: 12px; font-size: 13px; }
.mb8-item { display: flex; align-items: center; gap: 10px; margin: 0 12px; background: #FFFFFF; border-radius: 10px; padding: 10px; font-size: 13px; }
.mb8-item span { flex: 1; }
.mb8-app { position: relative; height: 100%; }
.mb8-home { position: absolute; bottom: 6px; left: 50%; transform: translateX(-50%); width: 110px; height: 5px; border-radius: 3px; border: 0; background: rgba(0,0,0,.45); z-index: 4; }
.mb8-licenca { position: absolute; inset: auto 0 40% 0; z-index: 5; }
`;
