import { useMemo, useState } from 'react';
import { ArrowLeft, Lock, RotateCcw, Server } from 'lucide-react';
import LaboratorioEmTelaCheia from './LaboratorioEmTelaCheia';
import LaboratorioDeServidor from './LaboratorioDeServidor';
import LaboratorioDeDotnet from './LaboratorioDeDotnet';
import LaboratorioDeJava from './LaboratorioDeJava';
import LaboratorioDoFluxoEmPython from './LaboratorioDoFluxoEmPython';
import LaboratorioDoFluxoEmR from './LaboratorioDoFluxoEmR';
import LaboratorioDeTerminal from './LaboratorioDeTerminal';
import { CadernoDoProjetoDeServidor } from '../labs/cadernoDoProjetoDeServidor';
import {
  contextoDoCadernoDaCcBe006, metasDoCadernoDaCcBe006, type ContextoDoCadernoDaCcBe006,
  type LicaoDoCadernoDaCcBe006, type ModalidadeDoServidor,
} from '../labs/propostaDoServidor';
import { LICAO_DO_LUGAR, LINGUAGENS_DA_VEREDA, ehLugarDeConstrucao } from '../labs/metasDaCcBe006';
import type { LinguagemDoProjetoDeServidor } from '../labs/repositorioDoServidor';
import { definicaoNoNode } from '../labs/projetoDeServidorNode';
import { definicaoNoCsharp } from '../labs/projetoDeServidorCsharp';
import { definicaoNoJava } from '../labs/projetoDeServidorJava';
import { definicaoDosDadosNoPython } from '../labs/fluxoNoPython';
import { definicaoDosDadosNoR } from '../labs/fluxoNoR';
import { nomeCompleto } from '../types';
import { getVereda, type LicaoDeVereda, type Vereda } from '../curriculum/veredas';

/*
 * O laboratório do projeto da CC-BE006: a pessoa escolhe a linguagem, e o
 * laboratório daquela linguagem abre com a lição da modalidade dela.
 *
 * ── A escolha é limitada pelo requisito 1, e é lembrada ──────────────────
 * Só aparece liberada a linguagem cuja vereda a pessoa concluiu: o Node pede a
 * CC-BE001, o C# a CC-BE002, o Java a CC-BE003, o pandas a CC-BE004 e o R a
 * CC-BE005. As outras aparecem trancadas, com o nome da vereda que as abre —
 * escondê-las faria a pessoa achar que a vereda só tem uma linguagem. A
 * escolha fica neste navegador, por conta, pela decisão da CC-MB005: perdê-la
 * só faz a pergunta voltar, e trocar no meio é legítimo.
 *
 * ── Cada linguagem guarda o próprio rascunho ─────────────────────────────
 * O código de C# não roda no Maven. O rascunho de cada lição tem a linguagem
 * no nome, e trocar não leva o código de uma para a outra — leva a pessoa ao
 * projeto da outra, como ela o deixou.
 */

const chaveDaEscolha = (userId: string) => `trilha:cc-be006:linguagem:${userId}`;
const IDS = LINGUAGENS_DA_VEREDA.map(l => l.id) as string[];

function lerEscolha(userId: string): LinguagemDoProjetoDeServidor | null {
  try {
    const v = window.localStorage.getItem(chaveDaEscolha(userId));
    return v && IDS.includes(v) ? (v as LinguagemDoProjetoDeServidor) : null;
  } catch {
    return null;
  }
}

function guardarEscolha(userId: string, l: LinguagemDoProjetoDeServidor) {
  try {
    window.localStorage.setItem(chaveDaEscolha(userId), l);
  } catch {
    /* Sem armazenamento, a pergunta volta na próxima lição — é tudo o que se perde. */
  }
}

type Props = {
  vereda: Vereda;
  licao: Extract<LicaoDeVereda, { tipo: 'servidor-projeto' }>;
  userId: string;
  /** As linguagens cujas veredas a pessoa concluiu: o requisito 1. */
  liberadas: LinguagemDoProjetoDeServidor[];
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
};

const modalidadesDe = (liberadas: LinguagemDoProjetoDeServidor[]): ModalidadeDoServidor[] =>
  [...new Set(LINGUAGENS_DA_VEREDA.filter(l => liberadas.includes(l.id)).map(l => l.modalidade))];

/**
 * A proposta e a apresentação são tela da plataforma, e a mesma para as cinco
 * linguagens: não perguntam a escolha, e não imitam programa nenhum.
 */
function CadernoDaVereda({ vereda, licao, caderno, liberadas, aoVencer, aoSair }: Omit<Props, 'userId'> & { caderno: LicaoDoCadernoDaCcBe006 }) {
  const inicial = () => contextoDoCadernoDaCcBe006(modalidadesDe(liberadas));
  const [ctx, setCtx] = useState<ContextoDoCadernoDaCcBe006>(inicial);
  const [vida, setVida] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const tarefas = useMemo(
    () => metasDoCadernoDaCcBe006(caderno).map(m => ({ id: m.id, titulo: m.titulo, detalhe: m.detalhe, onde: m.onde, passos: m.passos, feita: m.feita(ctx) })),
    [caderno, ctx],
  );
  const tudoFeito = tarefas.every(t => t.feita);
  const acoes = (
    <div className="flex flex-col gap-2">
      <button onClick={async () => { setSalvando(true); await aoVencer(); aoSair(); }} disabled={!tudoFeito || salvando}
        className="btn-primary text-sm w-full justify-center disabled:opacity-50">
        {tudoFeito ? 'Concluir a lição' : `Faltam ${tarefas.filter(t => !t.feita).length}`}
      </button>
      <button onClick={() => { setCtx(inicial()); setVida(v => v + 1); }}
        className="btn-ghost text-sm w-full inline-flex items-center justify-center gap-1.5">
        <RotateCcw className="w-3.5 h-3.5" /> Recomeçar
      </button>
    </div>
  );
  return (
    <LaboratorioEmTelaCheia trilha={vereda.code} voltarPara={`/vereda/${vereda.code}`} titulo={licao.titulo}
      programa="projeto-de-servidor" imitaPrograma={false} tarefas={tarefas} acoes={acoes} rodape={0}>
      {/* O fim da lista sobe acima da cápsula da plataforma, que mora no canto de baixo. */}
      <div className="p-4 sm:p-6 pb-24 overflow-auto h-full">
        <CadernoDoProjetoDeServidor key={vida} ctx={ctx} mudar={setCtx} licao={caderno} />
      </div>
    </LaboratorioEmTelaCheia>
  );
}

export default function LaboratorioDoProjetoDeServidor(props: Props) {
  const l = props.licao.licao;
  if (l === 'proposta' || l === 'apresentacao') return <CadernoDaVereda {...props} caderno={l} />;
  return <LaboratorioDaLinguagem {...props} />;
}

function LaboratorioDaLinguagem({ vereda, licao, userId, liberadas, aoVencer, aoSair }: Props) {
  const [escolhida, setEscolhida] = useState<LinguagemDoProjetoDeServidor | null>(() => lerEscolha(userId));
  const escolher = (l: LinguagemDoProjetoDeServidor) => {
    guardarEscolha(userId, l);
    setEscolhida(l);
  };
  /* A escolha guardada de uma linguagem que deixou de estar liberada — outra
     conta no mesmo navegador, ou uma vereda revogada — volta à pergunta. */
  const linguagem = escolhida && liberadas.includes(escolhida) ? escolhida : null;

  if (!linguagem) {
    return (
      <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
        <button onClick={aoSair} className="btn-ghost text-sm inline-flex items-center gap-1.5 mb-4">
          <ArrowLeft className="w-4 h-4" /> Voltar para a vereda
        </button>
        <h1 className="text-2xl font-bold mb-2">Em que linguagem vai ser o seu projeto?</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          A linguagem diz a modalidade: Node, C# e Java fazem uma API; pandas e R fazem um fluxo de dados.
          Ficam liberadas as das veredas que você concluiu. Dá para trocar depois, pelo painel de tarefas.
        </p>
        {(['servico', 'dados'] as const).map(m => (
          <div key={m} className="mb-5">
            <h2 className="text-sm font-semibold mb-2">{m === 'servico' ? 'Serviço' : 'Dados'}</h2>
            <div className="grid gap-3">
              {LINGUAGENS_DA_VEREDA.filter(x => x.modalidade === m).map(x => {
                const livre = liberadas.includes(x.id);
                const origem = getVereda(x.vereda);
                return (
                  <button key={x.id} onClick={() => escolher(x.id)} disabled={!livre}
                    className="card p-4 text-left hover:opacity-90 inline-flex items-start gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                    {livre ? <Server className="w-5 h-5 mt-0.5 shrink-0" aria-hidden /> : <Lock className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />}
                    <span>
                      <span className="block font-bold">{x.nome}</span>
                      <span className="block text-sm" style={{ color: 'var(--color-text-muted)' }}>
                        {livre ? x.descricao : `Conclua ${origem ? nomeCompleto(origem) : x.vereda} para escolher.`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const nome = LINGUAGENS_DA_VEREDA.find(x => x.id === linguagem)!.nome;
  const trocar = (
    <button onClick={() => setEscolhida(null)} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
      <Server className="w-3.5 h-3.5" /> Trocar de linguagem ({nome})
    </button>
  );
  const sub = { id: `${licao.id}-${linguagem}`, titulo: licao.titulo };
  const comum = { vereda, licao: sub, userId, aoVencer, aoSair, extra: trocar };
  const l = licao.licao;

  /* As versões e o README são do repositório da linguagem escolhida. */
  if (l === 'versoes') {
    const terminal = {
      id: sub.id, tipo: 'terminal' as const, titulo: licao.titulo, resumo: licao.resumo,
      computador: `servidor-${linguagem}` as const, verificacoes: licao.verificacoes,
    };
    return <LaboratorioDeTerminal key={linguagem} vereda={vereda} licao={terminal} aoVencer={aoVencer} aoSair={aoSair} extra={trocar} />;
  }
  if (!ehLugarDeConstrucao(l)) return null;
  const { servico, dados } = LICAO_DO_LUGAR[l];

  switch (linguagem) {
    case 'node': return <LaboratorioDeServidor key="node" {...comum} projeto={definicaoNoNode(servico)} />;
    case 'csharp': return <LaboratorioDeDotnet key="csharp" {...comum} projeto={definicaoNoCsharp(servico)} />;
    case 'java': return <LaboratorioDeJava key="java" {...comum} projeto={definicaoNoJava(servico)} />;
    case 'pandas': return <LaboratorioDoFluxoEmPython key="pandas" {...comum} projeto={definicaoDosDadosNoPython(dados)} />;
    case 'r': return <LaboratorioDoFluxoEmR key="r" {...comum} projeto={definicaoDosDadosNoR(dados)} />;
    default: {
      const nada: never = linguagem;
      return nada;
    }
  }
}
