import { useState } from 'react';
import { ArrowLeft, Smartphone } from 'lucide-react';
import LaboratorioDeFlutter from './LaboratorioDeFlutter';
import LaboratorioDeAndroid from './LaboratorioDeAndroid';
import LaboratorioDeXcode from './LaboratorioDeXcode';
import { NOME_DA_PLATAFORMA, type PlataformaMobile } from '../labs/appDoProjeto';
import { definicaoNoFlutter, definicaoNoAndroid, definicaoNoXcode, type LicaoDeAppDaCcMb005 } from '../labs/metasDaCcMb005';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/*
 * O laboratório do projeto da CC-MB005: a pessoa escolhe a plataforma, e o
 * laboratório daquela plataforma abre com o projeto da vereda.
 *
 * ── A escolha é da pessoa, e é lembrada ──────────────────────────────────
 * O requisito diz "construir um aplicativo", e não em qual plataforma; o
 * dono da plataforma decidiu que cada um escolhe. A escolha vale para as seis
 * lições de aplicativo e fica guardada neste navegador, por conta — trocar de
 * plataforma no meio é legítimo, e o botão fica no painel de tarefas. Guardar
 * no navegador é a decisão certa aqui, e não a do dicionário pessoal: perder a
 * lembrança só faz a pergunta aparecer de novo.
 *
 * ── Cada plataforma guarda o próprio rascunho ────────────────────────────
 * O código de Flutter não abre no Android Studio. Por isso o rascunho de cada
 * lição tem a plataforma no nome, e trocar de plataforma não leva o código de
 * uma para a outra — leva a pessoa ao projeto da outra, como ela o deixou.
 */

const chaveDaEscolha = (userId: string) => `trilha:cc-mb005:plataforma:${userId}`;

function lerEscolha(userId: string): PlataformaMobile | null {
  try {
    const v = window.localStorage.getItem(chaveDaEscolha(userId));
    return v === 'flutter' || v === 'android' || v === 'ios' ? v : null;
  } catch {
    return null;
  }
}

function guardarEscolha(userId: string, p: PlataformaMobile) {
  try {
    window.localStorage.setItem(chaveDaEscolha(userId), p);
  } catch {
    /* Sem armazenamento, a pergunta volta na próxima lição — é tudo o que se perde. */
  }
}

const DESCRICAO: Record<PlataformaMobile, string> = {
  flutter: 'Um código só, em Dart, que roda no Android e no iPhone. É o caminho da CC-MB002.',
  android: 'Kotlin com Compose, direto no Android. É o caminho da CC-MB003.',
  ios: 'Swift com SwiftUI, direto no iPhone. É o caminho da CC-MB004.',
};

export default function LaboratorioDoProjetoMobile({ vereda, licao, userId, aoVencer, aoSair }: {
  vereda: Vereda;
  licao: Extract<LicaoDeVereda, { tipo: 'mobile' }>;
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
}) {
  const [plataforma, setPlataforma] = useState<PlataformaMobile | null>(() => lerEscolha(userId));
  const escolher = (p: PlataformaMobile) => {
    guardarEscolha(userId, p);
    setPlataforma(p);
  };

  if (!plataforma) {
    return (
      <div className="card p-6 sm:p-8 max-w-2xl mx-auto">
        <button onClick={aoSair} className="btn-ghost text-sm inline-flex items-center gap-1.5 mb-4">
          <ArrowLeft className="w-4 h-4" /> Voltar para a vereda
        </button>
        <h1 className="text-2xl font-bold mb-2">Em que plataforma vai ser o seu aplicativo?</h1>
        <p className="mb-6" style={{ color: 'var(--color-text-muted)' }}>
          As tarefas são as mesmas nas três. O que muda é o código e o simulador. Dá para trocar depois, pelo painel de tarefas.
        </p>
        <div className="grid gap-3">
          {(['flutter', 'android', 'ios'] as const).map(p => (
            <button key={p} onClick={() => escolher(p)} className="card p-4 text-left hover:opacity-90 inline-flex items-start gap-3">
              <Smartphone className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />
              <span>
                <span className="block font-bold">{NOME_DA_PLATAFORMA[p]}</span>
                <span className="block text-sm" style={{ color: 'var(--color-text-muted)' }}>{DESCRICAO[p]}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const trocar = (
    <button onClick={() => setPlataforma(null)} className="btn-ghost w-full text-sm inline-flex items-center justify-center gap-1.5">
      <Smartphone className="w-3.5 h-3.5" /> Trocar de plataforma ({NOME_DA_PLATAFORMA[plataforma]})
    </button>
  );
  const sub = { id: `${licao.id}-${plataforma}`, titulo: licao.titulo };
  const app = licao.licao as LicaoDeAppDaCcMb005;
  const comum = { vereda, licao: sub, userId, aoVencer, aoSair, extra: trocar };

  switch (plataforma) {
    case 'flutter': return <LaboratorioDeFlutter key="flutter" {...comum} definicao={definicaoNoFlutter(app)} />;
    case 'android': return <LaboratorioDeAndroid key="android" {...comum} definicao={definicaoNoAndroid(app)} />;
    case 'ios': return <LaboratorioDeXcode key="ios" {...comum} definicao={definicaoNoXcode(app)} />;
    default: {
      const nada: never = plataforma;
      return nada;
    }
  }
}
