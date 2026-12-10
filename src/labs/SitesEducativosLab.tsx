import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, History, NotebookPen, RotateCcw, Trash2 } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import { AbasDoNavegador, BarraDoNavegador, CSS_DA_JANELA_DO_NAVEGADOR, type Conexao } from './navegador';
import {
  CSS_DAS_PAGINAS, HistoricoDoNavegador, InicioDoBuscador, LinkDaPagina as A, PaginaInexistente, ResultadosDoBuscador, SemSite,
} from './paginasDoNavegador';
import { useAbasDoNavegador, useAtalhosDoNavegador } from './abasDoNavegador';
import { BUSCADOR, HISTORICO, NOVA_GUIA, enderecoDaBusca, oQueADigitacaoAbre } from './redeDoNavegador';
import {
  CAMPOS, METAS_DOS_SITES, NAVEGACAO_VAZIA, NOME_DO_CAMPO, buscar, evidencia, fichaVazia, paginaDo, tituloDa, umSite,
  type CampoDaFicha, type Ficha, type Navegacao, type Origem, type Pagina, type SiteDaRede,
} from './navegacaoDaAp044';
import { parseAddress } from '../lib/webSkills';
import {
  logActivity, upsertRequirementProgress, ensureEnrollment, updateEnrollmentActivity, getSpecialtyId, getRequirementId,
  registrarConclusaoDeLicao,
} from '../lib/progress';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { descartarRascunho, lerRascunho } from '../lib/rascunho';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * AP044 requisito 5.1 — cinco sites educativos, num navegador.
 *
 * O modelo, a rede e as metas moram em `navegacaoDaAp044.ts`; a janela, em
 * `navegador.tsx`; as páginas do Buscador, em `paginasDoNavegador.tsx`. Aqui
 * fica o que liga tudo: o que abrir uma página registra, os sites desta rede
 * e o caderno ao lado.
 *
 * O caderno é da plataforma, e fica ao lado do navegador como o da pesquisa
 * da AP045: o navegador não tem onde guardar o que a pessoa pensou de um
 * site. No celular os dois não cabem lado a lado, e um botão troca de um para
 * o outro.
 */

type Vista = 'navegador' | 'caderno';

const conexaoDe = (url: string): Conexao => {
  if (url === NOVA_GUIA || url.startsWith('navegador://')) return 'interna';
  return parseAddress(url).secure ? 'segura' : 'nao-segura';
};

const ROTULO: Record<CampoDaFicha, string> = {
  assunto: 'De que assunto ele trata?',
  paraQuem: 'Para quem ele serve?',
  oQueFazer: 'O que dá para fazer nele?',
};

export default function SitesEducativosLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [n, setN] = useState<Navegacao>(NAVEGACAO_VAZIA);
  const [recuperado, setRecuperado] = useState(false);
  const [vista, setVista] = useState<Vista>('navegador');
  const [aviso, setAviso] = useState('');
  const [pronto, setPronto] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState('');
  const campoRef = useRef<HTMLInputElement>(null);
  const abas = useAbasDoNavegador();
  const { aba, url } = abas;

  /* Volta com o que ficou no navegador, e diz que voltou. */
  useEffect(() => {
    const local = lerRascunho<Navegacao>(userId, lessonCode)?.conteudo;
    if (local && (local.visitas?.length || local.fichas?.length)) {
      setN({ ...NAVEGACAO_VAZIA, ...local });
      setRecuperado(true);
    }
  }, [userId, lessonCode]);
  useRascunhoLocal(userId, lessonCode, n, !pronto);

  const pagina = useMemo(() => paginaDo(url), [url]);

  const tarefas = METAS_DOS_SITES.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos,
    feita: m.feita(n), andamento: m.andamento?.(n), dicas: m.dicas?.(n),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  /* ── Navegação ─────────────────────────────────────────────────────── */

  const ir = (destino: string, origem: Origem) => {
    abas.empilhar(destino);
    setVista('navegador');
    const p = paginaDo(destino);
    setN(x => ({
      ...x,
      visitas: destino === NOVA_GUIA || destino.startsWith('navegador://') ? x.visitas : [...x.visitas, { url: destino, origem }],
      buscas: p.tipo === 'resultados' ? [...x.buscas, p.consulta] : x.buscas,
    }));
  };
  const digitar = (texto: string) => {
    const r = oQueADigitacaoAbre(texto);
    ir(r.url, r.pesquisa ? 'pesquisa' : 'digitado');
  };
  const pesquisar = (consulta: string) => { if (consulta.trim()) ir(enderecoDaBusca(consulta), 'pesquisa'); };
  const abrirAba = (destino = NOVA_GUIA) => {
    abas.abrir(destino);
    setVista('navegador');
    if (destino === NOVA_GUIA) setTimeout(() => campoRef.current?.focus(), 0);
  };

  useAtalhosDoNavegador({
    ctrl: {
      t: () => abrirAba(),
      w: () => abas.fechar(aba.id),
      l: () => campoRef.current?.focus(),
      h: () => ir(HISTORICO, 'link'),
    },
    voltar: () => abas.andar(-1),
    avancar: () => abas.andar(1),
    recarregar: () => setAviso('Página recarregada.'),
  });

  /* ── Caderno ───────────────────────────────────────────────────────── */

  const siteAberto = pagina.tipo === 'site' ? pagina.site : undefined;
  const jaAnotado = (s: SiteDaRede) => n.fichas.some(f => f.host === s.host);
  const anotar = (s: SiteDaRede) => {
    if (jaAnotado(s)) return;
    setN(x => ({ ...x, fichas: [...x.fichas, fichaVazia(s.host)] }));
    setVista('caderno');
    setAviso(`${s.nome} entrou no caderno.`);
  };
  const escrever = (host: string, campo: CampoDaFicha, texto: string) =>
    setN(x => ({ ...x, fichas: x.fichas.map(f => (f.host === host ? { ...f, [campo]: texto } : f)) }));
  const tirar = (f: Ficha) => {
    setN(x => ({ ...x, fichas: x.fichas.filter(o => o.host !== f.host) }));
    setAviso(`${umSite(f.host)?.nome ?? f.host} saiu do caderno.`);
  };

  /* ── Entrega ───────────────────────────────────────────────────────── */

  const recomecar = () => {
    setN(NAVEGACAO_VAZIA);
    abas.reiniciar();
    setVista('navegador'); setRecuperado(false); setAviso('');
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
        correct_count: METAS_DOS_SITES.length, total_questions: METAS_DOS_SITES.length,
      }, specialtyCode);
      gravados++;
    }
    setGravando(false);
    if (gravados < requirementCodes.length) {
      setErro('Seu trabalho está feito, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
      return;
    }
    /* O mesmo evento do navegador da AP034, com a lição: é por ela que a
       insígnia acha o tipo, e é pela trilha que o relatório separa as duas
       evidências. */
    await logActivity(userId, 'web_lab_completed', {
      specialtyCode, lessonCode, checksPassed: tarefas.length, total: tarefas.length,
      ...evidencia(n),
      buscas: n.buscas.length,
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
            Você achou pelo Buscador sites que ensinam, deixou de lado os que só pareciam, e descreveu cinco
            com as suas palavras. Isto vai para o relatório:
          </p>
        </div>
        <ul className="space-y-2 text-sm mt-5" style={{ color: 'var(--color-text-muted)' }}>
          {ev.visits.map(v => <li key={v.url}><strong style={{ color: 'var(--color-text)' }}>{v.url}</strong> — {v.note}</li>)}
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
      <style>{CSS_DA_JANELA_DO_NAVEGADOR}{CSS_DAS_PAGINAS}{CSS_DOS_SITES_DA_AP044}</style>
      <div className="nav-janela">
        <AbasDoNavegador
          abas={abas.abas.map(a => ({ id: a.id, titulo: tituloDa(paginaDo(a.pilha[a.pos])) }))}
          ativa={aba.id} aoEscolher={id => { abas.escolher(id); setVista('navegador'); }} aoFechar={abas.fechar} aoNovaAba={() => abrirAba()} />
        <BarraDoNavegador
          endereco={url} conexao={conexaoDe(url)} site={site} campoRef={campoRef}
          podeVoltar={abas.podeVoltar} podeAvancar={abas.podeAvancar}
          aoVoltar={() => abas.andar(-1)} aoAvancar={() => abas.andar(1)} aoRecarregar={() => setAviso('Página recarregada.')}
          aoInicio={() => ir(`https://${BUSCADOR}/`, 'inicio')}
          aoDigitar={digitar}
          extras={(
            <>
              <button type="button" className="nav-icone" aria-label="Histórico" title="Histórico (Ctrl+H)" onClick={() => ir(HISTORICO, 'link')}>
                <History className="w-4 h-4" />
              </button>
              <button type="button" className="sd-caderno-botao" aria-pressed={vista === 'caderno'}
                aria-label={`Caderno (${n.fichas.length})`} title="Caderno de sites"
                onClick={() => setVista(v => (v === 'caderno' ? 'navegador' : 'caderno'))}>
                <NotebookPen className="w-4 h-4" aria-hidden /> <span className="sd-rotulo">Caderno </span>({n.fichas.length})
              </button>
            </>
          )}
        />
        <div className="sd-corpo" data-vista={vista}>
          <div className="rd-area">
            <main className="rd-pagina" aria-label="Página">
              {recuperado && <p className="rd-recuperado">O seu navegador voltou com o histórico e o caderno de antes.</p>}
              <PaginaDaRede pagina={pagina} n={n} ir={ir} pesquisar={pesquisar} />
            </main>
          </div>
          <aside className="sd-caderno" aria-label="Caderno de sites">
            <div className="sd-caderno-topo">
              <strong>Caderno de sites</strong>
              <button type="button" className="rd-botao-sec sd-so-celular" onClick={() => setVista('navegador')}>Voltar ao navegador</button>
            </div>
            {siteAberto && !jaAnotado(siteAberto) && (
              <button type="button" className="rd-botao" onClick={() => anotar(siteAberto)}>Anotar este site: {siteAberto.nome}</button>
            )}
            {!siteAberto && <p className="rd-cinza">Abra um site e aperte Anotar este site. Responda às três perguntas com as suas palavras.</p>}
            {n.fichas.length === 0 && <p className="rd-cinza">Nenhum site anotado ainda.</p>}
            <ol className="sd-fichas">
              {n.fichas.map(f => {
                const s = umSite(f.host);
                return (
                  <li key={f.host} className="sd-ficha">
                    <div className="sd-ficha-topo">
                      <div>
                        <strong>{s?.nome ?? f.host}</strong>
                        <p className="rd-cinza rd-mono">{f.host}</p>
                      </div>
                      <button type="button" className="sd-tirar" aria-label={`Tirar ${s?.nome ?? f.host} do caderno`} title="Tirar do caderno" onClick={() => tirar(f)}>
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {CAMPOS.map(c => (
                      <label key={c} className="sd-campo">
                        <span>{ROTULO[c]}</span>
                        <CampoComOrtografia value={f[c]} onChange={t => escrever(f.host, c, t)} rows={c === 'oQueFazer' ? 3 : 1}
                          rotulo={`${s?.nome ?? f.host}: ${NOME_DO_CAMPO[c]}`} className="sd-texto" />
                      </label>
                    ))}
                  </li>
                );
              })}
            </ol>
          </aside>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* ── As páginas da rede ──────────────────────────────────────────────── */

function PaginaDaRede({ pagina, n, ir, pesquisar }: {
  pagina: Pagina; n: Navegacao; ir: (url: string, origem: Origem) => void; pesquisar: (q: string) => void;
}) {
  switch (pagina.tipo) {
    case 'nova-guia':
    case 'buscador':
      return <InicioDoBuscador pesquisar={pesquisar} dica="Pesquise um assunto que você quer aprender: frações, mapas, constelações, programação…" />;
    case 'resultados':
      return <ResultadosDoBuscador consulta={pagina.consulta} resultados={buscar(pagina.consulta)} ir={ir} pesquisar={pesquisar} />;
    case 'site':
      return <SiteDaRede site={pagina.site} secao={pagina.secao} ir={ir} />;
    case 'historico':
      return <HistoricoDoNavegador visitas={n.visitas} titulo={u => tituloDa(paginaDo(u))} ir={ir} />;
    case 'inexistente':
      return <PaginaInexistente host={pagina.host} ir={ir} />;
    case 'sem-site':
      return <SemSite host={pagina.host} />;
  }
}

function SiteDaRede({ site, secao, ir }: {
  site: SiteDaRede; secao?: SiteDaRede['secoes'][number]; ir: (url: string, origem: Origem) => void;
}) {
  return (
    <div>
      <header className="rd-cabecalho" style={{ background: site.cor, color: '#FFFFFF' }}>
        <A para={`https://${site.host}/`} ir={ir} className="rd-marca">{site.nome}</A>
        <nav className="rd-menu">
          <A para={`https://${site.host}/`} ir={ir}>Início</A>
          {site.secoes.map(x => <A key={x.caminho} para={`https://${site.host}${x.caminho}`} ir={ir}>{x.titulo}</A>)}
        </nav>
      </header>
      <div className="rd-corpo">
        {secao ? (
          <>
            <h1>{secao.titulo}</h1>
            <p>{secao.texto}</p>
            <p><A para={`https://${site.host}/`} ir={ir}>← Voltar à primeira página de {site.nome}</A></p>
          </>
        ) : (
          <>
            <p className="sd-slogan">{site.slogan}</p>
            <h1>{site.titulo}</h1>
            {site.paragrafos.map(p => <p key={p}>{p}</p>)}
          </>
        )}
      </div>
    </div>
  );
}

/* Os sites desta rede e o caderno. O que é do navegador mora em
   `paginasDoNavegador.tsx`. */
const CSS_DOS_SITES_DA_AP044 = `
.sd-corpo { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 340px; }
.sd-corpo .rd-area { min-height: 0; }
.sd-caderno-botao {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; white-space: nowrap; font-size: 13px;
  background: #FFFFFF; color: #202124; border: 1px solid #DADCE0; border-radius: 999px; cursor: pointer;
}
.sd-caderno-botao[aria-pressed="true"] { background: #E8F0FE; border-color: #1A73E8; color: #174EA6; }
.sd-caderno {
  overflow-y: auto; background: #F8F9FA; color: #202124; border-left: 1px solid #DADCE0;
  padding: 12px 12px 110px; display: flex; flex-direction: column; gap: 12px; font-size: 13.5px;
}
.sd-caderno-topo { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.sd-so-celular { display: none; }
.sd-fichas { display: flex; flex-direction: column; gap: 10px; }
.sd-ficha { background: #FFFFFF; border: 1px solid #DADCE0; border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.sd-ficha-topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.sd-tirar { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border: none; border-radius: 50%; background: none; color: #5F6368; cursor: pointer; flex-shrink: 0; }
.sd-tirar:hover { background: #F1F3F4; color: #B3261E; }
.sd-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: #3C4043; }
.sd-texto { padding: 6px 8px; border: 1px solid #DADCE0; border-radius: 6px; background: #FFFFFF; color: #202124; font-size: 13.5px; line-height: 1.5; }
.sd-texto:focus { outline: 2px solid #1A73E8; outline-offset: -1px; }
.sd-slogan { color: #5F6368; font-size: 13px; text-transform: uppercase; letter-spacing: .04em; }
@media (max-width: 767px) {
  .sd-corpo { grid-template-columns: minmax(0, 1fr); }
  .sd-corpo[data-vista="caderno"] .rd-area { display: none; }
  .sd-corpo[data-vista="navegador"] .sd-caderno { display: none; }
  .sd-caderno { border-left: none; }
  .sd-so-celular { display: inline-flex; }
  /* No celular o endereço precisa do espaço: o botão fica no ícone e na conta. */
  .sd-rotulo { display: none; }
  .sd-caderno-botao { padding: 5px 8px; gap: 3px; }
}
`;
