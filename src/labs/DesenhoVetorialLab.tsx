import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PenTool, RotateCcw } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import { CSS_DO_EDITOR_DE_DESIGN, EditorDeDesign } from './editorDeDesign';
import { achatarObjetos, comCaixaRefeita, type Arte, type Caminho, type Grupo, type Prancha, type Referencia } from './design';
import { svgDaPrancha } from './svg';
import { contornoDoRetangulo, escalar, transladar } from './vetor';
import { DESENHOS, ID_DA_FOTO, ID_DO_RASTREIO, coresDoRastreio, type TipoDeDesenhoDoLaboratorio } from './desenhosDaHm079';
import { PROJETO_VETORIAL } from './projetoVetorialDaHm090';
import { OPCOES_PADRAO, rastrear, type OpcoesDoRastreio } from './rastreadorDeBitmap';
import { JanelaDoRastreador } from './JanelaDoRastreador';
import { lerFotoNoNavegador, type FotoLida } from './fotoDoRastreio';
import { downloadBlob } from '../lib/imageTools';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { useMontado } from '../hooks/useMontado';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio } from './tipos';

/*
 * HM079 requisito 9 — um desenho por laboratório, no editor de design.
 *
 * Os seis desenhos são o mesmo programa e a mesma moldura; o que muda é a
 * prancha de partida e o que as tarefas conferem, que moram em
 * `desenhosDaHm079.ts`. Um componente por desenho seriam seis editores com
 * seis jeitos de guardar o rascunho e de entregar.
 *
 * O desenho leva horas, e fica no navegador até a entrega. Na entrega ele vai
 * como SVG junto do evento: é o arquivo que a banca do requisito 10 abre, e o
 * desbravador que estudou no computador do clube não pode chegar na banca, em
 * casa, sem os desenhos.
 *
 * O rosto é a exceção, e nos três pontos: a foto fica só em memória, nem a
 * foto nem o desenho viram rascunho no navegador, e a entrega leva as medidas
 * do desenho, e não o desenho. O rosto de alguém é dado pessoal, e o
 * computador do clube é de todo mundo.
 */

/** Onde a foto do rosto cabe na prancha, com margem, sem esticar. */
function caixaDaFoto(p: Prancha, largura: number, altura: number) {
  const margem = 24;
  const s = Math.min((p.largura - 2 * margem) / largura, (p.altura - 2 * margem) / altura);
  const [l, a] = [largura * s, altura * s];
  return { x: (p.largura - l) / 2, y: (p.altura - a) / 2, largura: l, altura: a, escala: s };
}

interface Guardado { arte: Arte; usos: string[]; vistos?: string[]; escritos?: Record<string, string> }

/** O último texto de cada bloco: converter em curvas guarda o id e perde as letras. */
function comEscritos(escritos: Record<string, string>, arte: Arte): Record<string, string> {
  let mudou = false;
  const novo = { ...escritos };
  for (const p of arte.pranchas) {
    for (const o of achatarObjetos(p.objetos)) {
      if (o.tipo === 'texto' && novo[o.id] !== o.texto) { novo[o.id] = o.texto; mudou = true; }
    }
  }
  return mudou ? novo : escritos;
}

const somar = (lista: string[], item: string) => (lista.includes(item) ? lista : [...lista, item]);

export default function DesenhoVetorialLab({
  desenho: tipo, specialtyCode, lessonCode, lessonTitle, requirementCodes, userId, lerFoto = lerFotoNoNavegador,
}: PropsDeLaboratorio & { desenho: TipoDeDesenhoDoLaboratorio; lerFoto?: (arquivo: File) => Promise<FotoLida> }) {
  /* O projeto da HM090 mora no arquivo dele: a banca da HM079 só conhece os seis desenhos de lá. */
  const desenho = tipo === 'projeto_desenho_vetorial' ? PROJETO_VETORIAL : DESENHOS[tipo];
  const [inicio] = useState(() => (desenho.rosto ? undefined : lerRascunho<Guardado>(userId, lessonCode)?.conteudo));
  const [arte, setArte] = useState<Arte>(inicio?.arte ?? desenho.inicial);
  const [usos, setUsos] = useState<string[]>(inicio?.usos ?? []);
  const [vistos, setVistos] = useState<string[]>(inicio?.vistos ?? []);
  const [escritos, setEscritos] = useState<Record<string, string>>(() => comEscritos(inicio?.escritos ?? {}, inicio?.arte ?? desenho.inicial));
  const [vida, setVida] = useState(0);
  const [aviso, setAviso] = useState(inicio ? 'O desenho voltou de onde parou neste navegador.' : desenho.aviso);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);
  /* O rosto: a foto em memória, e os controles da caixa Vetorizar bitmap. */
  const [janela, setJanela] = useState(false);
  const [permissao, setPermissao] = useState(false);
  const [foto, setFoto] = useState<FotoLida | null>(null);
  const [opcoes, setOpcoes] = useState<OpcoesDoRastreio>(OPCOES_PADRAO);
  const [erroDaFoto, setErroDaFoto] = useState('');
  const montado = useMontado();

  useRascunhoLocal<Guardado>(userId, lessonCode, { arte, usos, vistos, escritos }, !pronto && !desenho.rosto);

  const mudar = (nova: Arte) => { setArte(nova); setEscritos(e => comEscritos(e, nova)); };
  const contexto = { arte, usos, vistos, escritos, permissao };
  /* Pela forma de função: a foto chega depois de uma espera, e a arte de quando
     ela foi pedida pode não ser mais a de agora. O rosto não tem texto, e por
     isso não passa pelos escritos. */
  const naPrancha = (f: (p: Prancha) => Prancha) =>
    setArte(a => ({ ...a, pranchas: a.pranchas.map(p => (p.id === desenho.prancha ? f(p) : p)) }));
  const fotoNaArte = arte.pranchas.find(p => p.id === desenho.prancha)?.objetos
    .find((o): o is Referencia => o.tipo === 'referencia' && o.id === ID_DA_FOTO);

  const escolherFoto = async (arquivo: File) => {
    setErroDaFoto('');
    try {
      const lida = await lerFoto(arquivo);
      /* Ler a foto leva um instante, e quem saiu da lição nesse meio não tem
         mais tela onde ela pouse. */
      if (!montado.current) return;
      setFoto(lida);
      naPrancha(p => {
        const c = caixaDaFoto(p, lida.imagem.largura, lida.imagem.altura);
        const referencia: Referencia = {
          id: ID_DA_FOTO, nome: 'Foto do rosto', tipo: 'referencia', x: c.x, y: c.y, largura: c.largura, altura: c.altura,
          contornos: [contornoDoRetangulo(c.x, c.y, c.largura, c.altura)], opacidade: 1, imagem: lida.endereco,
        };
        /* Trocar a foto tira o rastreio da anterior: ele era de outro rosto. */
        return { ...p, objetos: [referencia, ...p.objetos.filter(o => o.id !== ID_DA_FOTO && o.id !== ID_DO_RASTREIO)] };
      });
    } catch {
      if (!montado.current) return;
      setErroDaFoto('Esta imagem não abriu. Tente uma foto em JPG ou PNG.');
    }
  };

  const mudarOpacidade = (v: number) => naPrancha(p => ({
    ...p, objetos: p.objetos.map(o => (o.tipo === 'referencia' && o.id === ID_DA_FOTO ? { ...o, opacidade: v } : o)),
  }));

  const rastrearAgora = () => {
    if (!foto || !fotoNaArte) return;
    const s = fotoNaArte.largura / foto.imagem.largura;
    const camadas = rastrear(foto.imagem, opcoes);
    const filhos: Caminho[] = camadas.map((c, i) => comCaixaRefeita<Caminho>({
      id: `${ID_DO_RASTREIO}-${i + 1}`, nome: `Mancha ${i + 1}`, tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0,
      contornos: transladar(escalar(c.contornos, { x: 0, y: 0 }, s, s), fotoNaArte.x, fotoNaArte.y),
      preenchimento: c.cor, traco: null,
    }));
    const grupo = comCaixaRefeita<Grupo>({ id: ID_DO_RASTREIO, nome: 'Rosto vetorizado', tipo: 'grupo', x: 0, y: 0, largura: 0, altura: 0, filhos });
    naPrancha(p => {
      const resto = p.objetos.filter(o => o.id !== ID_DO_RASTREIO);
      const i = resto.findIndex(o => o.id === ID_DA_FOTO);
      return { ...p, objetos: [...resto.slice(0, i + 1), grupo, ...resto.slice(i + 1)] };
    });
    setUsos(u => somar(u, 'Vetorizar bitmap'));
  };
  const tarefas = desenho.metas.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, passos: m.passos,
    feita: m.feita(contexto), andamento: m.andamento?.(contexto),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  const recomecar = () => {
    setArte(desenho.inicial); setUsos([]); setVistos([]); setEscritos(comEscritos({}, desenho.inicial));
    setVida(v => v + 1); setAviso(desenho.aviso);
    setFoto(null); setPermissao(false); setOpcoes(OPCOES_PADRAO); setJanela(false);
    descartarRascunho(userId, lessonCode);
  };

  const registrar = async () => {
    setErro(''); setGravando(true);
    try {
      const specId = await getSpecialtyId(specialtyCode);
      if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
      await registrarConclusaoDeLicao(userId, lessonCode);
      let gravados = 0;
      for (const reqCode of requirementCodes) {
        const reqId = await getRequirementId(reqCode);
        if (!reqId) continue;
        await upsertRequirementProgress(userId, reqId, {
          status: 'completed', mastery_score: 100, checkpoint_passed: true,
          attempts: 1, correct_count: tarefas.length, total_questions: tarefas.length,
        }, specialtyCode);
        gravados++;
      }
      if (gravados < requirementCodes.length) {
        setErro('O desenho está pronto, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
        return;
      }
      const prancha = arte.pranchas.find(p => p.id === desenho.prancha);
      /* O evento dos laboratórios de desenho, com a lição: é por ela que a
         insígnia acha o laboratório. O SVG vai junto para a banca. */
      await logActivity(userId, 'image_create_completed', desenho.rosto && prancha
        ? {
          specialtyCode, lessonCode, desenho: tipo,
          /* O rosto não vai: vão as medidas do desenho, que é o que a banca lê dele. */
          medidas: {
            cores: coresDoRastreio(prancha),
            caminhos: achatarObjetos(prancha.objetos).filter(o => o.tipo === 'caminho').length,
          },
        }
        : { specialtyCode, lessonCode, desenho: tipo, arquivo: desenho.nomeDoArquivo, svg: prancha ? svgDaPrancha(prancha) : '' });
      descartarRascunho(userId, lessonCode);
      setPronto(true);
    } catch {
      setErro('O desenho está pronto, mas o progresso não pôde ser guardado agora. Tente de novo em instantes.');
    } finally {
      setGravando(false);
    }
  };

  if (pronto) {
    return (
      <div className="card p-6 text-center">
        <PenTool className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Desenho entregue!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          O arquivo ficou guardado com a sua conta, e é ele que a banca de profissionais vai olhar no módulo 6.
          Para mostrar ao instrutor, refaça o desenho no programa que você escolheu, com as mesmas técnicas.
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
            {gravando ? 'Guardando…' : 'Entregar o desenho'}
          </button>
        </>
      )}
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar o desenho
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="editor-de-design"
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
      rodape={24}
    >
      <style>{CSS_DO_EDITOR_DE_DESIGN}</style>
      <EditorDeDesign key={`e-${vida}`} arte={arte} mudar={mudar} pranchaInicial={desenho.prancha}
        nomeDoArquivo={desenho.nomeDoArquivo}
        aoExportar={a => {
          if (a.tipo !== 'svg') { setAviso('Daqui o desenho sai em SVG, que é o arquivo do desenho vetorial.'); return; }
          downloadBlob(new Blob([a.conteudo], { type: 'image/svg+xml' }), a.nome);
        }}
        aoUsar={f => setUsos(u => somar(u, f))}
        aoVer={v => setVistos(l => somar(l, v))}
        aoVetorizarBitmap={desenho.rosto ? () => setJanela(true) : undefined} />
      {desenho.rosto && janela && (
        <JanelaDoRastreador permissao={permissao} mudarPermissao={setPermissao} temFoto={!!fotoNaArte && !!foto}
          aoEscolherFoto={f => { void escolherFoto(f); }} opacidade={fotoNaArte?.opacidade ?? 1} mudarOpacidade={mudarOpacidade}
          opcoes={opcoes} mudarOpcoes={setOpcoes} aoRastrear={rastrearAgora} aoFechar={() => setJanela(false)} erro={erroDaFoto} />
      )}
    </LaboratorioEmTelaCheia>
  );
}
