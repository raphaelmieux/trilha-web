import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  NotebookPen, BookmarkPlus, Trash2, RotateCcw, FileCheck2, X,
} from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import { AbasDoNavegador, BarraDoNavegador, CSS_DA_JANELA_DO_NAVEGADOR, type Conexao } from './navegador';
import {
  CSS_DAS_PAGINAS, InicioDoBuscador, PaginaInexistente, ResultadosDoBuscador, SemSite,
} from './paginasDoNavegador';
import { BUSCADOR, NOVA_GUIA, enderecoDaBusca, oQueADigitacaoAbre, type Origem } from './redeDoNavegador';
import { useAbasDoNavegador, useAtalhosDoNavegador } from './abasDoNavegador';
import { parseAddress } from '../lib/webSkills';
import {
  CADERNO_VAZIO, acharParagrafo, fichasParaEntregar, metasDaPesquisa, problemaDaAnotacao, resultadosDa,
  telaDo, tituloDaTela, umaPerguntaDe,
  type Avaliacao, type Caderno, type Ficha, type Pesquisa, type TelaDaPesquisa,
} from './pesquisaEmSites';
import { pesquisaDaLicao } from './pesquisasDasLicoes';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { descartarRascunho, lerRascunho } from '../lib/rascunho';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * A pesquisa em sites especializados — AP045 requisito 6 e AP052 requisito 1,
 * a primeira metade de cada um.
 *
 * Um navegador com um buscador e, ao lado, o caderno de pesquisa: o painel
 * lateral onde se marca o recorte, se avalia cada página aberta e se guardam
 * as fichas. É o arranjo que os navegadores de hoje têm — coleções, notas,
 * leitura ao lado —, e é onde uma pesquisa de verdade acontece: não se lê uma
 * página inteira e se escreve de memória; se anota com a fonte presa.
 *
 * ── O que a tela não diz ────────────────────────────────────────────────
 * Se uma página é confiável. Nem ao avaliar, nem ao fazer a ficha: dito em
 * qualquer um dos dois lugares, a avaliação vira dois botões e duas
 * tentativas. As pistas estão onde estão na vida — autor, data, lista de
 * fontes, o tom do título —, e o porquê de cada uma aparece só no fim.
 *
 * O caderno vive no navegador até a entrega, pelo mesmo motivo dos
 * laboratórios de HTML: pesquisa é trabalho de uma tarde, e recarregar sem
 * querer não pode apagá-la.
 *
 * O Buscador é o da AP034 e da AP044 (`paginasDoNavegador.tsx`): a mesma
 * página inicial, a mesma página de resultados, os mesmos operadores. Eram
 * duas caras para o mesmo programa na mesma plataforma, e quem aprendeu a
 * usar as aspas numa trilha não as reconhecia na outra. O que é de cada rede —
 * as perguntas, as oito páginas, o mito — mora no arquivo da pesquisa
 * (`pesquisaDoBug.ts` na AP045, `pesquisaDasLinguagens.ts` na AP052), e quem
 * diz qual abre é a lição, em `pesquisasDasLicoes.ts`. O modelo, a ordem dos
 * resultados e as metas são de `pesquisaEmSites.ts`, um só para as duas.
 */

const INICIO = `https://${BUSCADOR}/`;

const conexaoDe = (pesquisa: Pesquisa, url: string): Conexao => {
  if (url === NOVA_GUIA) return 'interna';
  if (telaDo(pesquisa, url).tipo === 'sem-site') return 'erro';
  return parseAddress(url).secure ? 'segura' : 'nao-segura';
};

type Vista = 'navegador' | 'caderno';

export default function PesquisaWebLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const pesquisa = pesquisaDaLicao(lessonCode);
  const metas = useMemo(() => metasDaPesquisa(pesquisa), [pesquisa]);
  const [c, setC] = useState<Caderno>(CADERNO_VAZIO);
  const [recuperado, setRecuperado] = useState(false);
  const abas = useAbasDoNavegador(INICIO);
  const { url } = abas;
  const campoRef = useRef<HTMLInputElement>(null);
  const [vista, setVista] = useState<Vista>('caderno');
  const [rascunho, setRascunho] = useState<{ paragrafoId: string; pergunta: string; anotacao: string; desmente: boolean } | null>(null);
  const [aviso, setAviso] = useState('');
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);

  /* Volta com o que ficou no navegador, e diz que voltou. */
  useEffect(() => {
    const local = lerRascunho<Caderno>(userId, lessonCode);
    if (local?.conteudo && (local.conteudo.fichas?.length || local.conteudo.recorte?.length || local.conteudo.abertas?.length)) {
      setC({ ...CADERNO_VAZIO, ...local.conteudo });
      setRecuperado(true);
    }
  }, [userId, lessonCode]);
  useRascunhoLocal(userId, lessonCode, c, !pronto);

  const tarefas = metas.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos, feita: m.feita(c),
    andamento: m.andamento?.(c),
    dicas: m.dicas?.(c),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  const tela = useMemo(() => telaDo(pesquisa, url), [pesquisa, url]);
  const pagina = tela.tipo === 'pagina' ? tela.pagina : undefined;

  /* ── Navegação ─────────────────────────────────────────────────────── */

  /*
    Toda ida passa por aqui, venha do resultado, da barra ou de um link: é
    aqui que o caderno anota a busca feita e a página aberta. Voltar e avançar
    não passam — a busca refeita pelo voltar não é uma busca nova.
  */
  const ir: (destino: string, origem: Origem) => void = destino => {
    abas.empilhar(destino);
    setVista('navegador');
    setAviso('');
    const t = telaDo(pesquisa, destino);
    if (t.tipo === 'resultados') setC(x => ({ ...x, buscas: [...x.buscas, t.consulta] }));
    if (t.tipo === 'pagina') {
      setC(x => (x.abertas.includes(t.pagina.id) ? x : { ...x, abertas: [...x.abertas, t.pagina.id] }));
      setRascunho(null);
    }
  };
  const pesquisar = (consulta: string) => { if (consulta.trim()) ir(enderecoDaBusca(consulta), 'pesquisa'); };
  const digitar = (texto: string) => {
    const r = oQueADigitacaoAbre(texto);
    ir(r.url, r.pesquisa ? 'pesquisa' : 'digitado');
  };

  useAtalhosDoNavegador({
    ctrl: { l: () => campoRef.current?.focus() },
    voltar: () => abas.andar(-1),
    avancar: () => abas.andar(1),
    recarregar: () => setAviso('Página recarregada.'),
  });

  /* ── Caderno ───────────────────────────────────────────────────────── */

  const alternarPergunta = (id: string) =>
    setC(x => ({ ...x, recorte: x.recorte.includes(id) ? x.recorte.filter(p => p !== id) : [...x.recorte, id] }));

  const avaliar = (id: string, a: Avaliacao) => {
    setC(x => ({ ...x, avaliacoes: { ...x.avaliacoes, [id]: a } }));
    setAviso(`Avaliação guardada no caderno: ${a === 'confiavel' ? 'confiável' : 'não confiável'}.`);
  };

  const comecarFicha = (paragrafoId: string) => {
    setRascunho({ paragrafoId, pergunta: '', anotacao: '', desmente: false });
    setVista('caderno');
  };

  /*
    A ficha nova nasce no pé do caderno, abaixo das perguntas e da avaliação:
    num notebook ela abria com a escolha da pergunta na beirada da tela e o
    botão de guardar fora dela. Rola até ela e põe o foco na escolha, que é o
    primeiro passo. `scrollIntoView` falta no jsdom, daí o `?.`.
  */
  const fichaNovaRef = useRef<HTMLElement>(null);
  const escolhaRef = useRef<HTMLSelectElement>(null);
  const trechoDoRascunho = rascunho?.paragrafoId;
  useEffect(() => {
    if (!trechoDoRascunho) return;
    fichaNovaRef.current?.scrollIntoView?.({ block: 'nearest' });
    escolhaRef.current?.focus({ preventScroll: true });
  }, [trechoDoRascunho]);

  const problemaDoRascunho = rascunho ? problemaDaAnotacao(pesquisa, rascunho) : null;

  const guardarFicha = () => {
    if (!rascunho) return;
    if (!rascunho.pergunta) { setAviso('Escolha qual pergunta este trecho responde.'); return; }
    if (problemaDoRascunho) { setAviso(problemaDoRascunho); return; }
    const nova: Ficha = {
      id: `f-${Date.now().toString(36)}`,
      paragrafoId: rascunho.paragrafoId,
      pergunta: rascunho.pergunta,
      anotacao: rascunho.anotacao.trim(),
      desmente: rascunho.desmente,
    };
    setC(x => ({ ...x, fichas: [...x.fichas, nova] }));
    setRascunho(null);
    setAviso('Ficha guardada, com a fonte presa a ela.');
  };

  const apagarFicha = (id: string) => {
    setC(x => ({ ...x, fichas: x.fichas.filter(f => f.id !== id) }));
    setAviso('Ficha apagada.');
  };

  const recomecar = () => {
    setC(CADERNO_VAZIO);
    abas.reiniciar();
    setRascunho(null); setAviso(''); setRecuperado(false);
    descartarRascunho(userId, lessonCode);
  };

  const registrar = async () => {
    setErro(''); setGravando(true);
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: metas.length, total_questions: metas.length,
      }, specialtyCode);
      gravados++;
    }
    setGravando(false);
    if (gravados < requirementCodes.length) {
      setErro('Sua pesquisa está feita, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
      return;
    }
    /* As fichas viajam no evento: é dele que o relatório, na lição seguinte,
       as lê — "lição vencida é um evento", e não tabela nova. */
    await logActivity(userId, 'pesquisa_concluida', {
      specialtyCode, lessonCode, fichas: fichasParaEntregar(pesquisa, c), buscas: c.buscas.length,
    });
    descartarRascunho(userId, lessonCode);
    setPronto(true);
  };

  if (pronto) {
    return (
      <div className="card p-6">
        <div className="text-center">
          <FileCheck2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
          <h2 className="text-xl font-bold mb-2">Pesquisa feita!</h2>
          <p style={{ color: 'var(--color-text-muted)' }}>
            As suas fichas estão guardadas, cada uma com a fonte. Na próxima lição
            você escreve o relatório a partir delas.
          </p>
        </div>
        <h3 className="font-bold mt-5 mb-2">Por que cada página era ou não confiável</h3>
        <ul className="space-y-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {pesquisa.paginas.map(p => (
            <li key={p.id}><strong style={{ color: 'var(--color-text)' }}>{p.site}:</strong> {p.pista}</li>
          ))}
        </ul>
        <div className="text-center">
          <Link to={`/especialidade/${specialtyCode}`} className="btn-primary mt-5 inline-flex">
            Voltar para a Trilha
          </Link>
        </div>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {tudoFeito && (
        <>
          {erro && <p style={{ fontSize: 11.5, color: 'var(--color-error)' }}>{erro}</p>}
          <button onClick={registrar} disabled={gravando} className="btn-primary text-sm w-full justify-center">
            {gravando ? 'Guardando…' : 'Entregar a pesquisa'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar a pesquisa
      </button>
    </div>
  );

  /*
    A escolha da ficha oferece as sete perguntas, sempre, com as marcadas em
    cima. Ela oferecia só as marcadas, e quem chegava ao trecho antes de marcar
    — ou tinha marcado outras — abria uma lista com "Escolha…" e nada mais: a
    ficha não se guardava, e o aviso que explicava aparecia longe, no painel de
    tarefas, e sumia. Separar em dois grupos pelo que a pessoa marcou não
    entrega o recorte: o grupo é a escolha dela, e não a certa. Ficha de
    pergunta fora do recorte se guarda e não conta para a tarefa das fichas.
  */
  const perguntasMarcadas = pesquisa.perguntas.filter(p => c.recorte.includes(p.id));
  const perguntasDesmarcadas = pesquisa.perguntas.filter(p => !c.recorte.includes(p.id));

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
      <style>{CSS_DA_JANELA_DO_NAVEGADOR}{CSS_DAS_PAGINAS}{CSS_DO_NAVEGADOR}</style>
      <div className="nav-janela">
        {/* A janela é a do navegador da trilha (`navegador.tsx`); o que é
            desta pesquisa — o botão do caderno — entra como extra. Uma aba
            só: a pesquisa acontece numa, e o caderno ao lado é o que guarda. */}
        <AbasDoNavegador abas={[{ id: abas.aba.id, titulo: tituloDaTela(tela) }]} ativa={abas.aba.id} />
        <BarraDoNavegador
          endereco={url} conexao={conexaoDe(pesquisa, url)} site={parseAddress(url).hostname || url} campoRef={campoRef}
          podeVoltar={abas.podeVoltar} podeAvancar={abas.podeAvancar}
          aoVoltar={() => abas.andar(-1)} aoAvancar={() => abas.andar(1)} aoRecarregar={() => setAviso('Página recarregada.')}
          aoInicio={() => ir(INICIO, 'inicio')}
          aoDigitar={digitar}
          extras={(
            <button type="button" className="pw-caderno-botao" aria-pressed={vista === 'caderno'}
              aria-label={`Caderno (${c.fichas.length})`} title="Caderno de pesquisa"
              onClick={() => setVista(v => (v === 'caderno' ? 'navegador' : 'caderno'))}>
              <NotebookPen className="w-4 h-4" aria-hidden /> <span className="pw-rotulo">Caderno </span>({c.fichas.length})
            </button>
          )} />

        <div className="pw-corpo" data-vista={vista}>
          <main className="rd-pagina pw-navegador" aria-label="Página">
            <TelaDoNavegador pesquisa={pesquisa} tela={tela} ir={ir} pesquisar={pesquisar} comecarFicha={comecarFicha} />
          </main>

          <aside className="pw-caderno" aria-label="Caderno de pesquisa">
            <div className="pw-caderno-topo">
              <strong>Caderno de pesquisa</strong>
              <button type="button" className="pw-icone pw-so-celular" aria-label="Voltar ao navegador" onClick={() => setVista('navegador')}>
                <X className="w-4 h-4" aria-hidden />
              </button>
            </div>
            {recuperado && (
              <p className="pw-recuperado">O seu caderno voltou do jeito que você deixou.</p>
            )}

            <section>
              <h3 className="pw-h3">Perguntas</h3>
              <p className="pw-dica">Antes de buscar: o que a sua pesquisa vai responder?</p>
              {pesquisa.perguntas.map(p => (
                <label key={p.id} className="pw-check">
                  <input type="checkbox" checked={c.recorte.includes(p.id)} onChange={() => alternarPergunta(p.id)} />
                  <span>{p.texto}</span>
                </label>
              ))}
            </section>

            {pagina && (
              <section>
                <h3 className="pw-h3">Esta página</h3>
                <p className="pw-dica">{pagina.site}. É uma fonte confiável?</p>
                <div className="pw-avaliar" role="group" aria-label="Avaliação da fonte">
                  <button type="button" className="pw-botao-sec" aria-pressed={c.avaliacoes[pagina.id] === 'confiavel'}
                    onClick={() => avaliar(pagina.id, 'confiavel')}>Confiável</button>
                  <button type="button" className="pw-botao-sec" aria-pressed={c.avaliacoes[pagina.id] === 'nao-confiavel'}
                    onClick={() => avaliar(pagina.id, 'nao-confiavel')}>Não confiável</button>
                </div>
              </section>
            )}

            {rascunho && (() => {
              const achado = acharParagrafo(pesquisa, rascunho.paragrafoId);
              return (
                <section ref={fichaNovaRef} className="pw-ficha-nova" aria-label="Nova ficha">
                  <h3 className="pw-h3">Nova ficha</h3>
                  <blockquote className="pw-trecho">{achado?.paragrafo.texto}</blockquote>
                  <p className="pw-dica">Fonte: {achado?.pagina.site}</p>
                  <label className="pw-campo">
                    Qual pergunta este trecho responde?
                    <select ref={escolhaRef} value={rascunho.pergunta} onChange={e => setRascunho({ ...rascunho, pergunta: e.target.value })}>
                      <option value="">Escolha…</option>
                      {perguntasMarcadas.length > 0 && (
                        <optgroup label="Perguntas que você marcou">
                          {perguntasMarcadas.map(p => <option key={p.id} value={p.id}>{p.texto}</option>)}
                        </optgroup>
                      )}
                      {perguntasDesmarcadas.length > 0 && (
                        <optgroup label={perguntasMarcadas.length > 0 ? 'As outras perguntas' : 'Perguntas do caderno'}>
                          {perguntasDesmarcadas.map(p => <option key={p.id} value={p.id}>{p.texto}</option>)}
                        </optgroup>
                      )}
                    </select>
                  </label>
                  <label className="pw-campo">
                    Com as suas palavras
                    <textarea rows={3} value={rascunho.anotacao}
                      onChange={e => setRascunho({ ...rascunho, anotacao: e.target.value })} />
                  </label>
                  {rascunho.anotacao.trim() && problemaDoRascunho && <p className="pw-problema">{problemaDoRascunho}</p>}
                  <label className="pw-check">
                    <input type="checkbox" checked={rascunho.desmente} onChange={e => setRascunho({ ...rascunho, desmente: e.target.checked })} />
                    <span>Esta ficha desmente o que outra página afirmou</span>
                  </label>
                  <div className="pw-avaliar">
                    <button type="button" className="pw-botao" onClick={guardarFicha}>Guardar ficha</button>
                    <button type="button" className="pw-botao-sec" onClick={() => setRascunho(null)}>Cancelar</button>
                  </div>
                </section>
              );
            })()}

            <section>
              <h3 className="pw-h3">Fichas ({c.fichas.length})</h3>
              {c.fichas.length === 0 && <p className="pw-dica">Nenhuma ficha ainda. Abra uma página e use "Fazer ficha" ao lado de um trecho.</p>}
              <ul className="pw-fichas">
                {c.fichas.map(f => {
                  const achado = acharParagrafo(pesquisa, f.paragrafoId);
                  return (
                    <li key={f.id} className="pw-ficha">
                      <p className="pw-ficha-pergunta">{umaPerguntaDe(pesquisa, f.pergunta)?.texto}{f.desmente ? ' · desmente' : ''}</p>
                      <p>{f.anotacao}</p>
                      <p className="pw-dica">Fonte: {achado?.pagina.site ?? '—'}</p>
                      <button type="button" className="pw-icone" aria-label={`Apagar a ficha "${f.anotacao.slice(0, 30)}"`} onClick={() => apagarFicha(f.id)}>
                        <Trash2 className="w-4 h-4" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section>
              <h3 className="pw-h3">Páginas avaliadas ({Object.keys(c.avaliacoes).length} de {pesquisa.paginas.length})</h3>
              <ul className="pw-avaliadas">
                {pesquisa.paginas.filter(p => c.avaliacoes[p.id]).map(p => (
                  <li key={p.id}>{p.site}: {c.avaliacoes[p.id] === 'confiavel' ? 'confiável' : 'não confiável'}</li>
                ))}
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </LaboratorioEmTelaCheia>
  );
}

/* ── O que a aba mostra ──────────────────────────────────────────────── */

function TelaDoNavegador({ pesquisa, tela, ir, pesquisar, comecarFicha }: {
  pesquisa: Pesquisa; tela: TelaDaPesquisa; ir: (url: string, origem: Origem) => void; pesquisar: (q: string) => void;
  comecarFicha: (paragrafoId: string) => void;
}) {
  switch (tela.tipo) {
    case 'buscador':
      return <InicioDoBuscador pesquisar={pesquisar} dica={pesquisa.dicaDaBusca} />;
    case 'resultados':
      return <ResultadosDoBuscador consulta={tela.consulta} resultados={resultadosDa(pesquisa, tela.consulta)} ir={ir} pesquisar={pesquisar} />;
    case 'inexistente':
      return <PaginaInexistente host={tela.host} ir={ir} />;
    case 'sem-site':
      return <SemSite host={tela.host} />;
    case 'pagina': {
      const pagina = tela.pagina;
      return (
        <article className="pw-pagina">
          <p className="pw-site">{pagina.site}</p>
          <h1 className="pw-h1">{pagina.titulo}</h1>
          <p className="pw-meta">
            {pagina.autor ?? 'Autor não informado'} · {pagina.data ? `Publicado em ${pagina.data}` : 'Sem data'}
          </p>
          {pagina.paragrafos.map(par => (
            <div key={par.id} className="pw-par">
              <p>{par.texto}</p>
              <button type="button" className="pw-fichar" onClick={() => comecarFicha(par.id)}>
                <BookmarkPlus className="w-3.5 h-3.5" aria-hidden /> Fazer ficha
              </button>
            </div>
          ))}
          <h2 className="pw-h2">Fontes</h2>
          {pagina.fontes.length
            ? <ul className="pw-fontes">{pagina.fontes.map(f => <li key={f}>{f}</li>)}</ul>
            : <p className="pw-meta">Esta página não cita fontes.</p>}
        </article>
      );
    }
  }
}

const CSS_DO_NAVEGADOR = `
.pw-icone {
  display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px;
  background: none; border: none; border-radius: 50%; color: #3C4043; cursor: pointer;
}
.pw-icone:hover { background: #F1F3F4; }
.pw-icone:disabled { color: #9AA0A6; cursor: default; background: none; }
.pw-caderno-botao {
  display: inline-flex; align-items: center; gap: 6px; padding: 6px 10px; white-space: nowrap;
  background: #FFFFFF; color: #202124; border: 1px solid #DADCE0; border-radius: 999px; cursor: pointer;
}
.pw-caderno-botao[aria-pressed="true"] { background: #E8F0FE; border-color: #1A73E8; color: #174EA6; }
.pw-corpo { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) 320px; }
/* A rolagem e o fundo da aba são do .rd-pagina compartilhado. */
.pw-navegador { min-height: 0; }
.pw-caderno {
  overflow-y: auto; background: #F8F9FA; color: #202124; border-left: 1px solid #DADCE0;
  padding: 12px 12px 96px; display: flex; flex-direction: column; gap: 14px;
}
.pw-caderno-topo { display: flex; justify-content: space-between; align-items: center; }
.pw-so-celular { display: none; }
.pw-botao {
  padding: 7px 14px; background: #1A73E8; color: #FFFFFF; border: none; border-radius: 999px; cursor: pointer; font-weight: 500;
}
.pw-botao:hover { background: #1765CC; }
.pw-botao-sec {
  padding: 6px 12px; background: #FFFFFF; color: #202124; border: 1px solid #DADCE0; border-radius: 999px; cursor: pointer;
}
.pw-botao-sec[aria-pressed="true"] { background: #E8F0FE; border-color: #1A73E8; color: #174EA6; font-weight: 600; }
.pw-site { color: #202124; font-size: 12.5px; }
.pw-pagina { max-width: 680px; color: #202124; line-height: 1.6; padding: 16px 20px; }
.pw-h1 { font-size: 24px; font-weight: 700; color: #202124; line-height: 1.25; margin: 4px 0; }
.pw-h2 { font-size: 16px; font-weight: 700; color: #202124; margin-top: 18px; }
.pw-h3 { font-size: 13px; font-weight: 700; color: #202124; margin-bottom: 4px; }
.pw-meta { color: #5F6368; font-size: 13px; margin-bottom: 12px; }
.pw-par { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; margin-bottom: 12px; }
.pw-fichar {
  display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; font-size: 12px;
  background: #FFFFFF; color: #174EA6; border: 1px solid #D2E3FC; border-radius: 999px; cursor: pointer;
}
.pw-fichar:hover { background: #E8F0FE; }
.pw-fontes { list-style: disc; padding-left: 20px; color: #3C4043; font-size: 13.5px; }
.pw-dica { color: #5F6368; font-size: 12.5px; }
.pw-recuperado { background: #E6F4EA; color: #0D652D; padding: 6px 8px; border-radius: 6px; font-size: 12.5px; }
.pw-check { display: flex; align-items: flex-start; gap: 8px; padding: 3px 0; color: #202124; cursor: pointer; }
.pw-check input { margin-top: 3px; }
.pw-avaliar { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.pw-ficha-nova { background: #FFFFFF; border: 1px solid #1A73E8; border-radius: 8px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.pw-trecho { border-left: 3px solid #DADCE0; padding-left: 8px; color: #3C4043; font-size: 13px; }
.pw-campo { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: #3C4043; }
.pw-campo select, .pw-campo textarea {
  padding: 6px 8px; border: 1px solid #DADCE0; border-radius: 6px; background: #FFFFFF; color: #202124; font: inherit;
}
.pw-problema { color: #B3261E; font-size: 12.5px; }
.pw-fichas { display: flex; flex-direction: column; gap: 8px; }
.pw-ficha { position: relative; background: #FFFFFF; border: 1px solid #DADCE0; border-radius: 8px; padding: 8px 36px 8px 10px; font-size: 13px; }
.pw-ficha .pw-icone { position: absolute; top: 4px; right: 4px; }
.pw-ficha-pergunta { font-weight: 600; font-size: 12px; color: #174EA6; }
.pw-avaliadas { font-size: 12.5px; color: #3C4043; list-style: disc; padding-left: 18px; }
@media (max-width: 767px) {
  .pw-corpo { grid-template-columns: minmax(0, 1fr); }
  .pw-corpo[data-vista="caderno"] .pw-navegador { display: none; }
  .pw-corpo[data-vista="navegador"] .pw-caderno { display: none; }
  .pw-caderno { border-left: none; }
  .pw-so-celular { display: inline-flex; }
  /* No celular a barra de endereço é estreita, e o rótulo a espremia até
     não se ler o endereço: fica o ícone e o número, como na AP044. */
  .pw-rotulo { display: none; }
}
`;
