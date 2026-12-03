import { useMemo, useRef, useState } from 'react';
import { RotateCw, RotateCcw } from 'lucide-react';
import { AppIos } from '../../labs/appIos';
import { Celular, CSS_DO_FLUTTER } from '../../labs/TelaDoFlutter';
import { TelaDoIos, CSS_DO_IOS, type AcoesDoIos } from '../../labs/TelaDoSwiftUI';
import { projetoDoExemplo } from '../../labs/metasDaCcMb004';

/**
 * O exemplo de SwiftUI da teoria, rodando: o mesmo hospedeiro do
 * laboratório, num simulador de iPhone ao lado do código. Ele responde ao
 * toque e gira, como o do laboratório. Mora num arquivo à parte para a teoria
 * baixar o simulador só quando um exemplo de SwiftUI aparece na tela.
 */
export default function ExemploDeSwiftUI({ codigo }: { codigo: string }) {
  const [vez, setVez] = useState(0);
  const [, setVersao] = useState(0);
  const app = useRef<AppIos | null>(null);
  useMemo(() => {
    app.current = new AppIos(projetoDoExemplo(codigo));
    app.current.abrir();
  }, [codigo, vez]); // eslint-disable-line react-hooks/exhaustive-deps
  const redesenhar = () => setVersao(v => v + 1);

  const acoes: AcoesDoIos = {
    aoTocar: id => { app.current?.tocar(id); redesenhar(); },
    aoAlternar: id => { app.current?.alternar(id); redesenhar(); },
    aoDigitar: (id, t) => { app.current?.digitar(id, t); redesenhar(); },
    aoPasso: (id, d) => { app.current?.passo(id, d); redesenhar(); },
    aoVoltar: () => { app.current?.voltar(); redesenhar(); },
  };
  const a = app.current;
  return (
    <div className="exs">
      <style>{CSS_DO_FLUTTER}</style>
      <style>{CSS_DO_IOS}</style>
      <style>{CSS_EXS}</style>
      <div className="exs-barra">
        <button type="button" onClick={() => { a?.girar(); redesenhar(); }}>
          <RotateCw size={13} aria-hidden /> Girar
        </button>
        <button type="button" onClick={() => setVez(v => v + 1)}>
          <RotateCcw size={13} aria-hidden /> Recomeçar
        </button>
      </div>
      <Celular aparelho="iphone" orientacao={a?.orientacao ?? 'retrato'} rotulo="Simulador de iPhone com o exemplo rodando">
        {a?.erroDeCompilacao
          ? <div className="exs-erro">{a.erroDeCompilacao}</div>
          : a?.estado === 'aberto' ? <TelaDoIos arvore={a.arvore()} acoes={acoes} /> : null}
      </Celular>
      {!!a?.console.length && (
        <pre className="exs-console" aria-label="Console">{a.console.map(l => l.texto).join('\n')}</pre>
      )}
    </div>
  );
}

const CSS_EXS = `
.exs { display: flex; flex-direction: column; gap: 6px; width: 100%; max-width: 300px; }
.exs .fl-lugar-do-celular { max-width: 300px; }
.exs-barra { display: flex; gap: 6px; }
.exs-barra button { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; padding: 4px 8px; border-radius: 6px;
  border: 1px solid var(--color-border, #3A3F4B); background: transparent; color: inherit; cursor: pointer; }
.exs-erro { position: absolute; inset: 0; padding: 10px; background: #1E1E1E; color: #FF6B60; font: 11px ui-monospace, monospace; white-space: pre-wrap; overflow: auto; }
.exs-console { margin: 0; padding: 6px 8px; border-radius: 6px; background: #0C0F14; color: #D7DCE6; font: 11.5px ui-monospace, monospace; white-space: pre-wrap; max-height: 120px; overflow: auto; }
`;
