import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutTemplate, Copy, Trash2, Plus, ChevronUp, ChevronDown, Image as ImageIcon,
  Replace, FileCheck2, RotateCcw, Play, MonitorPlay, Square as SquareIcon, Type,
} from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import { useDesfazerDaApresentacao, useTeclasDeDesfazer } from './desfazerDaApresentacao';
import {
  CSS_POWERPOINT, BarraDeTituloDoPowerPoint, GuiasDoPowerPoint, ReguaDoPowerPoint,
  GrupoDoPowerPoint, BotaoDoPowerPoint, MenuDoPowerPoint, ItemDeMenuDoPowerPoint,
  FolhaDoSlide, TiraDeSlides, TelaDeApresentacao, DialogoDoPowerPoint,
} from './powerpoint';
import {
  NOMES_DOS_LAYOUTS, imagemInserida, slideNovo, vazio,
  type Apresentacao, type Imagem, type Slide, type Layout,
} from './apresentacao';
import {
  APRESENTACAO_INICIAL, CAPTURAS, METAS_DA_APRESENTACAO, PIXELS_DA_CAPTURA,
  impressaoDaApresentacao, telaDoArquivo, type ContextoDaApresentacao,
} from './apresentacaoDeFerramentas';
import { TelaDaCaptura } from './telasDeFerramentas';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity,
  registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * AP063 requisito 2 — a função do VS Code e a do Figma, numa apresentação.
 *
 * O PowerPoint é o de `powerpoint.tsx`, o mesmo da AP044 e da CC-ES011; o que
 * esta lição cobra mora em `apresentacaoDeFerramentas.ts`, e as capturas
 * desenhadas em `telasDeFerramentas.tsx`.
 *
 * ── A imagem se escolhe e se troca como no programa ──────────────────────
 * Clicar na imagem do slide a escolhe, e aí Delete a apaga e Alterar Imagem a
 * troca. É o gesto de quem errou de captura, e ele precisa existir: sem ele, a
 * única saída de uma imagem errada seria Recomeçar, que joga fora o resto.
 *
 * ── Apresentar é ir do primeiro ao último ────────────────────────────────
 * A tarefa de apresentar conta a passagem que começou no primeiro slide e
 * chegou ao último sem pular nenhum, e guarda o retrato do que foi mostrado.
 * Mexer depois desfaz a tarefa, pela razão escrita nas metas.
 */

const USAVEIS = ['Página Inicial', 'Inserir', 'Apresentação de Slides'];
const ARQUIVO = 'Ferramentas de um site';

export default function ApresentacaoDeFerramentasLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [ap, setAp] = useState<Apresentacao>(APRESENTACAO_INICIAL);
  const [apresentada, setApresentada] = useState<string | null>(null);
  const [guia, setGuia] = useState('Página Inicial');
  const [atual, setAtual] = useState(0);
  const [tela, setTela] = useState<'normal' | 'telao'>('normal');
  /* Os slides vistos na passagem de agora, e de onde ela começou. */
  const [passagem, setPassagem] = useState<{ inicio: number; vistos: number[] } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [dialogo, setDialogo] = useState<{ trocar: string | null; arquivo: string | null } | null>(null);
  const [aviso, setAviso] = useState('');
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);

  const slide = ap.slides[Math.min(atual, ap.slides.length - 1)];
  const historico = useDesfazerDaApresentacao(ap, setAp);
  useTeclasDeDesfazer(historico, tela === 'normal' && !dialogo);

  const ctx: ContextoDaApresentacao = { ap, apresentada };
  const tarefas = METAS_DA_APRESENTACAO.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe(ctx), onde: m.onde, passos: m.passos,
    andamento: m.andamento?.(ctx), dicas: m.dicas?.(ctx), feita: m.feita(ctx),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  const fecharMenu = () => setMenu(null);
  const abrir = (id: string) => setMenu(m => (m === id ? null : id));
  const avisar = (recado: string) => { fecharMenu(); setAviso(recado); };
  const naoFazParte = (nome: string) =>
    avisar(`${nome} existe no PowerPoint de verdade, e está aqui para a faixa ficar igual — mas não faz parte deste exercício.`);

  const mudarSlide = (id: string, m: Partial<Slide>) =>
    setAp(a => ({ ...a, slides: a.slides.map(s => (s.id === id ? { ...s, ...m } : s)) }));

  const irPara = (i: number) => { setAtual(i); setEscolhida(null); fecharMenu(); };

  /* ── A apresentação em tela cheia ────────────────────────────────────── */

  const comecar = (de: number) => {
    fecharMenu();
    setEscolhida(null);
    setAtual(de);
    setPassagem({ inicio: de, vistos: [de] });
    setTela('telao');
  };

  /*
    A passagem que começou no primeiro slide e viu todos fecha a tarefa, com o
    retrato do que foi visto. Conferido a cada slide que aparece, e não só na
    saída: quem chega ao último e aperta Esc também apresentou tudo.
  */
  useEffect(() => {
    if (tela !== 'telao' || !passagem || passagem.inicio !== 0) return;
    if (ap.slides.every((_, i) => passagem.vistos.includes(i))) {
      setApresentada(impressaoDaApresentacao(ap));
    }
  }, [tela, passagem, ap]);

  const avancar = () => {
    if (atual + 1 >= ap.slides.length) { setTela('normal'); setPassagem(null); return; }
    const proximo = atual + 1;
    setAtual(proximo);
    setPassagem(p => (p ? { ...p, vistos: [...new Set([...p.vistos, proximo])] } : p));
  };
  const voltar = () => setAtual(a => Math.max(0, a - 1));
  const sair = () => { setTela('normal'); setPassagem(null); };

  /*
    F5 do começo e Shift+F5 do slide atual, como no PowerPoint. No navegador
    F5 recarregaria a página e apagaria a apresentação inteira: a tecla é
    parada e faz o que faz no programa.
  */
  useEffect(() => {
    const aoTeclar = (ev: KeyboardEvent) => {
      if (ev.key === 'F5') {
        ev.preventDefault();
        if (!dialogo) comecar(ev.shiftKey ? atual : 0);
        return;
      }
      if (tela !== 'telao') return;
      if (ev.key === 'Escape') sair();
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(ev.key)) { ev.preventDefault(); avancar(); }
      if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(ev.key)) { ev.preventDefault(); voltar(); }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  });

  /* ── Slides ──────────────────────────────────────────────────────────── */

  const criarSlide = (layout: Layout) => {
    fecharMenu();
    const novo = slideNovo(`n${Date.now()}`, layout);
    setAp(a => ({ ...a, slides: [...a.slides.slice(0, atual + 1), novo, ...a.slides.slice(atual + 1)] }));
    setAtual(atual + 1);
    setEscolhida(null);
    setAviso('Slide criado. Clique no título para escrever nele.');
  };

  const duplicarSlide = () => {
    fecharMenu();
    setAp(a => ({
      ...a,
      slides: [...a.slides.slice(0, atual + 1), {
        ...slide, id: `d${Date.now()}`, imagens: slide.imagens.map((i, k) => ({ ...i, id: `${i.id}-c${Date.now()}${k}` })),
      }, ...a.slides.slice(atual + 1)],
    }));
    setAtual(atual + 1);
    setAviso('Slide duplicado, com o título, o texto e as imagens.');
  };

  const excluirSlide = () => {
    fecharMenu();
    if (ap.slides.length <= 1) { setAviso('Uma apresentação precisa de pelo menos um slide.'); return; }
    setAp(a => ({ ...a, slides: a.slides.filter((_, i) => i !== atual) }));
    setAtual(Math.max(0, atual - 1));
    setEscolhida(null);
    setAviso('Slide excluído.');
  };

  const mover = (delta: number) => {
    fecharMenu();
    const destino = atual + delta;
    if (destino < 0 || destino >= ap.slides.length) return;
    setAp(a => {
      const s = [...a.slides];
      const [levado] = s.splice(atual, 1);
      s.splice(destino, 0, levado);
      return { ...a, slides: s };
    });
    setAtual(destino);
  };

  const trocarLayout = (l: Layout) => {
    fecharMenu();
    mudarSlide(slide.id, { layout: l });
    setAviso(`Layout trocado para ${NOMES_DOS_LAYOUTS[l]}.`);
  };

  /* ── Imagens ─────────────────────────────────────────────────────────── */

  const abrirImagens = (trocar: string | null) => {
    fecharMenu();
    setDialogo({ trocar, arquivo: null });
  };

  /* Dois cliques na miniatura inserem de uma vez, como na caixa do Windows. */
  const inserir = (arquivo = dialogo?.arquivo) => {
    if (!dialogo || !arquivo) return;
    const [px, py] = PIXELS_DA_CAPTURA;
    const nova = imagemInserida(`img${Date.now()}`, arquivo, px, py, 70);
    if (dialogo.trocar) {
      const alvo = dialogo.trocar;
      mudarSlide(slide.id, { imagens: slide.imagens.map(i => (i.id === alvo ? { ...nova, id: i.id, largura: i.largura } : i)) });
      setAviso('Imagem trocada. Ela ficou no mesmo lugar e no mesmo tamanho da anterior.');
    } else {
      mudarSlide(slide.id, { imagens: [...slide.imagens, nova] });
      setAviso('Imagem inserida.');
    }
    setDialogo(null);
    setEscolhida(null);
  };

  const excluirImagem = (id: string) => {
    mudarSlide(slide.id, { imagens: slide.imagens.filter(i => i.id !== id) });
    setEscolhida(null);
    setAviso('Imagem excluída do slide.');
  };

  /* ── Entregar ────────────────────────────────────────────────────────── */

  const recomecar = () => {
    setAp(APRESENTACAO_INICIAL);
    setApresentada(null);
    setAtual(0);
    setGuia('Página Inicial');
    setTela('normal');
    setEscolhida(null);
    setDialogo(null);
    fecharMenu();
    setAviso('');
  };

  const registrar = async () => {
    setErro('');
    setGravando(true);
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) {
      await ensureEnrollment(userId, specId);
      await updateEnrollmentActivity(userId, specId);
    }
    await registrarConclusaoDeLicao(userId, lessonCode);
    let gravados = 0;
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (!reqId) continue;
      await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: METAS_DA_APRESENTACAO.length, total_questions: METAS_DA_APRESENTACAO.length,
      }, specialtyCode);
      gravados++;
    }
    setGravando(false);
    if (gravados < requirementCodes.length) {
      setErro('Você montou a apresentação, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
      return;
    }
    await logActivity(userId, 'apresentacao_concluida', {
      specialtyCode, lessonCode, metas: METAS_DA_APRESENTACAO.length,
      slides: ap.slides.map(s => s.titulo),
    });
    setPronto(true);
  };

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <FileCheck2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Apresentação entregue!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Um slide para cada ferramenta, com a tela de cada uma e a função dita em
          frases suas. No módulo 4 você escreve uma página — e aí vai saber por que
          o VS Code ajuda tanto.
        </p>
        <Link to={`/especialidade/${specialtyCode}`} className="btn-primary mt-4 inline-flex">
          Voltar para a Trilha
        </Link>
      </div>
    );
  }

  const acoes = (
    <div className="flex flex-col gap-2">
      {tudoFeito && (
        <>
          {erro && <p style={{ fontSize: 11.5, color: 'var(--color-error)' }}>{erro}</p>}
          <button onClick={registrar} disabled={gravando} className="btn-primary text-sm w-full justify-center">
            {gravando ? 'Guardando…' : 'Entregar a apresentação'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar a apresentação
      </button>
    </div>
  );

  /** A captura desenhada; fora da pasta, o retângulo cinza de sempre. */
  const desenhoDe = (img: Imagem) => {
    const t = telaDoArquivo(img.legenda);
    return t ? <TelaDaCaptura tela={t} nome={img.legenda} /> : null;
  };

  /*
    No palco, a imagem se escolhe. Ela vira um botão por cima do desenho, e é
    nele que o Delete se ouve: ouvido na janela, ele brigaria com o Delete da
    tira de miniaturas, que apaga o slide.
  */
  const imagemNoPalco = (img: Imagem, mini: boolean) => {
    const desenho = desenhoDe(img);
    if (mini || !desenho) return desenho;
    const ativa = escolhida === img.id;
    return (
      <button
        type="button"
        aria-label={`Imagem ${img.legenda}${ativa ? ', selecionada' : ''}`}
        aria-pressed={ativa}
        onClick={ev => { ev.stopPropagation(); setEscolhida(ativa ? null : img.id); fecharMenu(); }}
        onKeyDown={ev => {
          if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); excluirImagem(img.id); }
        }}
        style={{
          display: 'block', width: '100%', padding: 0, border: 0, background: 'transparent', cursor: 'pointer',
          outline: ativa ? '2px solid #B7472A' : 'none', outlineOffset: 2,
        }}
      >
        {desenho}
      </button>
    );
  };

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="powerpoint"
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
      rodape={26}
    >
      <style>{CSS_POWERPOINT}</style>

      <div className="pp-janela" onClick={() => { fecharMenu(); setEscolhida(null); }}>
        <BarraDeTituloDoPowerPoint
          arquivo={ARQUIVO} aoAvisar={avisar} aoNaoFazParte={naoFazParte}
          aoDesfazer={historico.desfazer} aoRefazer={historico.refazer}
        />

        {tela === 'normal' && (
          <>
            <GuiasDoPowerPoint
              atual={guia} usaveis={USAVEIS}
              aoTrocar={nome => { setGuia(nome); fecharMenu(); }}
              aoNaoFazParte={naoFazParte}
            />

            <div className="pp-faixa" style={{ overflowX: menu ? 'visible' : 'auto' }}
              onClick={ev => ev.stopPropagation()}>
              {guia === 'Página Inicial' && (
                <>
                  <GrupoDoPowerPoint nome="Slides">
                    <div style={{ position: 'relative' }}>
                      <BotaoDoPowerPoint dica="Novo Slide" rotulo="Novo Slide" empilhado aoClicar={() => abrir('novo')}>
                        <Plus className="w-5 h-5" />
                      </BotaoDoPowerPoint>
                      <MenuDoPowerPoint aberto={menu === 'novo'}>
                        {(Object.keys(NOMES_DOS_LAYOUTS) as Layout[]).map(l => (
                          <ItemDeMenuDoPowerPoint key={l} aoClicar={() => criarSlide(l)}>{NOMES_DOS_LAYOUTS[l]}</ItemDeMenuDoPowerPoint>
                        ))}
                      </MenuDoPowerPoint>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <BotaoDoPowerPoint dica="Layout" rotulo="Layout" empilhado aoClicar={() => abrir('layout')}>
                        <LayoutTemplate className="w-5 h-5" />
                      </BotaoDoPowerPoint>
                      <MenuDoPowerPoint aberto={menu === 'layout'}>
                        {(Object.keys(NOMES_DOS_LAYOUTS) as Layout[]).map(l => (
                          <ItemDeMenuDoPowerPoint key={l} ativo={slide.layout === l} aoClicar={() => trocarLayout(l)}>
                            {NOMES_DOS_LAYOUTS[l]}
                          </ItemDeMenuDoPowerPoint>
                        ))}
                      </MenuDoPowerPoint>
                    </div>
                    <BotaoDoPowerPoint dica="Duplicar Slide" aoClicar={duplicarSlide}><Copy className="w-4 h-4" /></BotaoDoPowerPoint>
                    <BotaoDoPowerPoint dica="Excluir Slide" aoClicar={excluirSlide}><Trash2 className="w-4 h-4" /></BotaoDoPowerPoint>
                    <BotaoDoPowerPoint dica="Mover Slide para Cima" aoClicar={() => mover(-1)}><ChevronUp className="w-4 h-4" /></BotaoDoPowerPoint>
                    <BotaoDoPowerPoint dica="Mover Slide para Baixo" aoClicar={() => mover(1)}><ChevronDown className="w-4 h-4" /></BotaoDoPowerPoint>
                  </GrupoDoPowerPoint>
                  <GrupoDoPowerPoint nome="Fonte">
                    <BotaoDoPowerPoint dica="Fonte" aoClicar={() => naoFazParte('A caixa de fonte')}><Type className="w-4 h-4" /></BotaoDoPowerPoint>
                  </GrupoDoPowerPoint>
                  <GrupoDoPowerPoint nome="Imagem">
                    <BotaoDoPowerPoint dica="Alterar Imagem" rotulo="Alterar" empilhado
                      aoClicar={() => (escolhida
                        ? abrirImagens(escolhida)
                        : avisar('Clique primeiro na imagem do slide que você quer trocar.'))}>
                      <Replace className="w-5 h-5" />
                    </BotaoDoPowerPoint>
                    <BotaoDoPowerPoint dica="Excluir Imagem (Delete)" aoClicar={() => (escolhida
                      ? excluirImagem(escolhida)
                      : avisar('Clique primeiro na imagem do slide que você quer excluir.'))}>
                      <Trash2 className="w-4 h-4" />
                    </BotaoDoPowerPoint>
                  </GrupoDoPowerPoint>
                </>
              )}

              {guia === 'Inserir' && (
                <GrupoDoPowerPoint nome="Imagens">
                  <BotaoDoPowerPoint dica="Imagens" rotulo="Imagens" empilhado aoClicar={() => abrirImagens(null)}>
                    <ImageIcon className="w-5 h-5" />
                  </BotaoDoPowerPoint>
                  <BotaoDoPowerPoint dica="Formas" aoClicar={() => naoFazParte('Formas')}><SquareIcon className="w-4 h-4" /></BotaoDoPowerPoint>
                </GrupoDoPowerPoint>
              )}

              {guia === 'Apresentação de Slides' && (
                <GrupoDoPowerPoint nome="Iniciar Apresentação de Slides">
                  <BotaoDoPowerPoint dica="Do Começo (F5)" rotulo="Do Começo" empilhado aoClicar={() => comecar(0)}>
                    <Play className="w-5 h-5" />
                  </BotaoDoPowerPoint>
                  <BotaoDoPowerPoint dica="Do Slide Atual (Shift+F5)" rotulo="Do Slide Atual" empilhado aoClicar={() => comecar(atual)}>
                    <MonitorPlay className="w-5 h-5" />
                  </BotaoDoPowerPoint>
                </GrupoDoPowerPoint>
              )}
            </div>

            <div className="pp-corpo">
              <TiraDeSlides
                total={ap.slides.length} atual={atual}
                aoIr={irPara}
                rotuloDe={i => `Slide ${i + 1}${ap.slides[i].titulo ? `: ${ap.slides[i].titulo}` : ' (vazio)'}`}
                desenhar={i => (
                  <FolhaDoSlide slide={ap.slides[i]} mestre={ap.mestre} mini desenharImagem={img => desenhoDe(img)} />
                )}
                acoes={{
                  novo: () => criarSlide('titulo-conteudo'), duplicar: duplicarSlide,
                  excluir: excluirSlide, mover,
                }}
              />

              <div className="pp-palco" onClick={ev => { ev.stopPropagation(); setEscolhida(null); }}>
                <div style={{ width: '100%', maxWidth: 620 }}>
                  <FolhaDoSlide
                    slide={slide} mestre={ap.mestre}
                    rotuloDoTitulo={`Título do slide ${atual + 1}`}
                    aoEscreverNoTitulo={titulo => mudarSlide(slide.id, { titulo })}
                    rotuloDoCorpo={`Texto do slide ${atual + 1}`}
                    aoEscreverNoCorpo={topicos => mudarSlide(slide.id, { topicos })}
                    desenharImagem={imagemNoPalco}
                  />
                  <p style={{ fontSize: 11, color: '#605E5C', marginTop: 6 }}>
                    Layout: {NOMES_DOS_LAYOUTS[slide.layout]}
                    {vazio(slide) && ' — este slide está vazio'}
                    {escolhida && ' — imagem selecionada: Delete apaga, Alterar troca'}
                  </p>
                </div>
              </div>
            </div>

            <ReguaDoPowerPoint atual={atual + 1} total={ap.slides.length} aoAvisar={avisar} />
          </>
        )}

        {tela === 'telao' && (
          <TelaDeApresentacao
            slide={slide} mestre={ap.mestre} numero={atual + 1} total={ap.slides.length}
            luz={false} apresentador={false}
            aoAvancar={avancar} aoVoltar={voltar} aoSair={sair}
            desenharImagem={img => desenhoDe(img)}
          />
        )}

        {dialogo && (
          <DialogoDoPowerPoint
            titulo={dialogo.trocar ? 'Alterar Imagem' : 'Inserir Imagem'}
            confirmar={dialogo.trocar ? 'Alterar' : 'Inserir'}
            podeConfirmar={!!dialogo.arquivo}
            aoConfirmar={() => inserir()}
            aoFechar={() => setDialogo(null)}
          >
            <p style={{ color: '#605E5C' }}>Este Computador › Imagens</p>
            <div role="listbox" aria-label="Arquivos da pasta Imagens"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10, maxHeight: 340, overflowY: 'auto' }}>
              {CAPTURAS.map(c => {
                const marcada = dialogo.arquivo === c.arquivo;
                return (
                  <button
                    key={c.arquivo} type="button" role="option" aria-selected={marcada}
                    onClick={() => setDialogo({ ...dialogo, arquivo: c.arquivo })}
                    onDoubleClick={() => inserir(c.arquivo)}
                    style={{
                      display: 'flex', flexDirection: 'column', gap: 4, padding: 6, textAlign: 'left',
                      border: marcada ? '2px solid #B7472A' : '1px solid #C8C6C4',
                      background: marcada ? '#FCE9E5' : '#FFFFFF', borderRadius: 2,
                    }}
                  >
                    <TelaDaCaptura tela={c.tela} nome={c.arquivo} />
                    <span style={{ fontSize: 11, color: '#323130', wordBreak: 'break-word' }}>{c.arquivo}</span>
                  </button>
                );
              })}
            </div>
          </DialogoDoPowerPoint>
        )}
      </div>
    </LaboratorioEmTelaCheia>
  );
}
