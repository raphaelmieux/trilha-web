import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Folder, Globe, LayoutGrid, Check, FileCheck2, RotateCcw } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import { BlocoDeNotas, BarraDeTarefas, CSS_DO_BLOCO_DE_NOTAS, type ProgramaNaBarra } from './blocoDeNotas';
import { CSS_WINDOWS, BarraDeTitulo } from './windows';
import { BarraDeEndereco, CabecalhosDaLista, LinhaDeArquivo, MenuFlutuante, PainelDeNavegacao } from './explorer';
import { AbasDoNavegador, BarraDoNavegador, CSS_DA_JANELA_DO_NAVEGADOR } from './navegador';
import { AREA, DOCUMENTOS, type No } from './arquivos';
import { useAgendar } from '../hooks/useAgendar';
import {
  COMPUTADOR_INICIAL, METAS_DA_PAGINA,
  abrirNoNavegador, ehPagina, enderecoDoArquivo, nomeNaPasta, recarregar, salvar,
  type ComputadorDaPagina,
} from './paginaNoBlocoDeNotas';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * AP063 requisito 3 — a página escrita só no Bloco de Notas e aberta no
 * navegador.
 *
 * Três programas na barra de tarefas, como no computador do clube: o Bloco de
 * Notas para escrever, o Explorador de Arquivos para achar o arquivo salvo, e
 * o navegador para ver a página. Nenhum deles ajuda a escrever: não há cor no
 * código, nem tag que se fecha sozinha. É o que o requisito pede, e é por isso.
 *
 * As peças de cada programa são as da casa — `blocoDeNotas.tsx`,
 * `explorer.tsx`, `navegador.tsx` —, e o que é do exercício mora em
 * `paginaNoBlocoDeNotas.ts`: a pasta, a regra do navegador e as tarefas.
 */

type Programa = 'bloco' | 'explorador' | 'navegador';

const PROGRAMAS: ProgramaNaBarra<Programa>[] = [
  { id: 'bloco', nome: 'Bloco de Notas', icone: FileText },
  { id: 'explorador', nome: 'Explorador de Arquivos', icone: Folder },
  { id: 'navegador', nome: 'Navegador', icone: Globe },
];

/* As duas raízes que o painel de navegação mostra. A Área de Trabalho está
   vazia: o Bloco de Notas salva em Documentos, que é a pasta que ele propõe. */
const RAIZES: No[] = [
  { id: AREA, nome: 'Área de Trabalho', tipo: 'pasta', paiId: null, tamanhoKb: 0, modificadoEm: 0 },
  { id: DOCUMENTOS, nome: 'Documentos', tipo: 'pasta', paiId: null, tamanhoKb: 0, modificadoEm: 0 },
];

const nada = () => undefined;

/** O título que a aba do navegador mostra: o <title> da página, ou o nome do arquivo. */
function tituloDaAba(nome: string, html: string): string {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const t = m?.[1].replace(/\s+/g, ' ').trim();
  return t || nome;
}

export default function PaginaNoBlocoDeNotasLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [c, setC] = useState<ComputadorDaPagina>(COMPUTADOR_INICIAL);
  const [programa, setPrograma] = useState<Programa>('bloco');
  /* O arquivo aberto no Bloco de Notas, pelo nome; `null` é o "Sem título". */
  const [abertoNome, setAbertoNome] = useState<string | null>(null);
  /* Novo documento remonta o editor, para o rascunho sem título começar vazio. */
  const [documentoNovo, setDocumentoNovo] = useState(0);
  const [pastaAtual, setPastaAtual] = useState(DOCUMENTOS);
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [extensoes, setExtensoes] = useState(false);
  const [menuExibir, setMenuExibir] = useState<{ x: number; y: number } | null>(null);
  const [aviso, setAvisoAgora] = useState('');
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);
  const agendar = useAgendar();

  const setAviso = (texto: string) => {
    setAvisoAgora(texto);
    if (texto) agendar(() => setAvisoAgora(''), 9000);
  };

  const aberto = abertoNome ? c.documentos.find(a => a.nome === abertoNome) ?? null : null;

  const tarefas = METAS_DA_PAGINA.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe(c) || undefined, onde: m.onde, passos: m.passos,
    feita: m.feita(c), andamento: m.andamento?.(c),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  /* ── O navegador: F5 e Ctrl+R recarregam, como em todo navegador ─────── */
  useEffect(() => {
    if (programa !== 'navegador') return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r')) {
        e.preventDefault();
        setC(x => recarregar(x));
      }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [programa]);

  const agora = () => Date.now();

  const aoSalvarComo = (nome: string, conteudo: string) => {
    setC(x => salvar(x, nome, conteudo, agora()));
    setAbertoNome(nome);
    setAviso(ehPagina(nome)
      ? `Salvo como ${nome}, na pasta Documentos. Abra pelo Explorador para ver no navegador.`
      : `Salvo como ${nome}, na pasta Documentos.`);
  };

  const aoSalvar = (nome: string, conteudo: string) => {
    setC(x => salvar(x, nome, conteudo, agora()));
    if (c.navegador?.nome === nome) setAviso('Salvo. O navegador continua mostrando o que leu quando abriu: aperte F5 lá para ver a mudança.');
  };

  const abrirNoExplorador = (n: No) => {
    if (n.tipo === 'pasta') { setPastaAtual(n.id); setEscolhido(null); return; }
    if (ehPagina(n.nome)) {
      setC(x => abrirNoNavegador(x, n.nome));
      setPrograma('navegador');
      return;
    }
    if (/\.txt$/i.test(n.nome)) {
      setAbertoNome(n.nome);
      setPrograma('bloco');
      return;
    }
    setAviso(`O Windows não sabe com que aplicativo abrir ${n.nome}: o nome não termina numa extensão conhecida.`);
  };

  const recomecar = () => {
    setC(COMPUTADOR_INICIAL);
    setAbertoNome(null); setDocumentoNovo(k => k + 1);
    setPrograma('bloco'); setPastaAtual(DOCUMENTOS); setEscolhido(null);
    setExtensoes(false); setMenuExibir(null); setAvisoAgora('');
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
        attempts: 1, correct_count: METAS_DA_PAGINA.length, total_questions: METAS_DA_PAGINA.length,
      }, specialtyCode);
      gravados++;
    }
    setGravando(false);
    if (gravados < requirementCodes.length) {
      setErro('Você escreveu a página, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
      return;
    }
    await logActivity(userId, 'site_lab_completed', {
      specialtyCode, lessonCode, arquivo: c.navegador?.nome ?? '',
    });
    setPronto(true);
  };

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <FileCheck2 className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Página no ar, no seu computador!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Escrita letra por letra no Bloco de Notas, salva como .html e aberta no
          navegador. Para mostrar ao examinador, faça o mesmo caminho: o arquivo,
          os dois cliques, a página.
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
            {gravando ? 'Guardando…' : 'Entregar a página'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar do zero
      </button>
    </div>
  );

  /* ── O Explorador: a pasta como nós, para as peças de `explorer.tsx` ──── */
  const itens: No[] = pastaAtual === DOCUMENTOS
    ? [...c.documentos]
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map(a => ({
        id: `doc:${a.nome}`, nome: a.nome, tipo: 'arquivo' as const, paiId: DOCUMENTOS,
        tamanhoKb: Math.max(1, Math.ceil(new Blob([a.conteudo]).size / 1024)), modificadoEm: a.salvoEm,
      }))
    : [];
  const arvore = [...RAIZES, ...itens];
  const raizAtual = RAIZES.find(r => r.id === pastaAtual) ?? RAIZES[1];

  const naoFazParte = (o: string) => setAviso(`${o} existe no Windows de verdade, mas não faz parte deste exercício.`);

  const explorador = (
    <div className="win-janela cheia win" style={{ flex: 1, minHeight: 0 }}>
      <BarraDeTitulo
        icone={<Folder className="w-4 h-4" style={{ color: '#E6B14C' }} />}
        nome={raizAtual.nome}
        aoAvisar={naoFazParte}
      />
      <div className="win-barra">
        <button
          type="button" className="win-cmd" title="Exibir" aria-haspopup="menu" aria-expanded={!!menuExibir}
          onClick={e => {
            const r = e.currentTarget.getBoundingClientRect();
            setMenuExibir(m => (m ? null : { x: r.left, y: r.bottom + 4 }));
          }}
        >
          <LayoutGrid className="w-4 h-4" aria-hidden />
          <span className="win-rotulo">Exibir</span>
        </button>
      </div>
      {menuExibir && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onPointerDown={() => setMenuExibir(null)} />
          <MenuFlutuante x={menuExibir.x} y={menuExibir.y} altura={60}>
            <button
              type="button" role="menuitemcheckbox" aria-checked={extensoes}
              onClick={() => { setExtensoes(v => !v); setMenuExibir(null); }}
            >
              <span style={{ width: 16, display: 'inline-flex' }}>{extensoes && <Check className="w-3.5 h-3.5" />}</span>
              Extensões de nomes de arquivos
            </button>
          </MenuFlutuante>
        </>
      )}
      <BarraDeEndereco
        caminho={[raizAtual]}
        podeVoltar={false} podeAvancar={false} paiId={null}
        aoVoltar={nada} aoAvancar={nada}
        aoIr={id => { setPastaAtual(id); setEscolhido(null); }}
        aoAvisar={naoFazParte}
      />
      <div className="win-corpo">
        <PainelDeNavegacao
          arvore={RAIZES} expandidas={new Set()} pastaAtual={pastaAtual}
          alvoSolto={null} arrastando={null}
          aoIr={id => { setPastaAtual(id); setEscolhido(null); }}
          aoAlternar={nada} aoPassarArrastando={nada} aoSoltar={nada}
        />
        <div className="win-lista">
          <CabecalhosDaLista coluna="nome" crescente aoOrdenar={nada} />
          <div style={{ flex: 1, overflow: 'auto' }} onClick={e => { if (e.target === e.currentTarget) setEscolhido(null); }}>
            {itens.length === 0 && (
              <p style={{ padding: 16, fontSize: 12.5, color: '#767676' }}>Esta pasta está vazia.</p>
            )}
            {itens.map(n => (
              <LinhaDeArquivo
                key={n.id} n={n} arvore={arvore}
                escolhido={escolhido === n.id} recebendo={false} arrastando={null}
                nomeVisivel={nomeNaPasta(n.nome, extensoes)}
                aoSelecionar={() => setEscolhido(n.id)}
                aoAbrir={() => abrirNoExplorador(n)}
                aoMenu={e => { e.preventDefault(); setEscolhido(n.id); }}
                aoArrastar={nada} aoPassarArrastando={nada} aoSoltar={nada}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="win-status">
        <span>{itens.length} {itens.length === 1 ? 'item' : 'itens'}</span>
      </div>
    </div>
  );

  const nav = c.navegador;
  const navegador = (
    <div className="nav-janela" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <AbasDoNavegador
        abas={[{ id: 'aba', titulo: nav ? tituloDaAba(nav.nome, nav.mostrado) : 'Nova guia' }]}
        ativa="aba"
      />
      <BarraDoNavegador
        endereco={nav ? enderecoDoArquivo(nav.nome) : ''}
        conexao="interna"
        aoRecarregar={() => setC(x => recarregar(x))}
      />
      {nav
        ? (
          /* Sem allow-scripts: a página é estática, e o que a pessoa escreveu
             não roda dentro da plataforma. */
          <iframe
            title={`Página ${nav.nome}`} sandbox="" srcDoc={nav.mostrado}
            style={{ flex: 1, minHeight: 0, width: '100%', border: 'none', background: '#FFFFFF' }}
          />
        )
        : (
          <div style={{ flex: 1, display: 'grid', placeItems: 'center', background: '#FFFFFF', color: '#5F6368', fontSize: 13, padding: 16, textAlign: 'center' }}>
            Nenhuma página aberta. No Explorador, dois cliques num arquivo .html abrem a página aqui.
          </div>
        )}
    </div>
  );

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="bloco-de-notas"
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
      rodape={30}
    >
      <style>{CSS_WINDOWS}</style>
      <style>{CSS_DO_BLOCO_DE_NOTAS}</style>
      <style>{CSS_DA_JANELA_DO_NAVEGADOR}</style>
      <div className="bn-area">
        <div className="bn-palco">
          {programa === 'bloco' && (
            <BlocoDeNotas
              key={`${documentoNovo}`}
              aberto={aberto ? { nome: aberto.nome, conteudo: aberto.conteudo } : null}
              naPasta={c.documentos.map(a => ({ nome: a.nome, conteudo: a.conteudo }))}
              pasta="Documentos"
              aoAbrir={nome => setAbertoNome(nome)}
              aoSalvar={aoSalvar}
              aoSalvarComo={aoSalvarComo}
              aoNovo={() => { setAbertoNome(null); setDocumentoNovo(k => k + 1); }}
            />
          )}
          {programa === 'explorador' && explorador}
          {programa === 'navegador' && navegador}
        </div>
        <BarraDeTarefas programas={PROGRAMAS} atual={programa} aoTrocar={setPrograma} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}
