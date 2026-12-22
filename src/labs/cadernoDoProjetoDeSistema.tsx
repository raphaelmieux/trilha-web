import { useState } from 'react';
import { palavrasDe } from './projetoDeDesign';
import {
  COMO_MOSTRAR, HOJE_DA_PROPOSTA_DO_SISTEMA, LINGUAGENS_DA_PROPOSTA, MINUTOS_DA_APRESENTACAO_DO_SISTEMA, MOTIVOS,
  PALAVRAS_DA_JUSTIFICATIVA, PALAVRAS_DA_LEITURA, PALAVRAS_DO_PROBLEMA_DO_SISTEMA, PARTES_DA_APRESENTACAO_DO_SISTEMA,
  enviarPropostaDoSistema, minutosDoRoteiroDoSistema, type ContextoDoCadernoDaCcSi005, type LicaoDoCadernoDaCcSi005, type Motivo,
} from './propostaDoSistema';

/**
 * O caderno da CC-SI005: a proposta, e a apresentação com a medição rodando
 * na hora.
 *
 * Nada daqui julga, pela regra do caderno da CC006: o caderno mostra o que se
 * pediu e conta palavras, e quem diz se está feito é a lista de tarefas. A
 * única voz que devolve alguma coisa é a do examinador, ao receber a
 * proposta.
 */

export interface PropsDoCadernoDoProjetoDeSistema {
  ctx: ContextoDoCadernoDaCcSi005;
  mudar: (f: (c: ContextoDoCadernoDaCcSi005) => ContextoDoCadernoDaCcSi005) => void;
  licao: LicaoDoCadernoDaCcSi005;
}

function Contagem({ valor, minimo }: { valor: string; minimo: number }) {
  const n = palavrasDe(valor).length;
  return <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{n} {n === 1 ? 'palavra' : 'palavras'} · mínimo {minimo}</span>;
}

export function CadernoDoProjetoDeSistema({ ctx, mudar, licao }: PropsDoCadernoDoProjetoDeSistema) {
  switch (licao) {
    case 'proposta': return <Proposta ctx={ctx} mudar={mudar} />;
    case 'apresentacao': return <Apresentacao ctx={ctx} mudar={mudar} />;
    default: {
      const naoTratada: never = licao;
      throw new Error(`lição sem caderno: ${naoTratada}`);
    }
  }
}

type Props = Omit<PropsDoCadernoDoProjetoDeSistema, 'licao'>;

const muted = { color: 'var(--color-text-muted)' };

/* ── A proposta ───────────────────────────────────────────────────────────── */

function Proposta({ ctx, mudar }: Props) {
  const p = ctx.proposta;
  const editar = (parcial: Partial<typeof p>) => mudar(c => ({ ...c, proposta: { ...c.proposta, ...parcial } }));
  const alternar = (m: Motivo) => editar({ motivos: p.motivos.includes(m) ? p.motivos.filter(x => x !== m) : [...p.motivos, m] });
  const [programando, setProgramando] = useState(false);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A proposta do projeto</h2>
      <div className="card p-4 text-sm space-y-2">
        <p>
          O programa desta vereda é a busca nas fichas do campori, na linguagem que você escolher. A proposta vem antes da
          primeira linha: o examinador precisa aprovar a linguagem, o problema e por que ele pede uma linguagem de sistema.
        </p>
      </div>

      <div className="card p-4 space-y-2" role="radiogroup" aria-label="A linguagem">
        <h3 className="text-sm font-semibold">A linguagem</h3>
        {LINGUAGENS_DA_PROPOSTA.map(l => {
          const liberada = ctx.liberadas.includes(l.id);
          return (
            <label key={l.id} className="flex items-start gap-2 text-sm">
              <input type="radio" name="linguagem" className="mt-1" checked={p.linguagem === l.id} onChange={() => editar({ linguagem: l.id })} />
              <span>
                <span className="font-semibold">{l.nome}</span>
                <span className="block text-xs" style={muted}>
                  {liberada ? `Liberada: você concluiu a ${l.vereda}.` : `Pede a ${l.vereda}, que ainda não está concluída.`}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="card p-4 flex flex-col gap-1">
        <label className="text-sm font-semibold" htmlFor="problema">O problema</label>
        <p className="text-xs" style={muted}>O que acontece hoje, e o que o programa resolve.</p>
        <textarea id="problema" className="input-field text-sm w-full" rows={3} value={p.problema} onChange={e => editar({ problema: e.target.value })} />
        <Contagem valor={p.problema} minimo={PALAVRAS_DO_PROBLEMA_DO_SISTEMA} />
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">Por que uma linguagem de sistema</h3>
        <div className="flex flex-col gap-1.5 text-sm" role="group" aria-label="O que o problema exige">
          {MOTIVOS.map(m => (
            <label key={m.id} className="inline-flex items-center gap-2">
              <input type="checkbox" checked={p.motivos.includes(m.id)} onChange={() => alternar(m.id)} />
              {m.nome}
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          A justificativa: o que o problema exige, com números se você tiver
          <textarea className="input-field text-sm" rows={3} aria-label="A justificativa" value={p.justificativa}
            onChange={e => editar({ justificativa: e.target.value })} />
          <Contagem valor={p.justificativa} minimo={PALAVRAS_DA_JUSTIFICATIVA} />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-sm"
          onClick={() => mudar(c => ({ ...c, proposta: enviarPropostaDoSistema(c.proposta, c.liberadas, HOJE_DA_PROPOSTA_DO_SISTEMA) }))}>
          Enviar para aprovação
        </button>
        <button type="button" className="btn-secondary text-sm" onClick={() => {
          setProgramando(true);
          if (!p.aprovadaEm) mudar(c => ({ ...c, comecouAntes: true }));
        }}>
          Começar a programar
        </button>
      </div>

      {p.devolvida && (
        <div className="card p-4 text-sm" role="status">
          <p className="font-semibold mb-1">O examinador devolveu a proposta</p>
          <p>{p.devolvida}</p>
        </div>
      )}
      {p.aprovadaEm && (
        <div className="card p-4 text-sm" role="status">
          <p className="font-semibold">Proposta aprovada em {p.aprovadaEm.split('-').reverse().join('/')}.</p>
        </div>
      )}
      {programando && (
        <div className="card p-4 text-sm" role="status">
          {ctx.comecouAntes
            ? 'A programação começou antes da aprovação. Se o examinador trocar a linguagem, o código já escrito vai para o lixo.'
            : 'Programação liberada: a proposta já tinha voltado aprovada.'}
        </div>
      )}
    </div>
  );
}

/* ── A apresentação ──────────────────────────────────────────────────────── */

function Apresentacao({ ctx, mudar }: Props) {
  const total = minutosDoRoteiroDoSistema(ctx.roteiro);
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A apresentação</h2>
      <div className="card p-4 text-sm">
        <p>
          Quinze minutos com o examinador, e no meio deles a medição rodando na frente dele: a sua versão e a em Python, com
          os mesmos arquivos. O número que sair é o que se explica.
        </p>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">O roteiro</h3>
        {PARTES_DA_APRESENTACAO_DO_SISTEMA.map(p => (
          <label key={p.id} className="flex items-center justify-between gap-3 text-sm">
            <span>{p.nome}</span>
            <span className="inline-flex items-center gap-1">
              <input type="number" min={0} max={MINUTOS_DA_APRESENTACAO_DO_SISTEMA} className="input-field text-sm w-20"
                aria-label={`Minutos: ${p.nome}`} value={ctx.roteiro[p.id] ?? ''}
                onChange={e => {
                  const n = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                  mudar(c => ({ ...c, roteiro: { ...c.roteiro, [p.id]: n } }));
                }} />
              min
            </span>
          </label>
        ))}
        <p className="text-sm" role="status">Total: {total} de {MINUTOS_DA_APRESENTACAO_DO_SISTEMA} minutos.</p>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">A medição</h3>
        <div className="flex flex-col gap-1.5 text-sm" role="radiogroup" aria-label="Como mostrar a medição">
          {COMO_MOSTRAR.map(x => (
            <label key={x.id} className="inline-flex items-center gap-2">
              <input type="radio" name="como-mostrar" checked={ctx.comoMostrar === x.id} onChange={() => mudar(c => ({ ...c, comoMostrar: x.id }))} />
              {x.nome}
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          Os comandos que você vai digitar, um por linha
          <textarea className="input-field text-sm font-mono" rows={4} aria-label="Os comandos da medição" value={ctx.comandos}
            spellCheck={false} onChange={e => mudar(c => ({ ...c, comandos: e.target.value }))} />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          O que o número mostra: quantas vezes, de tempo e de memória, e por quê
          <textarea className="input-field text-sm" rows={3} aria-label="O que o número mostra" value={ctx.leitura}
            onChange={e => mudar(c => ({ ...c, leitura: e.target.value }))} />
          <Contagem valor={ctx.leitura} minimo={PALAVRAS_DA_LEITURA} />
        </label>
      </div>
    </div>
  );
}
