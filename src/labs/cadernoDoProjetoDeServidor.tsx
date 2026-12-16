import { useState } from 'react';
import { palavrasDe } from './projetoDeDesign';
import {
  FALHAS, HOJE_DA_PROPOSTA_DO_SERVIDOR, MINUTOS_DA_APRESENTACAO, MODALIDADES, ORIGENS, PALAVRAS_DA_ORIGEM,
  PALAVRAS_DA_REACAO, PALAVRAS_DE_COMO_PROVOCAR, PALAVRAS_DO_PROBLEMA, PARTES_DA_APRESENTACAO, enviarProposta,
  minutosDoRoteiro, type ContextoDoCadernoDaCcBe006, type LicaoDoCadernoDaCcBe006,
} from './propostaDoServidor';

/**
 * O caderno da CC-BE006: a proposta, e a apresentação com a falha provocada.
 *
 * Nada daqui julga, pela regra do caderno da CC006: o caderno mostra o que se
 * pediu e conta palavras, e quem diz se está feito é a lista de tarefas. A
 * única voz que devolve alguma coisa é a do examinador, ao receber a
 * proposta — e é ela quem diz que a modalidade pede uma vereda que falta.
 */

export interface PropsDoCadernoDoProjetoDeServidor {
  ctx: ContextoDoCadernoDaCcBe006;
  mudar: (f: (c: ContextoDoCadernoDaCcBe006) => ContextoDoCadernoDaCcBe006) => void;
  licao: LicaoDoCadernoDaCcBe006;
}

function Contagem({ valor, minimo }: { valor: string; minimo: number }) {
  const n = palavrasDe(valor).length;
  return <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{n} {n === 1 ? 'palavra' : 'palavras'} · mínimo {minimo}</span>;
}

export function CadernoDoProjetoDeServidor({ ctx, mudar, licao }: PropsDoCadernoDoProjetoDeServidor) {
  switch (licao) {
    case 'proposta': return <Proposta ctx={ctx} mudar={mudar} />;
    case 'apresentacao': return <Apresentacao ctx={ctx} mudar={mudar} />;
    default: {
      const naoTratada: never = licao;
      throw new Error(`lição sem caderno: ${naoTratada}`);
    }
  }
}

type Props = Omit<PropsDoCadernoDoProjetoDeServidor, 'licao'>;

const muted = { color: 'var(--color-text-muted)' };

/* ── A proposta ───────────────────────────────────────────────────────────── */

function Proposta({ ctx, mudar }: Props) {
  const p = ctx.proposta;
  const editar = (parcial: Partial<typeof p>) => mudar(c => ({ ...c, proposta: { ...c.proposta, ...parcial } }));
  const [programando, setProgramando] = useState(false);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A proposta do projeto</h2>
      <div className="card p-4 text-sm space-y-2">
        <p>
          O projeto desta vereda é seu, na modalidade e na linguagem que você escolher. A proposta vem antes da primeira linha:
          o examinador precisa aprovar a modalidade, o problema, de onde vêm os dados e quem vai usar o resultado.
        </p>
      </div>

      <div className="card p-4 space-y-2" role="radiogroup" aria-label="A modalidade">
        <h3 className="text-sm font-semibold">A modalidade</h3>
        {MODALIDADES.map(m => {
          const liberada = ctx.liberadas.includes(m.id);
          return (
            <label key={m.id} className="flex items-start gap-2 text-sm">
              <input type="radio" name="modalidade" className="mt-1" checked={p.modalidade === m.id} onChange={() => editar({ modalidade: m.id })} />
              <span>
                <span className="font-semibold">{m.nome}</span> — {m.descricao}
                <span className="block text-xs" style={muted}>
                  {liberada ? `Liberada: você concluiu uma de ${m.veredas.join(', ')}.` : `Pede ${m.veredas.join(', ')}, e nenhuma está concluída.`}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="card p-4 space-y-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor="problema">O problema</label>
          <p className="text-xs" style={muted}>O que acontece hoje, e o que muda com o projeto.</p>
          <textarea id="problema" className="input-field text-sm w-full" rows={3} value={p.problema} onChange={e => editar({ problema: e.target.value })} />
          <Contagem valor={p.problema} minimo={PALAVRAS_DO_PROBLEMA} />
        </div>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Quem consome o resultado
          <input className="input-field text-sm font-normal" aria-label="Quem consome o resultado" value={p.consumidor}
            onChange={e => editar({ consumidor: e.target.value })} placeholder="Quem vai usar o que o projeto entrega" />
        </label>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">A origem dos dados</h3>
        <div className="flex flex-col gap-1.5 text-sm" role="radiogroup" aria-label="De onde vêm os dados">
          {ORIGENS.map(o => (
            <label key={o.id} className="inline-flex items-center gap-2">
              <input type="radio" name="origem" checked={p.origem === o.id} onChange={() => editar({ origem: o.id })} />
              {o.nome}
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          Quem manda os dados, ou qual serviço de fora os entrega
          <input className="input-field text-sm" aria-label="O nome da origem dos dados" value={p.origemDescrita}
            onChange={e => editar({ origemDescrita: e.target.value })} />
          <Contagem valor={p.origemDescrita} minimo={PALAVRAS_DA_ORIGEM} />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-sm"
          onClick={() => mudar(c => ({ ...c, proposta: enviarProposta(c.proposta, c.liberadas, HOJE_DA_PROPOSTA_DO_SERVIDOR) }))}>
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
            ? 'A programação começou antes da aprovação. Se o examinador trocar a modalidade, ou a origem dos dados, o código já escrito vai para o lixo.'
            : 'Programação liberada: a proposta já tinha voltado aprovada.'}
        </div>
      )}
    </div>
  );
}

/* ── A apresentação ──────────────────────────────────────────────────────── */

function Apresentacao({ ctx, mudar }: Props) {
  const total = minutosDoRoteiro(ctx.roteiro);
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A apresentação</h2>
      <div className="card p-4 text-sm">
        <p>
          Quinze minutos com o examinador, e no meio deles uma falha que você mesmo provoca. O que se mostra é o sistema
          reagindo: o que quem usava viu, e onde a falha ficou registrada.
        </p>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">O roteiro</h3>
        {PARTES_DA_APRESENTACAO.map(p => (
          <label key={p.id} className="flex items-center justify-between gap-3 text-sm">
            <span>{p.nome}</span>
            <span className="inline-flex items-center gap-1">
              <input type="number" min={0} max={MINUTOS_DA_APRESENTACAO} className="input-field text-sm w-20"
                aria-label={`Minutos: ${p.nome}`} value={ctx.roteiro[p.id] ?? ''}
                onChange={e => {
                  const n = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                  mudar(c => ({ ...c, roteiro: { ...c.roteiro, [p.id]: n } }));
                }} />
              min
            </span>
          </label>
        ))}
        <p className="text-sm" role="status">Total: {total} de {MINUTOS_DA_APRESENTACAO} minutos.</p>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">A falha provocada</h3>
        <div className="flex flex-col gap-1.5 text-sm" role="radiogroup" aria-label="A falha provocada">
          {FALHAS.map(f => (
            <label key={f.id} className="inline-flex items-center gap-2">
              <input type="radio" name="falha" checked={ctx.falha === f.id} onChange={() => mudar(c => ({ ...c, falha: f.id }))} />
              {f.nome}
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          Como você vai provocar, e em que momento
          <input className="input-field text-sm" aria-label="Como provocar a falha" value={ctx.comoProvocar}
            onChange={e => mudar(c => ({ ...c, comoProvocar: e.target.value }))} />
          <Contagem valor={ctx.comoProvocar} minimo={PALAVRAS_DE_COMO_PROVOCAR} />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          Como o sistema reagiu: o que quem usava viu, e o que ficou no log
          <textarea className="input-field text-sm" rows={3} aria-label="Como o sistema reagiu" value={ctx.reacao}
            onChange={e => mudar(c => ({ ...c, reacao: e.target.value }))} />
          <Contagem valor={ctx.reacao} minimo={PALAVRAS_DA_REACAO} />
        </label>
      </div>
    </div>
  );
}
