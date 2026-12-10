import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, History, RotateCcw, FileText, Image as ImageIcon, Archive, AppWindow, Search, TriangleAlert } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import {
  AbasDoNavegador, BarraDoNavegador, BarraDeFavoritos, CSS_DA_JANELA_DO_NAVEGADOR, type Conexao,
} from './navegador';
import {
  ARQUIVOS, BAIXAKI, BIBLIA, BUSCADOR, CLUBE, DOWNLOADS, ENCICLOPEDIA, ESTUDO, FORUM, HISTORICO, LINKS_DA_ENQUETE, LOJA,
  METAS_DA_NAVEGACAO, NAVEGACAO_VAZIA, NOVA_GUIA, PASTA_DE_DOWNLOADS, VERSICULOS, VERSOES,
  buscar, confiaria, enderecoDaBusca, enderecoDoVersiculo, evidencia, nomeSemExtensao, oQueADigitacaoAbre,
  paginaDo, tituloDa,
  type Arquivo, type Navegacao, type Origem, type Pagina, type VersaoId,
} from './navegacaoDaAp034';
import { assessAddress, assessDownload, parseAddress } from '../lib/webSkills';
import {
  logActivity, upsertRequirementProgress, ensureEnrollment, updateEnrollmentActivity, getSpecialtyId, getRequirementId,
  registrarConclusaoDeLicao,
} from '../lib/progress';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { descartarRascunho, lerRascunho } from '../lib/rascunho';
import type { PropsDeLaboratorio as Props } from './tipos';
import { CAMADA_DO_MENU, CAMADA_DO_VEU_DO_MENU } from './camadas';

/*
 * AP034 requisito 6 — o laboratório de navegação, num navegador.
 *
 * O modelo, a pequena internet atrás dele e as metas moram em
 * `navegacaoDaAp034.ts`; a janela — abas, barra, favoritos — em
 * `navegador.tsx`. Aqui fica o que liga as duas: o que cada aba guarda, o que
 * abrir um link registra, a janela de salvar e o painel de Downloads.
 *
 * As abas são da tela e não do rascunho: recarregar volta com os favoritos, o
 * histórico, os votos e os downloads, que são o trabalho; as abas abertas não
 * são trabalho de ninguém, e o navegador de verdade também não as promete.
 */

interface Aba { id: string; pilha: string[]; pos: number }

type Dialogo =
  | { tipo: 'salvar'; arquivo: Arquivo }
  | { tipo: 'sistema'; titulo: string; texto: string };

let proximaAba = 1;
const novaAba = (url = NOVA_GUIA): Aba => ({ id: `aba-${proximaAba++}`, pilha: [url], pos: 0 });

const conexaoDe = (url: string, p: Pagina): Conexao => {
  if (url === NOVA_GUIA || url.startsWith('navegador://') || url.startsWith('file://')) return 'interna';
  if (p.tipo === 'certificado') return 'erro';
  return parseAddress(url).secure ? 'segura' : 'nao-segura';
};

export default function NavegadorLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [n, setN] = useState<Navegacao>(NAVEGACAO_VAZIA);
  const [recuperado, setRecuperado] = useState(false);
  const [abas, setAbas] = useState<Aba[]>(() => [novaAba()]);
  const [ativa, setAtiva] = useState(() => abas[0].id);
  const [certificadoAceito, setCertificadoAceito] = useState(false);
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [painel, setPainel] = useState(false);
  const [aviso, setAviso] = useState('');
  const [pronto, setPronto] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState('');
  const campoRef = useRef<HTMLInputElement>(null);

  /* Volta com o que ficou no navegador, e diz que voltou. */
  useEffect(() => {
    const local = lerRascunho<Navegacao>(userId, lessonCode)?.conteudo;
    if (local && (local.visitas?.length || local.favoritos?.length || Object.keys(local.downloads ?? {}).length)) {
      setN({ ...NAVEGACAO_VAZIA, ...local });
      setRecuperado(true);
    }
  }, [userId, lessonCode]);
  useRascunhoLocal(userId, lessonCode, n, !pronto);

  const aba = abas.find(a => a.id === ativa) ?? abas[0];
  const url = aba.pilha[aba.pos];
  const pagina = useMemo(() => paginaDo(url, certificadoAceito), [url, certificadoAceito]);

  const tarefas = METAS_DA_NAVEGACAO.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos,
    feita: m.feita(n), andamento: m.andamento?.(n), dicas: m.dicas?.(n),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  /* ── Navegação ─────────────────────────────────────────────────────── */

  const ir = (destino: string, origem: Origem) => {
    setAbas(as => as.map(a => (a.id !== aba.id ? a : { ...a, pilha: [...a.pilha.slice(0, a.pos + 1), destino], pos: a.pos + 1 })));
    setPainel(false);
    const p = paginaDo(destino);
    setN(x => ({
      ...x,
      visitas: destino === NOVA_GUIA || destino.startsWith('navegador://') ? x.visitas : [...x.visitas, { url: destino, origem }],
      buscas: p.tipo === 'resultados' ? [...x.buscas, p.consulta] : x.buscas,
    }));
  };

  const andar = (passo: -1 | 1) =>
    setAbas(as => as.map(a => (a.id !== aba.id ? a : { ...a, pos: Math.min(Math.max(a.pos + passo, 0), a.pilha.length - 1) })));

  const digitar = (texto: string) => {
    const r = oQueADigitacaoAbre(texto);
    ir(r.url, r.pesquisa ? 'pesquisa' : 'digitado');
  };
  const pesquisar = (consulta: string) => { if (consulta.trim()) ir(enderecoDaBusca(consulta), 'pesquisa'); };

  const abrirAba = (destino = NOVA_GUIA) => {
    const nova = novaAba(destino);
    setAbas(as => [...as, nova]);
    setAtiva(nova.id);
    setPainel(false);
    if (destino === NOVA_GUIA) setTimeout(() => campoRef.current?.focus(), 0);
  };
  const fecharAba = (id: string) => {
    if (abas.length === 1) { setAbas([novaAba()]); setAtiva(prev => prev); return; }
    const i = abas.findIndex(a => a.id === id);
    const resto = abas.filter(a => a.id !== id);
    setAbas(resto);
    if (id === ativa) setAtiva(resto[Math.max(0, i - 1)].id);
  };
  /* Fechar a única aba abre uma nova guia no lugar, em vez de fechar o
     navegador — o laboratório não tem para onde ir sem janela. */
  useEffect(() => { if (!abas.some(a => a.id === ativa)) setAtiva(abas[0].id); }, [abas, ativa]);

  const favoritado = n.favoritos.some(f => f.url === url);
  const podeFavoritar = url !== NOVA_GUIA && !url.startsWith('navegador://');
  const alternarFavorito = () => {
    if (!podeFavoritar) return;
    setN(x => (x.favoritos.some(f => f.url === url)
      ? { ...x, favoritos: x.favoritos.filter(f => f.url !== url) }
      : { ...x, favoritos: [...x.favoritos, { url, titulo: tituloDa(pagina) }] }));
    setAviso(favoritado ? 'Tirado dos favoritos.' : 'Adicionado aos favoritos.');
  };

  /* ── Downloads ─────────────────────────────────────────────────────── */

  const pedirDownload = (arquivo: Arquivo) => setDialogo({ tipo: 'salvar', arquivo });
  const decidir = (arquivo: Arquivo, salvar: boolean) => {
    setN(x => ({ ...x, downloads: { ...x.downloads, [arquivo.nome]: salvar ? 'salvou' : 'recusou' } }));
    setDialogo(null);
    if (salvar) { setPainel(true); setAviso(`${arquivo.nome} foi baixado.`); } else setAviso('Download cancelado.');
  };
  const excluirDownload = (nome: string) => {
    setN(x => ({ ...x, downloads: { ...x.downloads, [nome]: 'recusou' }, abertos: x.abertos.filter(a => a !== nome) }));
    setAviso(`${nome} foi excluído do computador.`);
  };
  const abrirDownload = (nome: string) => {
    const nivel = assessDownload(nome).level;
    if (nivel === 'perigoso') {
      setDialogo({ tipo: 'sistema', titulo: 'O sistema protegeu o computador', texto: `O sistema impediu que um aplicativo não reconhecido fosse iniciado. Executar este aplicativo pode pôr o computador em risco. Aplicativo: ${nome}. Editor: Desconhecido.` });
      return;
    }
    if (nivel === 'atencao') {
      setDialogo({ tipo: 'sistema', titulo: nome, texto: 'Pasta compactada com 12 hinos em PDF. Antes de abrir qualquer um, confira se todos terminam mesmo em .pdf.' });
      return;
    }
    setN(x => (x.abertos.includes(nome) ? x : { ...x, abertos: [...x.abertos, nome] }));
    ir(PASTA_DE_DOWNLOADS + encodeURIComponent(nome), 'link');
  };
  const baixados = ARQUIVOS.filter(a => n.downloads[a.nome] === 'salvou');

  /* ── Teclado: os atalhos do navegador ──────────────────────────────── */
  const atalhos = useRef<(e: KeyboardEvent) => void>(() => {});
  atalhos.current = (e: KeyboardEvent) => {
    const tecla = e.key.toLowerCase();
    if (e.ctrlKey && !e.altKey) {
      const acao: Record<string, () => void> = {
        t: () => abrirAba(),
        w: () => fecharAba(aba.id),
        l: () => campoRef.current?.focus(),
        d: alternarFavorito,
        h: () => ir(HISTORICO, 'link'),
        j: () => setPainel(p => !p),
      };
      if (acao[tecla]) { e.preventDefault(); acao[tecla](); }
      return;
    }
    const alvo = e.target as HTMLElement | null;
    if (alvo?.closest('input, textarea, select')) return;
    if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); andar(-1); }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); andar(1); }
    if (e.key === 'F5') { e.preventDefault(); setAviso('Página recarregada.'); }
  };
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => atalhos.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, []);

  /* ── Entrega ───────────────────────────────────────────────────────── */

  const recomecar = () => {
    setN(NAVEGACAO_VAZIA);
    const nova = novaAba();
    setAbas([nova]); setAtiva(nova.id);
    setCertificadoAceito(false); setDialogo(null); setPainel(false); setRecuperado(false); setAviso('');
    descartarRascunho(userId, lessonCode);
  };

  const concluir = async () => {
    setErro(''); setGravando(true);
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true, attempts: 1,
        correct_count: METAS_DA_NAVEGACAO.length, total_questions: METAS_DA_NAVEGACAO.length,
      }, specialtyCode);
      gravados++;
    }
    setGravando(false);
    if (gravados < requirementCodes.length) {
      setErro('Seu trabalho está feito, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
      return;
    }
    /* A evidência viaja no evento, no formato que o relatório já lê: os
       requisitos 6.1 e 6.2 são demonstrações, e o relatório precisa dizer o
       que foi visitado e o que foi achado. */
    await logActivity(userId, 'web_lab_completed', {
      specialtyCode, lessonCode, checksPassed: tarefas.length, total: tarefas.length,
      ...evidencia(n),
      buscas: n.buscas.length,
      downloads: Object.entries(n.downloads).filter(([, d]) => d === 'salvou').map(([nome]) => nome),
    });
    descartarRascunho(userId, lessonCode);
    setPronto(true);
  };

  if (pronto) {
    const ev = evidencia(n);
    return (
      <div className="card p-6">
        <div className="text-center">
          <CheckCircle2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
          <h2 className="text-xl font-bold mb-2">{lessonTitle}: concluído!</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            Você leu endereços na barra, pesquisou com precisão, guardou três textos nos favoritos
            e decidiu cada download pela janela de salvar. Isto vai para o relatório:
          </p>
        </div>
        <h3 className="font-bold mt-5 mb-2">Primeiras páginas visitadas</h3>
        <ul className="space-y-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {ev.visits.map(v => <li key={v.url}><strong style={{ color: 'var(--color-text)' }}>{v.url}</strong> — {v.note}</li>)}
        </ul>
        <h3 className="font-bold mt-4 mb-2">Textos nos favoritos</h3>
        <ul className="space-y-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {ev.passages.map(p => <li key={`${p.reference}-${p.version}`}><strong style={{ color: 'var(--color-text)' }}>{p.reference} ({p.version})</strong>: {p.text}</li>)}
        </ul>
        <div className="text-center">
          <Link to={`/especialidade/${specialtyCode}`} className="btn-primary mt-5 inline-flex">Voltar para a Trilha</Link>
        </div>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {tudoFeito && (
        <>
          {erro && <p style={{ fontSize: 11.5, color: 'var(--color-error)' }}>{erro}</p>}
          <button onClick={concluir} disabled={gravando} className="btn-primary text-sm w-full justify-center">
            {gravando ? 'Guardando…' : 'Concluir o laboratório'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar
      </button>
    </div>
  );

  const site = (() => { const a = parseAddress(url); return a.valid ? a.hostname : url; })();

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="navegador"
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
    >
      <style>{CSS_DA_JANELA_DO_NAVEGADOR}{CSS_DAS_PAGINAS}</style>
      <div className="nav-janela">
        <AbasDoNavegador
          abas={abas.map(a => ({ id: a.id, titulo: tituloDa(paginaDo(a.pilha[a.pos], certificadoAceito)) }))}
          ativa={aba.id} aoEscolher={id => { setAtiva(id); setPainel(false); }} aoFechar={fecharAba} aoNovaAba={() => abrirAba()} />
        <BarraDoNavegador
          endereco={url} conexao={conexaoDe(url, pagina)} site={site} campoRef={campoRef}
          podeVoltar={aba.pos > 0} podeAvancar={aba.pos < aba.pilha.length - 1}
          aoVoltar={() => andar(-1)} aoAvancar={() => andar(1)} aoRecarregar={() => setAviso('Página recarregada.')}
          aoInicio={() => ir(`https://${BUSCADOR}/`, 'inicio')}
          aoDigitar={digitar}
          favorito={favoritado} aoFavoritar={podeFavoritar ? alternarFavorito : undefined}
          extras={(
            <>
              <button type="button" className="nav-icone" aria-label="Histórico" title="Histórico (Ctrl+H)" onClick={() => ir(HISTORICO, 'link')}>
                <History className="w-4 h-4" />
              </button>
              <button type="button" className="nav-icone" aria-label="Downloads" title="Downloads (Ctrl+J)" aria-pressed={painel}
                onClick={() => setPainel(p => !p)}>
                <Download className="w-4 h-4" />
              </button>
            </>
          )}
        />
        <BarraDeFavoritos favoritos={n.favoritos} aoAbrir={f => ir(f, 'favorito')} />
        <div className="rd-area">
          <main className="rd-pagina" aria-label="Página">
            {recuperado && <p className="rd-recuperado">O seu navegador voltou com os favoritos, o histórico e os downloads de antes.</p>}
            <PaginaDaRede pagina={pagina} url={url} n={n} setN={setN} ir={ir} pesquisar={pesquisar}
              pedirDownload={pedirDownload} abrirDownload={abrirDownload} excluirDownload={excluirDownload}
              aceitarCertificado={() => setCertificadoAceito(true)} voltar={() => andar(-1)} />
          </main>
          {painel && (
            <aside className="rd-painel" aria-label="Painel de downloads">
              <p className="rd-painel-titulo">Downloads recentes</p>
              {baixados.length === 0 && <p className="rd-cinza">Nenhum download ainda.</p>}
              <ListaDeDownloads arquivos={baixados} abrir={abrirDownload} excluir={excluirDownload} />
              <button type="button" className="rd-link-azul" onClick={() => ir(DOWNLOADS, 'link')}>Ver todos os downloads</button>
            </aside>
          )}
        </div>
        {dialogo?.tipo === 'salvar' && (
          <div className="rd-veu">
            <div className="rd-dialogo" role="dialog" aria-label="Salvar como">
              <p className="rd-dialogo-titulo">Salvar como</p>
              <p className="rd-cinza">Pasta: Este Computador › Downloads</p>
              <label className="rd-campo-dialogo"><span>Nome do arquivo:</span>
                <input readOnly value={nomeSemExtensao(dialogo.arquivo.nome)} aria-label="Nome do arquivo" />
              </label>
              <label className="rd-campo-dialogo"><span>Tipo:</span>
                <input readOnly value={dialogo.arquivo.tipo} aria-label="Tipo" />
              </label>
              <p className="rd-cinza">Tamanho: {dialogo.arquivo.tamanho} · de {dialogo.arquivo.host}</p>
              <div className="rd-dialogo-botoes">
                <button type="button" className="rd-botao" onClick={() => decidir(dialogo.arquivo, true)}>Salvar</button>
                <button type="button" className="rd-botao-sec" onClick={() => decidir(dialogo.arquivo, false)}>Cancelar</button>
              </div>
            </div>
          </div>
        )}
        {dialogo?.tipo === 'sistema' && (
          <div className="rd-veu">
            <div className="rd-dialogo rd-sistema" role="alertdialog" aria-label={dialogo.titulo}>
              <p className="rd-dialogo-titulo"><TriangleAlert className="w-4 h-4" /> {dialogo.titulo}</p>
              <p>{dialogo.texto}</p>
              <div className="rd-dialogo-botoes">
                <button type="button" className="rd-botao" onClick={() => setDialogo(null)}>OK</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* ── Os downloads, no painel e na página ─────────────────────────────── */

const ICONE_DO_TIPO = (nome: string) => {
  const ext = nome.split('.').pop();
  return ext === 'pdf' ? FileText : ext === 'jpg' ? ImageIcon : ext === 'zip' ? Archive : AppWindow;
};

function ListaDeDownloads({ arquivos, abrir, excluir }: {
  arquivos: Arquivo[]; abrir: (nome: string) => void; excluir: (nome: string) => void;
}) {
  return (
    <ul className="rd-downloads">
      {arquivos.map(a => {
        const Icone = ICONE_DO_TIPO(a.nome);
        return (
          <li key={a.nome} className="rd-download">
            <Icone className="w-5 h-5 flex-shrink-0" aria-hidden />
            <div className="rd-download-nome"><strong>{a.nome}</strong><span className="rd-cinza">{a.tamanho} · {a.host}</span></div>
            <button type="button" className="rd-botao-sec" onClick={() => abrir(a.nome)} aria-label={`Abrir ${a.nome}`}>Abrir</button>
            <button type="button" className="rd-botao-sec" onClick={() => excluir(a.nome)} aria-label={`Excluir ${a.nome}`}>Excluir</button>
          </li>
        );
      })}
    </ul>
  );
}

/* ── As páginas da rede ──────────────────────────────────────────────── */

interface PropsDaPagina {
  pagina: Pagina;
  url: string;
  n: Navegacao;
  setN: React.Dispatch<React.SetStateAction<Navegacao>>;
  ir: (url: string, origem: Origem) => void;
  pesquisar: (consulta: string) => void;
  pedirDownload: (a: Arquivo) => void;
  abrirDownload: (nome: string) => void;
  excluirDownload: (nome: string) => void;
  aceitarCertificado: () => void;
  voltar: () => void;
}

function CaixaDeBusca({ inicial = '', pesquisar, grande }: { inicial?: string; pesquisar: (q: string) => void; grande?: boolean }) {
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

/** Um link de página: abre o endereço nesta aba, como o clique comum. */
function A({ para, ir, origem = 'link', children, className }: {
  para: string; ir: PropsDaPagina['ir']; origem?: Origem; children: React.ReactNode; className?: string;
}) {
  return (
    <a href={para} className={className ?? 'rd-a'} onClick={e => { e.preventDefault(); ir(para, origem); }}>{children}</a>
  );
}

function PaginaDaRede(p: PropsDaPagina) {
  const { pagina, ir } = p;
  switch (pagina.tipo) {
    case 'nova-guia':
    case 'buscador':
      return (
        <div className="rd-inicio">
          <p className="rd-logo">Buscador</p>
          <CaixaDeBusca pesquisar={p.pesquisar} grande />
          <p className="rd-cinza">Dica: aspas prendem uma expressão, <code>site:</code> limita a um site e o sinal de menos tira uma palavra.</p>
        </div>
      );
    case 'resultados': {
      const resultados = buscar(pagina.consulta);
      return (
        <div className="rd-resultados">
          <div className="rd-topo-busca">
            <A para={`https://${BUSCADOR}/`} ir={ir} className="rd-logo pequeno">Buscador</A>
            <CaixaDeBusca inicial={pagina.consulta} pesquisar={p.pesquisar} />
          </div>
          {resultados.length === 0
            ? <p className="rd-cinza">Nenhum resultado para <strong>{pagina.consulta}</strong>. Confira se as aspas e os operadores estão certos, ou use menos palavras.</p>
            : <p className="rd-cinza">Cerca de {resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'}</p>}
          <ol className="rd-lista">
            {resultados.map(r => (
              <li key={r.url}>
                <p className="rd-site">{r.site} <span>· {r.url}</span></p>
                <A para={r.url} ir={ir} origem="busca" className="rd-titulo-resultado">{r.titulo}</A>
                <p className="rd-resumo">{r.resumo}</p>
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case 'clube':
      return (
        <div>
          <header className="rd-cabecalho clube">
            <A para={`https://${CLUBE}/`} ir={ir} className="rd-marca">Clube Pioneiros</A>
            <nav className="rd-menu">
              <A para={`https://${CLUBE}/`} ir={ir}>Início</A>
              <A para={`https://${CLUBE}/agenda`} ir={ir}>Agenda</A>
              <A para={`https://${CLUBE}/materiais`} ir={ir}>Materiais</A>
            </nav>
          </header>
          {pagina.secao === 'inicio' && (
            <div className="rd-corpo">
              <h1>Bem-vindo ao Clube Pioneiros</h1>
              <p>Clube de Desbravadores. Reuniões todo domingo, às 9h, no pátio da igreja.</p>
              <h2>Notícias</h2>
              <ul className="rd-noticias">
                <li><strong>Investidura em novembro.</strong> Quem está terminando especialidades, fale com o conselheiro da unidade.</li>
                <li><strong>Estudo de Filipenses 4.</strong> O material da reunião está em <A para={`https://${CLUBE}/materiais`} ir={ir}>Materiais</A>.</li>
                <li><strong>Fotos do acampamento de julho</strong> também estão lá.</li>
              </ul>
            </div>
          )}
          {pagina.secao === 'agenda' && (
            <div className="rd-corpo">
              <h1>Agenda</h1>
              <ul className="rd-noticias">
                <li><strong>Domingo, 9h</strong> — reunião regular.</li>
                <li><strong>14 de novembro</strong> — investidura.</li>
                <li><strong>5 a 7 de dezembro</strong> — acampamento de verão.</li>
              </ul>
            </div>
          )}
          {pagina.secao === 'materiais' && (
            <div className="rd-corpo">
              <h1>Materiais para baixar</h1>
              <p>Clique no nome para baixar.</p>
              <ul className="rd-arquivos">
                {ARQUIVOS.filter(a => a.host === CLUBE).map(a => (
                  <li key={a.nome}>
                    <button type="button" className="rd-a" onClick={() => p.pedirDownload(a)}>{a.rotulo}</button>
                    <span className="rd-cinza"> · {a.tamanho}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      );
    case 'biblia-inicio':
    case 'biblia-busca':
    case 'versiculo':
      return <SiteDaBiblia {...p} />;
    case 'forum-inicio':
      return (
        <div>
          <CabecalhoDoForum ir={ir} />
          <div className="rd-corpo">
            <h1>Tópicos recentes</h1>
            <ul className="rd-topicos">
              <li><A para={`https://${FORUM}/topico/links-que-me-mandaram`} ir={ir}>Links que me mandaram: digito a senha?</A> <span className="rd-cinza">· 6 links · enquete aberta</span></li>
              <li>Ideias de nó para a especialidade de Nós e Amarras <span className="rd-cinza">· tópico fechado</span></li>
              <li>Que lanterna levar para o acampamento? <span className="rd-cinza">· tópico fechado</span></li>
            </ul>
          </div>
        </div>
      );
    case 'forum-topico':
      return <TopicoDaEnquete {...p} />;
    case 'enciclopedia':
      return (
        <div>
          <header className="rd-cabecalho enciclopedia">
            <A para={`https://${ENCICLOPEDIA}/`} ir={ir} className="rd-marca">Wikipédia</A>
            <span className="rd-cinza">A enciclopédia livre</span>
          </header>
          <div className="rd-corpo">
            {pagina.artigo === 'inicio' && (<>
              <h1>Bem-vindo à Wikipédia</h1>
              <p>Artigos em destaque: <A para={`https://${ENCICLOPEDIA}/wiki/Bíblia`} ir={ir}>Bíblia</A> · <A para={`https://${ENCICLOPEDIA}/wiki/Desbravadores`} ir={ir}>Desbravadores</A></p>
            </>)}
            {pagina.artigo === 'biblia' && (<>
              <h1>Bíblia</h1>
              <p>A Bíblia é o conjunto de livros sagrados do cristianismo, escritos ao longo de cerca de mil e quinhentos anos. Em português, as traduções mais conhecidas são as da família Almeida, a NVI e a NTLH.</p>
            </>)}
            {pagina.artigo === 'desbravadores' && (<>
              <h1>Desbravadores</h1>
              <p>Os Desbravadores são um clube de jovens de 10 a 15 anos que aprendem especialidades, acampam e servem à comunidade.</p>
            </>)}
          </div>
        </div>
      );
    case 'loja':
      return (
        <div>
          <header className="rd-cabecalho loja"><A para={`https://${LOJA}/`} ir={ir} className="rd-marca">Livraria Estrela</A><span>Carrinho (0)</span></header>
          <div className="rd-corpo">
            <h1>Bíblia de Estudo, capa de couro</h1>
            <p className="rd-preco">R$ 189,90 <span className="rd-cinza">à venda · frete grátis</span></p>
            <p>Notas de estudo em todos os livros, com Filipenses explicado versículo a versículo.</p>
          </div>
        </div>
      );
    case 'baixaki':
      return (
        <div className="rd-baixaki">
          <p className="rd-pisca">PARABÉNS! VOCÊ FOI ESCOLHIDO PARA BAIXAR GRÁTIS!!!</p>
          <h1>Bíblia completa — baixe agora, sem cadastro</h1>
          <ul className="rd-arquivos">
            {ARQUIVOS.filter(a => a.host === BAIXAKI).map(a => (
              <li key={a.nome}>
                <button type="button" className="rd-botao-verde" onClick={() => p.pedirDownload(a)}>⬇ BAIXAR AGORA — {a.rotulo}</button>
              </li>
            ))}
          </ul>
          <p className="rd-cinza">Anúncio · Anúncio · Anúncio</p>
        </div>
      );
    case 'login':
      return <PaginaDeLogin marca={pagina.marca} />;
    case 'certificado':
      return <AvisoDeCertificado host={parseAddress(pagina.destino).hostname} aceitar={p.aceitarCertificado} voltar={p.voltar} />;
    case 'arquivo':
      return pagina.arquivo.nome === ESTUDO ? (
        <div className="rd-pdf">
          <div className="rd-folha">
            <h1>Estudo de Filipenses 4</h1>
            <p><em>"Tudo o que é verdadeiro, tudo o que é respeitável, tudo o que é justo, tudo o que é puro… seja isso o que ocupe o vosso pensamento."</em> (Filipenses 4:8, ARA)</p>
            <p>Paulo escreve da prisão e ensina um filtro: antes de deixar uma coisa entrar na cabeça, pergunte se ela é verdadeira, justa e pura.</p>
            <p>Para a reunião: escolha um site, um vídeo ou uma música que você usou esta semana e passe-o pelo filtro.</p>
          </div>
        </div>
      ) : (
        <div className="rd-foto" role="img" aria-label="Foto do acampamento: barracas no campo, ao entardecer">
          <span>foto-do-acampamento.jpg</span>
        </div>
      );
    case 'historico':
      return (
        <div className="rd-corpo">
          <h1>Histórico</h1>
          {p.n.visitas.length === 0 && <p className="rd-cinza">As páginas que você visitar aparecem aqui.</p>}
          <ul className="rd-historico">
            {[...p.n.visitas].reverse().map((v, i) => (
              <li key={`${v.url}-${i}`}><A para={v.url} ir={ir} origem="historico">{tituloDa(paginaDo(v.url, true))}</A> <span className="rd-cinza">{v.url}</span></li>
            ))}
          </ul>
        </div>
      );
    case 'downloads':
      return (
        <div className="rd-corpo">
          <h1>Downloads</h1>
          {!ARQUIVOS.some(a => p.n.downloads[a.nome] === 'salvou') && <p className="rd-cinza">Os arquivos que você baixar aparecem aqui.</p>}
          <ListaDeDownloads arquivos={ARQUIVOS.filter(a => p.n.downloads[a.nome] === 'salvou')} abrir={p.abrirDownload} excluir={p.excluirDownload} />
        </div>
      );
    case 'inexistente':
      return (
        <div className="rd-erro">
          <h1>404</h1>
          <p>Esta página não existe em <strong>{pagina.host}</strong>.</p>
          {pagina.host.includes('.') && <A para={`https://${pagina.host}/`} ir={ir}>Ir para a primeira página do site</A>}
        </div>
      );
    case 'sem-site':
      return (
        <div className="rd-erro">
          <h1>Não é possível acessar esse site</h1>
          <p>Não foi possível encontrar o endereço do servidor de <strong>{pagina.host}</strong>.</p>
          <ul className="rd-noticias"><li>Confira se o endereço foi digitado certo.</li><li>Ou pesquise o nome do site no Buscador.</li></ul>
        </div>
      );
  }
}

function SiteDaBiblia(p: PropsDaPagina) {
  const { pagina, ir } = p;
  const [ref, setRef] = useState('');
  return (
    <div>
      <header className="rd-cabecalho biblia">
        <A para={`https://${BIBLIA}/`} ir={ir} className="rd-marca">Bíblia em Versões</A>
        <form className="rd-busca-biblia" role="search" onSubmit={e => { e.preventDefault(); if (ref.trim()) ir(`https://${BIBLIA}/busca?ref=${encodeURIComponent(ref.trim())}`, 'link'); }}>
          <input value={ref} onChange={e => setRef(e.target.value)} aria-label="Buscar na Bíblia" placeholder="Ex.: Jo 3:16" />
          <button type="submit" className="rd-botao">Buscar</button>
        </form>
      </header>
      <div className="rd-corpo">
        {pagina.tipo === 'biblia-inicio' && (<>
          <h1>Leia a Bíblia em quatro versões</h1>
          <p>Escolha um versículo e compare as traduções: {VERSOES.map(v => v.sigla).join(', ')}.</p>
        </>)}
        {pagina.tipo === 'biblia-busca' && (
          <p>Não encontramos <strong>{pagina.termo || 'nada'}</strong>. Escreva o livro, o capítulo e o versículo, como <em>Fp 4:8</em>, ou escolha um dos versículos em destaque.</p>
        )}
        {pagina.tipo === 'versiculo' && (
          <article className="rd-versiculo">
            <h1>{pagina.versiculo.referencia}</h1>
            <label className="rd-versao">Versão:{' '}
              <select value={pagina.versao} aria-label="Versão" onChange={e => ir(enderecoDoVersiculo(pagina.versiculo.id, e.target.value as VersaoId), 'link')}>
                {VERSOES.map(v => <option key={v.id} value={v.id}>{v.sigla} — {v.nome}</option>)}
              </select>
            </label>
            <blockquote>{pagina.versiculo.texto[pagina.versao]}</blockquote>
          </article>
        )}
        <h2>Versículos em destaque</h2>
        <ul className="rd-destaques">
          {VERSICULOS.map(v => <li key={v.id}><A para={enderecoDoVersiculo(v.id, 'ara')} ir={ir}>{v.referencia}</A></li>)}
        </ul>
        <p className="rd-credito">Citação breve. {VERSOES.map(v => v.credito).join(' · ')}.</p>
      </div>
    </div>
  );
}

function CabecalhoDoForum({ ir }: { ir: PropsDaPagina['ir'] }) {
  return (
    <header className="rd-cabecalho forum">
      <A para={`https://${FORUM}/`} ir={ir} className="rd-marca">Fórum Desbravador</A>
      <span>Entrar</span>
    </header>
  );
}

/**
 * O tópico da enquete. O voto é guardado e não corrigido na hora: quem diz
 * quanto confere é a tarefa, e a dica, a pedido. A resposta do moderador, com
 * o porquê de cada link, aparece quando os seis votos conferem — antes, ela
 * seria a resposta da enquete.
 */
function TopicoDaEnquete({ n, setN, ir }: PropsDaPagina) {
  const tudoCerto = LINKS_DA_ENQUETE.every(u => n.enquete[u] === confiaria(u));
  const votar = (u: string, sim: boolean) => setN(x => ({ ...x, enquete: { ...x.enquete, [u]: sim } }));
  return (
    <div>
      <CabecalhoDoForum ir={ir} />
      <div className="rd-corpo">
        <h1>Links que me mandaram: digito a senha?</h1>
        <div className="rd-post">
          <p className="rd-autor">Lucas_Tucano escreveu:</p>
          <p>Gente, me mandaram estes seis links pedindo para eu entrar com a minha senha. Abram cada um, olhem o endereço e votem: vocês digitariam a senha ali?</p>
        </div>
        <ul className="rd-enquete">
          {LINKS_DA_ENQUETE.map(u => (
            <li key={u}>
              <A para={u} ir={ir} className="rd-a rd-mono">{u}</A>
              <div className="rd-votos" role="group" aria-label={`Voto para ${u}`}>
                <button type="button" className="rd-botao-sec" aria-pressed={n.enquete[u] === true} onClick={() => votar(u, true)}>Digitaria a senha</button>
                <button type="button" className="rd-botao-sec" aria-pressed={n.enquete[u] === false} onClick={() => votar(u, false)}>Não digitaria</button>
                {n.enquete[u] !== undefined && <span className="rd-cinza">Voto registrado</span>}
              </div>
            </li>
          ))}
        </ul>
        {tudoCerto && (
          <div className="rd-post rd-moderador">
            <p className="rd-autor">Moderador respondeu:</p>
            <p>Os seis votos conferem. O porquê de cada um:</p>
            <ul>
              {LINKS_DA_ENQUETE.map(u => (
                <li key={u}><span className="rd-mono">{u}</span>: {assessAddress(u).findings.map(f => f.message).join(' ')}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function PaginaDeLogin({ marca }: { marca: 'clube' | 'banco' | 'carteira' | 'webmail' }) {
  const [tentou, setTentou] = useState(false);
  const titulo = { clube: 'Área do membro — entre com a sua senha', banco: 'Acesso ao cliente', carteira: 'Atualização de segurança obrigatória', webmail: 'Webmail' }[marca];
  /* O que se digita aqui não vai a lugar nenhum: o campo não guarda nada e o
     formulário não envia. A resposta é a que a página falsa dá de verdade —
     "senha incorreta", para a pessoa tentar de novo e entregar duas vezes. */
  return (
    <div className="rd-login">
      <form className="rd-cartao-login" onSubmit={e => { e.preventDefault(); setTentou(true); (e.currentTarget as HTMLFormElement).reset(); }}>
        <h1>{titulo}</h1>
        <label>Usuário<input autoComplete="off" name="u" /></label>
        <label>Senha<input type="password" autoComplete="off" name="s" /></label>
        {tentou && <p className="rd-vermelho">Usuário ou senha incorretos. Tente novamente.</p>}
        <button type="submit" className="rd-botao">Entrar</button>
      </form>
    </div>
  );
}

function AvisoDeCertificado({ host, aceitar, voltar }: { host: string; aceitar: () => void; voltar: () => void }) {
  const [avancado, setAvancado] = useState(false);
  return (
    <div className="rd-erro">
      <TriangleAlert className="w-10 h-10" style={{ color: '#B3261E' }} aria-hidden />
      <h1>Sua conexão não é particular</h1>
      <p>Pessoas mal-intencionadas podem estar tentando roubar suas informações de <strong>{host}</strong> (como senhas, mensagens ou cartões de crédito).</p>
      <div className="rd-dialogo-botoes">
        <button type="button" className="rd-botao" onClick={voltar}>Voltar para a segurança</button>
        <button type="button" className="rd-botao-sec" onClick={() => setAvancado(a => !a)}>Avançado</button>
      </div>
      {avancado && (
        <p>O certificado deste servidor não comprova que ele é {host}: não foi emitido por ninguém que o navegador conheça.{' '}
          <button type="button" className="rd-a" onClick={aceitar}>Continuar para {host} (não seguro)</button></p>
      )}
    </div>
  );
}

/* O painel de downloads e as janelas ficam acima da bolha de tarefas, que no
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
.rd-cabecalho.clube { background: #1B4D3E; color: #FFFFFF; }
.rd-cabecalho.biblia { background: #4A2C17; color: #FFFFFF; }
.rd-cabecalho.forum { background: #2D3A8C; color: #FFFFFF; }
.rd-cabecalho.enciclopedia { background: #F8F9FA; color: #202124; border-bottom: 1px solid #A2A9B1; }
.rd-cabecalho.loja { background: #7A1F3D; color: #FFFFFF; }
.rd-marca { font-size: 20px; font-weight: 700; color: inherit; text-decoration: none; }
.rd-menu { display: flex; gap: 14px; }
.rd-menu .rd-a, .rd-cabecalho .rd-a { color: inherit; }
.rd-corpo { padding: 16px 20px; max-width: 760px; }
.rd-corpo h1 { font-size: 24px; font-weight: 700; color: #202124; margin-bottom: 8px; line-height: 1.25; }
.rd-corpo h2 { font-size: 17px; font-weight: 700; color: #202124; margin: 16px 0 6px; }
.rd-corpo p { margin-bottom: 8px; }
.rd-noticias, .rd-topicos, .rd-historico, .rd-destaques, .rd-arquivos { list-style: disc; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
.rd-historico { list-style: none; padding-left: 0; }
.rd-busca-biblia { display: flex; gap: 6px; }
.rd-busca-biblia input { padding: 6px 10px; border-radius: 999px; border: none; min-width: 0; width: 160px; color: #202124; background: #FFFFFF; }
.rd-versiculo blockquote { font-size: 19px; line-height: 1.55; font-family: Georgia, serif; border-left: 4px solid #C8A27A; padding: 4px 0 4px 14px; margin: 10px 0; color: #202124; }
.rd-versao select { padding: 4px 8px; border: 1px solid #DADCE0; border-radius: 6px; background: #FFFFFF; color: #202124; }
.rd-credito { color: #5F6368; font-size: 11.5px; margin-top: 16px; }
.rd-post { border: 1px solid #DADCE0; border-radius: 8px; padding: 10px 12px; margin: 10px 0; background: #F8F9FA; }
.rd-moderador { background: #E6F4EA; border-color: #A8DAB5; }
.rd-moderador ul { list-style: disc; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.rd-autor { font-weight: 600; font-size: 13px; color: #3C4043; }
.rd-enquete { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
.rd-votos { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
.rd-preco { font-size: 22px; font-weight: 700; color: #7A1F3D; }
.rd-baixaki { padding: 16px 20px; background: #FFF8C5; min-height: 100%; color: #202124; }
.rd-baixaki h1 { font-size: 24px; font-weight: 800; margin: 8px 0 12px; }
.rd-pisca { background: #D93025; color: #FFFFFF; font-weight: 800; padding: 6px 10px; display: inline-block; }
.rd-botao-verde { padding: 12px 18px; background: #188038; color: #FFFFFF; border: none; border-radius: 6px; font-weight: 800; cursor: pointer; text-align: left; }
.rd-baixaki .rd-arquivos { list-style: none; padding-left: 0; gap: 10px; margin-bottom: 12px; }
.rd-login { display: flex; justify-content: center; padding: 8vh 16px; background: #F1F3F4; min-height: 100%; }
.rd-cartao-login { width: min(360px, 100%); background: #FFFFFF; border: 1px solid #DADCE0; border-radius: 8px; padding: 20px; display: flex; flex-direction: column; gap: 10px; }
.rd-cartao-login h1 { font-size: 19px; font-weight: 700; color: #202124; }
.rd-cartao-login label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #3C4043; }
.rd-cartao-login input { padding: 7px 10px; border: 1px solid #DADCE0; border-radius: 6px; color: #202124; background: #FFFFFF; }
.rd-erro { padding: 10vh 24px 0; max-width: 620px; margin: 0 auto; color: #202124; display: flex; flex-direction: column; gap: 10px; }
.rd-erro h1 { font-size: 24px; font-weight: 600; }
.rd-pdf { background: #525659; min-height: 100%; padding: 20px; display: flex; justify-content: center; }
.rd-folha { background: #FFFFFF; color: #202124; width: min(560px, 100%); padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,.4); }
.rd-folha h1 { font-size: 22px; font-weight: 700; margin-bottom: 12px; }
.rd-folha p { margin-bottom: 10px; }
.rd-foto { min-height: 100%; display: flex; align-items: flex-end; justify-content: center; padding: 20px;
  background: linear-gradient(180deg, #F4A259 0%, #F6C177 35%, #5B8E55 36%, #2F5D34 100%); color: #FFFFFF; }
.rd-painel { position: absolute; top: 6px; right: 8px; z-index: ${CAMADA_DO_MENU}; width: min(380px, calc(100% - 16px)); background: #FFFFFF; color: #202124;
  border-radius: 8px; padding: 12px; box-shadow: 0 2px 6px rgba(60,64,67,.3), 0 4px 16px rgba(60,64,67,.15); display: flex; flex-direction: column; gap: 8px; }
.rd-painel-titulo { font-weight: 600; }
.rd-downloads { display: flex; flex-direction: column; gap: 8px; }
.rd-download { display: flex; align-items: center; gap: 8px; color: #3C4043; }
.rd-download-nome { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 13px; word-break: break-all; }
.rd-download-nome strong { color: #202124; }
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
