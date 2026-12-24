import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Layers, NotebookPen, RotateCcw, Wrench } from 'lucide-react';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import { CSS_DO_EDITOR_DE_DESIGN, EditorDeDesign } from './editorDeDesign';
import type { Arte } from './design';
import {
  ATALHOS_PEDIDOS, CRITERIOS, DEMONSTRACAO_VAZIA, FERRAMENTAS_PEDIDAS, FERRAMENTAS_QUE_CONTAM, METAS_DA_DEMONSTRACAO,
  NOME_DA_FAMILIA, PROGRAMAS, atalhosMostrados, ferramentasMostradas,
  type Criterio, type Demonstracao, type FamiliaDeFerramenta,
} from './ferramentasDoPrograma';
import { useRascunhoLocal } from '../hooks/useRascunhoLocal';
import { lerRascunho, descartarRascunho } from '../lib/rascunho';
import {
  upsertRequirementProgress, getRequirementId, getSpecialtyId,
  ensureEnrollment, updateEnrollmentActivity, logActivity, registrarConclusaoDeLicao,
} from '../lib/progress';
import type { PropsDeLaboratorio as Props } from './tipos';

/*
 * HM079 requisito 8 — o programa escolhido, cinco atalhos e vinte ferramentas.
 *
 * O caderno guarda a escolha de um programa de verdade e o porquê; o editor
 * de design da plataforma é onde se demonstra, e ele avisa cada ferramenta
 * e cada atalho que de fato agiu. As regras moram em `ferramentasDoPrograma.ts`.
 *
 * A demonstração leva tempo — são vinte e cinco gestos —, e fica no
 * navegador até a entrega, como o código dos laboratórios de HTML: quem
 * recarrega sem querer e vê a contagem zerada não recomeça, desiste.
 */

/* Uma prancha de ensaio com o que girar, alinhar e pintar logo de cara: com
   ela vazia, metade das ferramentas não teria em que agir. */
const ARTE_INICIAL: Arte = {
  paleta: { fundo: null, texto: null, destaque: null, apoio: null, neutro: null },
  pranchas: [{
    id: 'ensaio', nome: 'Ensaio', largura: 640, altura: 420, fundo: '#FFFFFF',
    objetos: [
      { id: 'sol', nome: 'Sol', tipo: 'elipse', x: 60, y: 60, largura: 110, altura: 110, preenchimento: '#E8A317' },
      { id: 'barraca', nome: 'Barraca', tipo: 'caminho', x: 260, y: 150, largura: 160, altura: 120, preenchimento: '#1B4D3E', traco: null,
        contornos: [{ fechado: true, nos: [
          { x: 340, y: 150, entrada: null, saida: null, tipo: 'canto' },
          { x: 420, y: 270, entrada: null, saida: null, tipo: 'canto' },
          { x: 260, y: 270, entrada: null, saida: null, tipo: 'canto' },
        ] }] },
      { id: 'chao', nome: 'Chão', tipo: 'retangulo', x: 0, y: 270, largura: 640, altura: 150, preenchimento: '#8DB36B' },
      { id: 'nome', nome: 'Nome do clube', tipo: 'texto', texto: 'Clube Pioneiros', x: 60, y: 330, largura: 320,
        familia: 'Arial', peso: 700, corpo: 32, entrelinha: 1.2, cor: '#FFFFFF', alinhamento: 'esquerda' },
    ],
  }],
};

interface Guardado { d: Demonstracao; arte: Arte }

const somar = (lista: string[], item: string) => (lista.includes(item) ? lista : [...lista, item]);

export default function FerramentasDoProgramaLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const [inicio] = useState(() => lerRascunho<Guardado>(userId, lessonCode)?.conteudo);
  const [d, setD] = useState<Demonstracao>(inicio?.d ?? DEMONSTRACAO_VAZIA);
  const [arte, setArte] = useState<Arte>(inicio?.arte ?? ARTE_INICIAL);
  const [noCaderno, setNoCaderno] = useState(!inicio?.d.escolha.programa);
  const [vida, setVida] = useState(0);
  const [aviso, setAviso] = useState(inicio ? 'A demonstração voltou de onde parou neste navegador.' : '');
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');
  const [gravando, setGravando] = useState(false);

  useRascunhoLocal<Guardado>(userId, lessonCode, { d, arte }, !pronto);

  const tarefas = METAS_DA_DEMONSTRACAO.map(m => ({
    id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos,
    feita: m.feita(d), andamento: m.andamento(d), dicas: m.dicas(d),
  }));
  const tudoFeito = tarefas.every(t => t.feita);
  const mostradas = ferramentasMostradas(d.usos);
  const atalhos = atalhosMostrados(d.atalhos);

  const recomecar = () => {
    setD(DEMONSTRACAO_VAZIA); setArte(ARTE_INICIAL); setVida(v => v + 1);
    setNoCaderno(true); setAviso('');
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
        setErro('Você fez a demonstração, mas o progresso não pôde ser guardado agora. Avise a liderança do clube.');
        return;
      }
      /* O evento do laboratório de desenhar imagens da AP035, com a lição: é
         por ela que a insígnia acha o laboratório, e o evento já conta na
         ofensiva e no XP. */
      await logActivity(userId, 'image_create_completed', {
        specialtyCode, lessonCode, programa: d.escolha.programa,
        ferramentas: mostradas.map(f => f.nome), atalhos: atalhos.map(a => a.escrito),
      });
      descartarRascunho(userId, lessonCode);
      setPronto(true);
    } catch {
      setErro('Você fez a demonstração, mas o progresso não pôde ser guardado agora. Tente de novo em instantes.');
    } finally {
      setGravando(false);
    }
  };

  if (pronto) {
    const programa = PROGRAMAS.find(p => p.id === d.escolha.programa);
    return (
      <div className="card p-6 text-center">
        <Wrench className="w-16 h-16 mx-auto mb-3" style={{ color: 'var(--color-success)' }} />
        <h2 className="text-xl font-bold mb-2">Demonstração pronta!</h2>
        <p style={{ color: 'var(--color-text-muted)' }}>
          {programa?.nome} escolhido, {atalhos.length} atalhos e {mostradas.length} ferramentas mostrados.
          Para o instrutor, repita a demonstração no programa que você escolheu: as letras de cada programa
          estão no menu Ajuda dele.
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
            {gravando ? 'Guardando…' : 'Entregar a demonstração'}
          </button>
        </>
      )}
      <button onClick={() => setNoCaderno(v => !v)}
        className="btn-secondary text-sm w-full justify-center inline-flex items-center gap-1.5">
        {noCaderno
          ? <><Layers className="w-4 h-4" /> Ir para o editor</>
          : <><NotebookPen className="w-4 h-4" /> Abrir o caderno</>}
      </button>
      <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
        <RotateCcw className="w-3 h-3" /> Recomeçar a demonstração
      </button>
    </div>
  );

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="editor-de-design"
      imitaPrograma={!noCaderno}
      tarefas={tarefas}
      aviso={aviso}
      acoes={acoes}
      rodape={noCaderno ? 0 : 24}
    >
      <style>{CSS_DO_EDITOR_DE_DESIGN}</style>
      {noCaderno && (
        <div className="p-4 sm:p-6 overflow-auto h-full">
          <Caderno d={d} mudar={setD} />
        </div>
      )}
      {/* O editor fica montado com o caderno aberto, escondido: o Ctrl+Z é dele. */}
      <div style={{ display: noCaderno ? 'none' : 'contents' }}>
        <EditorDeDesign key={`e-${vida}`} arte={arte} mudar={setArte} pranchaInicial="ensaio"
          nomeDoArquivo="ensaio.svg"
          aoUsar={f => setD(x => ({ ...x, usos: somar(x.usos, f) }))}
          aoAtalho={a => setD(x => ({ ...x, atalhos: somar(x.atalhos, a) }))} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

function Caderno({ d, mudar }: { d: Demonstracao; mudar: (f: (d: Demonstracao) => Demonstracao) => void }) {
  const e = d.escolha;
  const mudarEscolha = (m: Partial<Demonstracao['escolha']>) => mudar(x => ({ ...x, escolha: { ...x.escolha, ...m } }));
  const alternar = (c: Criterio) => mudarEscolha({
    criterios: e.criterios.includes(c) ? e.criterios.filter(x => x !== c) : [...e.criterios, c],
  });
  const usadas = new Set(ferramentasMostradas(d.usos).map(f => f.nome));
  const familias = Object.keys(NOME_DA_FAMILIA) as FamiliaDeFerramenta[];
  const atalhos = atalhosMostrados(d.atalhos);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="card p-5">
        <h2 className="text-lg font-bold mb-1">1. O programa que você usaria</h2>
        <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
          Escolha o programa de verdade que você usaria em casa ou no clube. A demonstração acontece no editor
          da plataforma, que tem o arranjo e as letras comuns a eles.
        </p>
        <div className="overflow-x-auto">
          <table className="text-sm w-full" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: 'var(--color-text-muted)', textAlign: 'left' }}>
                <th className="py-1 pr-3" scope="col">Programa</th>
                <th className="py-1 pr-3" scope="col">Custo</th>
                <th className="py-1 pr-3" scope="col">Roda em</th>
                <th className="py-1 pr-3" scope="col">Formato</th>
                <th className="py-1" scope="col">Quem mais usa</th>
              </tr>
            </thead>
            <tbody>
              {PROGRAMAS.map(p => (
                <tr key={p.id} style={{ borderTop: '1px solid var(--color-border)' }}>
                  <td className="py-2 pr-3">
                    <label className="inline-flex items-center gap-2 font-medium">
                      <input type="radio" name="programa" checked={e.programa === p.id}
                        onChange={() => mudarEscolha({ programa: p.id })} />
                      {p.nome}
                    </label>
                  </td>
                  <td className="py-2 pr-3">{p.custo}</td>
                  <td className="py-2 pr-3">{p.sistemas}</td>
                  <td className="py-2 pr-3">{p.formato}</td>
                  <td className="py-2">{p.quemUsa}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold mb-1">2. O que pesou na escolha</h2>
        <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>Marque pelo menos dois critérios.</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {CRITERIOS.map(c => (
            <label key={c.id} className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={e.criterios.includes(c.id)} onChange={() => alternar(c.id)} />
              <span><strong>{c.nome}</strong><br /><span style={{ color: 'var(--color-text-muted)' }}>{c.pergunta}</span></span>
            </label>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold mb-1">3. Por que este programa</h2>
        <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
          Diga o nome dele e fale de cada critério marcado, com a sua situação. É isso que você vai explicar ao instrutor.
        </p>
        <CampoComOrtografia rotulo="Por que este programa" rows={5} value={e.porque}
          onChange={porque => mudarEscolha({ porque })}
          placeholder="Escolhi o … porque …" />
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-bold mb-1">4. O que você já mostrou no editor</h2>
        <p className="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
          {usadas.size} de {FERRAMENTAS_PEDIDAS} ferramentas e {atalhos.length} de {ATALHOS_PEDIDOS} atalhos.
          Uma ferramenta conta quando faz alguma coisa no desenho.
        </p>
        <div className="grid sm:grid-cols-2 gap-4">
          {familias.map(f => (
            <div key={f}>
              <h3 className="font-semibold text-sm mb-1">{NOME_DA_FAMILIA[f]}</h3>
              <ul className="space-y-1 text-sm">
                {FERRAMENTAS_QUE_CONTAM.filter(x => x.familia === f).map(x => {
                  const feita = usadas.has(x.nome);
                  const Marca = feita ? CheckCircle2 : Circle;
                  return (
                    <li key={x.nome} className="flex items-start gap-2">
                      <Marca className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true"
                        style={{ color: feita ? 'var(--color-success)' : 'var(--color-text-faint)' }} />
                      <span>
                        <span className="font-medium">{x.nome}</span>
                        <span className="sr-only">{feita ? ' — mostrada' : ' — ainda não'}</span>
                        <br /><span style={{ color: 'var(--color-text-muted)' }}>{x.como}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        {atalhos.length > 0 && (
          <div className="mt-4">
            <h3 className="font-semibold text-sm mb-1">Atalhos mostrados</h3>
            <ul className="text-sm space-y-0.5">
              {atalhos.map(a => <li key={a.escrito}><strong>{a.escrito}</strong>: {a.faz}</li>)}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
