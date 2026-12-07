import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { palavrasDe } from './projetoDeDesign';
import {
  APARELHOS, CONDUCOES, DIFICULDADES_PEDIDAS, HOJE_DA_PROPOSTA_DAS_SAIDAS, MINUTOS_DA_APRESENTACAO, NO_APARELHO,
  PALAVRAS_DA_DIFICULDADE, PALAVRAS_DA_FONTE, PALAVRAS_DA_JUSTIFICATIVA, PALAVRAS_DO_PROBLEMA, PALAVRAS_DO_QUE_A_TELA_MOSTRA,
  PARTES_DA_APRESENTACAO, PERMISSOES, RECURSOS, TESTADORES, enviarProposta, minutosDoRoteiro,
  type ContextoDoCadernoDaCcMb005, type Dificuldade, type LicaoDoCadernoDaCcMb005, type Permissao, type TelaDoAplicativo,
} from './projetoDeAplicativo';

/**
 * O caderno da CC-MB005: a proposta, com o mapa de telas e as permissões, e
 * o teste de uso com a apresentação.
 *
 * Nada daqui julga, pela regra do caderno da CC006: o caderno mostra o que se
 * pediu e conta palavras, e quem diz se está feito é a lista de tarefas. A
 * única voz que devolve alguma coisa é a do examinador, ao receber a
 * proposta.
 */

export interface PropsDoCadernoDoProjetoDeAplicativo {
  ctx: ContextoDoCadernoDaCcMb005;
  mudar: (f: (c: ContextoDoCadernoDaCcMb005) => ContextoDoCadernoDaCcMb005) => void;
  licao: LicaoDoCadernoDaCcMb005;
}

function Contagem({ valor, minimo }: { valor: string; minimo: number }) {
  const n = palavrasDe(valor).length;
  return <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>{n} {n === 1 ? 'palavra' : 'palavras'} · mínimo {minimo}</span>;
}

export function CadernoDoProjetoDeAplicativo({ ctx, mudar, licao }: PropsDoCadernoDoProjetoDeAplicativo) {
  switch (licao) {
    case 'proposta': return <Proposta ctx={ctx} mudar={mudar} />;
    case 'teste': return <Teste ctx={ctx} mudar={mudar} />;
    default: {
      const naoTratada: never = licao;
      throw new Error(`lição sem caderno: ${naoTratada}`);
    }
  }
}

type Props = Omit<PropsDoCadernoDoProjetoDeAplicativo, 'licao'>;

const muted = { color: 'var(--color-text-muted)' };

/* ── A proposta ───────────────────────────────────────────────────────────── */

function Proposta({ ctx, mudar }: Props) {
  const p = ctx.proposta;
  const editar = (parcial: Partial<typeof p>) => mudar(c => ({ ...c, proposta: { ...c.proposta, ...parcial } }));
  const editarTela = (id: string, f: (t: TelaDoAplicativo) => TelaDoAplicativo) =>
    mudar(c => ({ ...c, proposta: { ...c.proposta, telas: c.proposta.telas.map(t => (t.id === id ? f(t) : t)) } }));
  const [nome, setNome] = useState('');
  const [programando, setProgramando] = useState(false);

  const acrescentar = () => {
    const texto = nome.trim();
    if (!texto) return;
    mudar(c => {
      const id = `t${c.proposta.telas.reduce((m, t) => Math.max(m, Number(t.id.slice(1)) || 0), 0) + 1}`;
      return { ...c, proposta: { ...c.proposta, telas: [...c.proposta.telas, { id, nome: texto, mostra: '', leva: [], recebe: '' }] } };
    });
    setNome('');
  };

  const pedida = (id: Permissao) => p.permissoes.find(x => x.id === id);
  const marcarPermissao = (id: Permissao, sim: boolean) => mudar(c => ({
    ...c,
    proposta: {
      ...c.proposta,
      permissoes: sim ? [...c.proposta.permissoes, { id, tela: c.proposta.telas[0]?.id ?? '', justificativa: '' }] : c.proposta.permissoes.filter(x => x.id !== id),
    },
  }));
  const editarPermissao = (id: Permissao, parcial: { tela?: string; justificativa?: string }) => mudar(c => ({
    ...c, proposta: { ...c.proposta, permissoes: c.proposta.permissoes.map(x => (x.id === id ? { ...x, ...parcial } : x)) },
  }));

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">A proposta do aplicativo</h2>
      <div className="card p-4 text-sm space-y-2">
        <p>
          O aplicativo desta vereda é seu, na plataforma que você escolher. A proposta vem antes da primeira linha:
          o examinador precisa aprovar o problema, o público, o mapa de telas e as permissões que o aplicativo vai pedir.
        </p>
      </div>

      <div className="card p-4 space-y-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-semibold" htmlFor="problema">O problema</label>
          <p className="text-xs" style={muted}>O que acontece hoje, e o que muda com o aplicativo.</p>
          <textarea id="problema" className="input-field text-sm w-full" rows={3} value={p.problema} onChange={e => editar({ problema: e.target.value })} />
          <Contagem valor={p.problema} minimo={PALAVRAS_DO_PROBLEMA} />
        </div>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          O público-alvo
          <input className="input-field text-sm font-normal" aria-label="O público-alvo" value={p.publico}
            onChange={e => editar({ publico: e.target.value })} placeholder="Quem vai usar o aplicativo" />
        </label>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">O mapa de telas</h3>
        <p className="text-xs" style={muted}>
          A primeira tela é a que abre ao tocar no ícone. Em cada uma, marque as telas a que ela leva, e diga o que ela recebe de quem a abre.
        </p>
        {p.telas.length === 0 && <p className="text-xs" style={muted}>Nenhuma tela ainda.</p>}
        {p.telas.map((t, i) => (
          <div key={t.id} className="mb5-tela" aria-label={`Tela ${t.nome}`}>
            <div className="flex items-center gap-2">
              <strong className="text-sm flex-1">{i === 0 ? 'Entrada · ' : ''}{t.nome}</strong>
              <button type="button" className="btn-secondary text-xs px-2 py-1" aria-label={`Tirar a tela ${t.nome}`}
                onClick={() => mudar(c => ({
                  ...c,
                  proposta: {
                    ...c.proposta,
                    telas: c.proposta.telas.filter(x => x.id !== t.id).map(x => ({ ...x, leva: x.leva.filter(y => y !== t.id) })),
                    permissoes: c.proposta.permissoes.map(x => (x.tela === t.id ? { ...x, tela: '' } : x)),
                  },
                }))}>
                <X className="w-3 h-3" />
              </button>
            </div>
            <label className="flex flex-col gap-1 text-xs">
              O que ela mostra
              <input className="input-field text-sm" aria-label={`O que a tela ${t.nome} mostra`} value={t.mostra}
                onChange={e => editarTela(t.id, x => ({ ...x, mostra: e.target.value }))} />
              <Contagem valor={t.mostra} minimo={PALAVRAS_DO_QUE_A_TELA_MOSTRA} />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              O que ela recebe de quem a abre (deixe em branco se nada)
              <input className="input-field text-sm" aria-label={`O que a tela ${t.nome} recebe`} value={t.recebe}
                onChange={e => editarTela(t.id, x => ({ ...x, recebe: e.target.value }))} />
            </label>
            {p.telas.length > 1 && (
              <div className="flex flex-wrap items-center gap-3 text-xs" role="group" aria-label={`Telas a que ${t.nome} leva`}>
                <span>Leva a:</span>
                {p.telas.filter(x => x.id !== t.id).map(x => (
                  <label key={x.id} className="inline-flex items-center gap-1">
                    <input type="checkbox" checked={t.leva.includes(x.id)}
                      onChange={e => editarTela(t.id, y => ({ ...y, leva: e.target.checked ? [...y.leva, x.id] : y.leva.filter(z => z !== x.id) }))} />
                    {x.nome}
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="flex gap-2">
          <input className="input-field text-sm flex-1" aria-label="Nome da nova tela" value={nome} placeholder="Ex.: Feriados"
            onChange={e => setNome(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); acrescentar(); } }} />
          <button type="button" className="btn-secondary text-sm inline-flex items-center gap-1" onClick={acrescentar}>
            <Plus className="w-3.5 h-3.5" /> Acrescentar tela
          </button>
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">Os dados de fora e o recurso do aparelho</h3>
        <label className="flex flex-col gap-1 text-xs">
          De onde vêm os dados de fora
          <input className="input-field text-sm" aria-label="De onde vêm os dados de fora" value={p.fonteExterna}
            onChange={e => editar({ fonteExterna: e.target.value })} />
          <Contagem valor={p.fonteExterna} minimo={PALAVRAS_DA_FONTE} />
        </label>
        <div className="flex flex-col gap-1.5 text-sm" role="radiogroup" aria-label="O recurso do aparelho">
          <span className="text-xs">O recurso do aparelho</span>
          {RECURSOS.map(r => (
            <label key={r.id} className="inline-flex items-center gap-2">
              <input type="radio" name="recurso" checked={p.recurso === r.id} onChange={() => editar({ recurso: r.id })} />
              {r.nome}
            </label>
          ))}
        </div>
      </div>

      <div className="card p-4 space-y-3">
        <h3 className="text-sm font-semibold">As permissões</h3>
        <p className="text-xs" style={muted}>Marque cada permissão que o aplicativo vai pedir, a tela em que ela é usada, e para quê.</p>
        {PERMISSOES.map(x => {
          const atual = pedida(x.id);
          return (
            <div key={x.id} className="mb5-permissao">
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!atual} onChange={e => marcarPermissao(x.id, e.target.checked)} />
                {x.nome}
              </label>
              {atual && (
                <div className="flex flex-col gap-2 pl-6">
                  <label className="flex flex-col gap-1 text-xs">
                    Usada na tela
                    <select className="input-field text-sm" aria-label={`Tela da permissão ${x.nome}`} value={atual.tela}
                      onChange={e => editarPermissao(x.id, { tela: e.target.value })}>
                      <option value="">Escolha…</option>
                      {p.telas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs">
                    Para quê
                    <input className="input-field text-sm" aria-label={`Para que a permissão ${x.nome}`} value={atual.justificativa}
                      onChange={e => editarPermissao(x.id, { justificativa: e.target.value })} />
                    <Contagem valor={atual.justificativa} minimo={PALAVRAS_DA_JUSTIFICATIVA} />
                  </label>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary text-sm"
          onClick={() => mudar(c => ({ ...c, proposta: enviarProposta(c.proposta, HOJE_DA_PROPOSTA_DAS_SAIDAS) }))}>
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
            ? 'A programação começou antes da aprovação. Se o examinador pedir outra tela, ou cortar uma permissão, o código já escrito vai para o lixo.'
            : 'Programação liberada: a proposta já tinha voltado aprovada.'}
        </div>
      )}
      <style>{CSS_DO_CADERNO}</style>
    </div>
  );
}

/* ── O teste de uso e a apresentação ─────────────────────────────────────── */

function Teste({ ctx, mudar }: Props) {
  const total = minutosDoRoteiro(ctx.roteiro);
  const editarDificuldade = (i: number, parcial: Partial<Dificuldade>) =>
    mudar(c => ({ ...c, dificuldades: c.dificuldades.map((d, j) => (j === i ? { ...d, ...parcial } : d)) }));
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h2 className="text-lg font-semibold">O teste de uso</h2>

      <div className="card p-4 space-y-3" role="group" aria-labelledby="quem">
        <h3 id="quem" className="text-sm font-semibold">Quem testa</h3>
        <div className="flex flex-col gap-1.5">
          {TESTADORES.map(x => (
            <label key={x.id} className="inline-flex items-center gap-2 text-sm">
              <input type="radio" name="testador" checked={ctx.testador === x.id} onChange={() => mudar(c => ({ ...c, testador: x.id }))} />
              {x.nome}
            </label>
          ))}
        </div>
        <h3 className="text-sm font-semibold pt-2">Como conduzir</h3>
        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Como conduzir">
          {CONDUCOES.map(x => (
            <label key={x.id} className="inline-flex items-center gap-2 text-sm">
              <input type="radio" name="conducao" checked={ctx.conducao === x.id} onChange={() => mudar(c => ({ ...c, conducao: x.id }))} />
              {x.nome}
            </label>
          ))}
        </div>
      </div>

      {ctx.dificuldades.map((d, i) => (
        <div key={i} className="card p-4 space-y-2" aria-label={`Dificuldade ${i + 1}`}>
          <h3 className="text-sm font-semibold">Dificuldade {i + 1} de {DIFICULDADES_PEDIDAS}</h3>
          <label className="flex flex-col gap-1 text-xs">
            Em que tela
            <input className="input-field text-sm" aria-label={`Tela da dificuldade ${i + 1}`} value={d.onde} onChange={e => editarDificuldade(i, { onde: e.target.value })} />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            O que a pessoa tentou fazer
            <input className="input-field text-sm" aria-label={`O que tentou na dificuldade ${i + 1}`} value={d.tentou} onChange={e => editarDificuldade(i, { tentou: e.target.value })} />
            <Contagem valor={d.tentou} minimo={PALAVRAS_DA_DIFICULDADE} />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            O que aconteceu
            <input className="input-field text-sm" aria-label={`O que aconteceu na dificuldade ${i + 1}`} value={d.aconteceu} onChange={e => editarDificuldade(i, { aconteceu: e.target.value })} />
            <Contagem valor={d.aconteceu} minimo={PALAVRAS_DA_DIFICULDADE} />
          </label>
          <label className="flex flex-col gap-1 text-xs">
            O que mudou no aplicativo depois
            <input className="input-field text-sm" aria-label={`O que mudou depois da dificuldade ${i + 1}`} value={d.mudou} onChange={e => editarDificuldade(i, { mudou: e.target.value })} />
            <Contagem valor={d.mudou} minimo={PALAVRAS_DA_DIFICULDADE} />
          </label>
        </div>
      ))}

      <h2 className="text-lg font-semibold pt-2">A apresentação</h2>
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

      <div className="card p-4 space-y-3" role="group" aria-labelledby="aparelho">
        <h3 id="aparelho" className="text-sm font-semibold">Em que aparelho</h3>
        <div className="flex flex-col gap-1.5">
          {APARELHOS.map(x => (
            <label key={x.id} className="inline-flex items-center gap-2 text-sm">
              <input type="radio" name="aparelho" checked={ctx.aparelho === x.id} onChange={() => mudar(c => ({ ...c, aparelho: x.id }))} />
              {x.nome}
            </label>
          ))}
        </div>
        <h3 className="text-sm font-semibold pt-2">O que mostrar nele</h3>
        <div className="flex flex-col gap-1.5" role="group" aria-label="O que mostrar no aparelho">
          {NO_APARELHO.map(x => (
            <label key={x.id} className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={ctx.noAparelho.includes(x.id)}
                onChange={e => mudar(c => ({
                  ...c,
                  noAparelho: e.target.checked ? [...new Set([...c.noAparelho, x.id])] : c.noAparelho.filter(y => y !== x.id),
                }))} />
              {x.nome}
            </label>
          ))}
        </div>
      </div>
      <style>{CSS_DO_CADERNO}</style>
    </div>
  );
}

const CSS_DO_CADERNO = `
.mb5-tela { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid var(--color-border); border-radius: 10px; }
.mb5-permissao { display: flex; flex-direction: column; gap: 6px; padding: 8px 0; border-bottom: 1px solid var(--color-border); }
.mb5-permissao:last-child { border-bottom: 0; }
`;
