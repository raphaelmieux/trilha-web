import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PenTool, RotateCcw } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import { CSS_DO_EDITOR_DE_DESIGN, EditorDeDesign } from './editorDeDesign';
import { achatarObjetos, type Arte } from './design';
import { svgDaPrancha } from './svg';
import { DESENHOS, type TipoDeDesenho } from './desenhosDaHm079';
import { downloadBlob } from '../lib/imageTools';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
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
 */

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
  desenho: tipo, specialtyCode, lessonCode, lessonTitle, requirementCodes, userId,
}: PropsDeLaboratorio & { desenho: TipoDeDesenho }) {
  const desenho = DESENHOS[tipo];
  const [inicio] = useState(() => lerRascunho<Guardado>(userId, lessonCode)?.conteudo);
  const [arte, setArte] = useState<Arte>(inicio?.arte ?? desenho.inicial);
  const [usos, setUsos] = useState<string[]>(inicio?.usos ?? []);
  const [vistos, setVistos] = useState<string[]>(inicio?.vistos ?? []);
  const [escritos, setEscritos] = useState<Record<string, string>>(() => comEscritos(inicio?.escritos ?? {}, inicio?.arte ?? desenho.inicial));
  const [vida, setVida] = useState(0);
  const [aviso, setAviso] = useState(inicio ? 'O desenho voltou de onde parou neste navegador.' : desenho.aviso);
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);

  useRascunhoLocal<Guardado>(userId, lessonCode, { arte, usos, vistos, escritos }, !pronto);

  const mudar = (nova: Arte) => { setArte(nova); setEscritos(e => comEscritos(e, nova)); };
  const contexto = { arte, usos, vistos, escritos };
  const tarefas = desenho.metas.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, passos: m.passos,
    feita: m.feita(contexto), andamento: m.andamento?.(contexto),
  }));
  const tudoFeito = tarefas.every(t => t.feita);

  const recomecar = () => {
    setArte(desenho.inicial); setUsos([]); setVistos([]); setEscritos(comEscritos({}, desenho.inicial));
    setVida(v => v + 1); setAviso(desenho.aviso);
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
      await logActivity(userId, 'image_create_completed', {
        specialtyCode, lessonCode, desenho: tipo, arquivo: desenho.nomeDoArquivo,
        svg: prancha ? svgDaPrancha(prancha) : '',
      });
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
        aoVer={v => setVistos(l => somar(l, v))} />
    </LaboratorioEmTelaCheia>
  );
}
