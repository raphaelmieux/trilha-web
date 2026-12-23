import { useState } from 'react';
import { palavrasDe } from './projetoDeDesign';
import {
  COMO_DERRUBAR, DECISOES, HOJE_DA_PROPOSTA_DA_IMPLANTACAO, MINUTOS_DA_APRESENTACAO_DA_IMPLANTACAO, PALAVRAS_DO_PUBLICO_DA_IMPLANTACAO,
  PARTES_DA_APRESENTACAO_DA_IMPLANTACAO, PROJETOS_DA_IMPLANTACAO, enviarPlano, minutosDoRoteiroDaImplantacao,
  type ContextoDoCadernoDaCcIe003, type Decisao, type LicaoDoCadernoDaCcIe003,
} from './propostaDaImplantacao';

/**
 * O caderno da CC-IE003: o plano de implantação, e a apresentação com o
 * serviço derrubado e restaurado na frente do examinador.
 *
 * Nada daqui julga, pela regra do caderno da CC006: o caderno mostra o que se
 * pediu e conta palavras, e quem diz se está feito é a lista de tarefas. A
 * única voz que devolve alguma coisa é a do examinador, ao receber o plano.
 */

export interface PropsDoCadernoDaImplantacao {
  ctx: ContextoDoCadernoDaCcIe003;
  mudar: (f: (c: ContextoDoCadernoDaCcIe003) => ContextoDoCadernoDaCcIe003) => void;
  licao: LicaoDoCadernoDaCcIe003;
}

const muted = { color: 'var(--color-text-muted)' };

function Contagem({ valor, minimo }: { valor: string; minimo: number }) {
  const n = palavrasDe(valor).length;
  return <span style={{ fontSize: 12, ...muted }}>{n} {n === 1 ? 'palavra' : 'palavras'} · mínimo {minimo}</span>;
}

export function CadernoDaImplantacao({ ctx, mudar, licao }: PropsDoCadernoDaImplantacao) {
  switch (licao) {
    case 'proposta': return <Plano ctx={ctx} mudar={mudar} />;
    case 'apresentacao': return <Apresentacao ctx={ctx} mudar={mudar} />;
    default: {
      const naoTratada: never = licao;
      throw new Error(`lição sem caderno: ${naoTratada}`);
    }
  }
}

type Props = Omit<PropsDoCadernoDaImplantacao, 'licao'>;

/* ── O plano ──────────────────────────────────────────────────────────────── */

function Plano({ ctx, mudar }: Props) {
  const p = ctx.plano;
  const editar = (parcial: Partial<typeof p>) => mudar(c => ({ ...c, plano: { ...c.plano, ...parcial } }));
  const decidir = (d: Decisao, o: string) => mudar(c => ({ ...c, plano: { ...c.plano, decisoes: { ...c.plano.decisoes, [d]: o } } }));
  const [implantando, setImplantando] = useState(false);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">O plano de implantação</h2>
      <div className="card p-4 text-sm">
        <p>
          Antes de existir servidor nenhum, o examinador aprova o plano: que projeto vai para o ar, onde ele roda, onde ficam o
          banco e as senhas, por que endereço o clube o acha, como as mudanças chegam lá e onde fica a cópia dos dados.
        </p>
      </div>

      <div className="card p-4 space-y-2" role="radiogroup" aria-label="O projeto">
        <h3 className="text-sm font-semibold">O projeto</h3>
        {PROJETOS_DA_IMPLANTACAO.map(x => (
          <label key={x.id} className="flex items-start gap-2 text-sm">
            <input type="radio" name="projeto" className="mt-1" checked={p.projeto === x.id} onChange={() => editar({ projeto: x.id })} />
            <span>
              <span className="font-semibold">{x.nome}</span>
              <span className="block text-xs" style={muted}>{x.detalhe}</span>
            </span>
          </label>
        ))}
      </div>

      {DECISOES.map(d => (
        <div key={d.id} className="card p-4 space-y-2" role="radiogroup" aria-label={d.nome}>
          <h3 className="text-sm font-semibold">{d.nome}</h3>
          {d.opcoes.map(o => (
            <label key={o.id} className="flex items-start gap-2 text-sm">
              <input type="radio" name={`decisao-${d.id}`} className="mt-1" checked={p.decisoes[d.id] === o.id} onChange={() => decidir(d.id, o.id)} />
              <span>{o.nome}</span>
            </label>
          ))}
        </div>
      ))}

      <div className="card p-4 flex flex-col gap-1">
        <label className="text-sm font-semibold" htmlFor="publico">Para quem o serviço fica no ar</label>
        <p className="text-xs" style={muted}>Quem vai abrir o almoxarifado, e o que muda para essas pessoas.</p>
        <textarea id="publico" className="input-field text-sm w-full" rows={3} value={p.publico} onChange={e => editar({ publico: e.target.value })} />
        <Contagem valor={p.publico} minimo={PALAVRAS_DO_PUBLICO_DA_IMPLANTACAO} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-sm"
          onClick={() => mudar(c => ({ ...c, plano: enviarPlano(c.plano, HOJE_DA_PROPOSTA_DA_IMPLANTACAO) }))}>
          Enviar para aprovação
        </button>
        <button type="button" className="btn-secondary text-sm" onClick={() => {
          setImplantando(true);
          if (!p.aprovadaEm) mudar(c => ({ ...c, comecouAntes: true }));
        }}>
          Começar a implantar
        </button>
      </div>

      {p.devolvida && (
        <div className="card p-4 text-sm" role="status">
          <p className="font-semibold mb-1">O examinador devolveu o plano</p>
          <p>{p.devolvida}</p>
        </div>
      )}
      {p.aprovadaEm && (
        <div className="card p-4 text-sm" role="status">
          <p className="font-semibold">Plano aprovado em {p.aprovadaEm.split('-').reverse().join('/')}.</p>
        </div>
      )}
      {implantando && (
        <div className="card p-4 text-sm" role="status">
          {ctx.comecouAntes
            ? 'A implantação começou antes da aprovação. Se o examinador mudar uma decisão, o servidor já montado é refeito.'
            : 'Implantação liberada: o plano já tinha voltado aprovado.'}
        </div>
      )}
    </div>
  );
}

/* ── A apresentação ──────────────────────────────────────────────────────── */

function Apresentacao({ ctx, mudar }: Props) {
  const total = minutosDoRoteiroDaImplantacao(ctx.roteiro);
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A apresentação</h2>
      <div className="card p-4 text-sm">
        <p>
          Quinze minutos com o examinador, e no meio deles o almoxarifado sai do ar e volta, lido do OPERACAO.md na frente
          dele. O que se mostra é o serviço sumindo de verdade e o manual devolvendo-o.
        </p>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">O roteiro</h3>
        {PARTES_DA_APRESENTACAO_DA_IMPLANTACAO.map(p => (
          <label key={p.id} className="flex items-center justify-between gap-3 text-sm">
            <span>{p.nome}</span>
            <span className="inline-flex items-center gap-1">
              <input type="number" min={0} max={MINUTOS_DA_APRESENTACAO_DA_IMPLANTACAO} className="input-field text-sm w-20"
                aria-label={`Minutos: ${p.nome}`} value={ctx.roteiro[p.id] ?? ''}
                onChange={e => {
                  const n = e.target.value === '' ? undefined : Math.max(0, Number(e.target.value));
                  mudar(c => ({ ...c, roteiro: { ...c.roteiro, [p.id]: n } }));
                }} />
              min
            </span>
          </label>
        ))}
        <p className="text-sm" role="status">Total: {total} de {MINUTOS_DA_APRESENTACAO_DA_IMPLANTACAO} minutos.</p>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">A restauração</h3>
        <div className="flex flex-col gap-1.5 text-sm" role="radiogroup" aria-label="Como derrubar o serviço">
          {COMO_DERRUBAR.map(x => (
            <label key={x.id} className="inline-flex items-start gap-2">
              <input type="radio" name="como-derrubar" className="mt-1" checked={ctx.comoDerrubar === x.id}
                onChange={() => mudar(c => ({ ...c, comoDerrubar: x.id }))} />
              {x.nome}
            </label>
          ))}
        </div>
        <label className="flex flex-col gap-1 text-xs">
          Os passos da restauração, um por linha, na ordem em que você vai fazer
          <textarea className="input-field text-sm" rows={7} aria-label="Os passos da restauração" value={ctx.ordem}
            onChange={e => mudar(c => ({ ...c, ordem: e.target.value }))} />
        </label>
      </div>
    </div>
  );
}
