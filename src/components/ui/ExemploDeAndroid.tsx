import { useMemo, useRef, useState } from 'react';
import { RotateCw, RotateCcw } from 'lucide-react';
import { AppAndroid } from '../../labs/appAndroid';
import { Celular, CSS_DO_FLUTTER, TelaDoAplicativo, type AcoesDaTela } from '../../labs/TelaDoFlutter';
import { projetoDoExemplo } from '../../labs/metasDaCcMb003';

/**
 * O exemplo de Android da teoria, rodando: o mesmo hospedeiro do
 * laboratório, num emulador ao lado do código. Ele responde ao toque e gira,
 * como o do laboratório. Mora num arquivo à parte para a teoria baixar o
 * simulador só quando um exemplo de Android aparece na tela.
 */
export default function ExemploDeAndroid({ codigo }: { codigo: string }) {
  const [vez, setVez] = useState(0);
  const [, setVersao] = useState(0);
  const app = useRef<AppAndroid | null>(null);
  useMemo(() => {
    app.current = new AppAndroid(projetoDoExemplo(codigo));
    app.current.abrir();
  }, [codigo, vez]); // eslint-disable-line react-hooks/exhaustive-deps
  const redesenhar = () => setVersao(v => v + 1);

  const acoes: AcoesDaTela = {
    aoTocar: id => { app.current?.tocar(id); redesenhar(); },
    aoTocarItem: () => undefined,
    aoDigitar: (id, t) => { app.current?.digitar(id, t); redesenhar(); },
    aoEnviar: () => undefined,
    aoVoltar: () => { app.current?.voltar(); redesenhar(); },
  };
  const a = app.current;
  const logs = a?.logcat.filter(l => !['Zygote', 'ActivityTaskManager', 'ActivityManager'].includes(l.tag)) ?? [];
  return (
    <div className="exf">
      <style>{CSS_DO_FLUTTER}</style>
      <style>{CSS_EXA}</style>
      <div className="exf-barra">
        <button type="button" onClick={() => { a?.girar(); redesenhar(); }}>
          <RotateCw size={13} aria-hidden /> Girar
        </button>
        <button type="button" onClick={() => setVez(v => v + 1)}>
          <RotateCcw size={13} aria-hidden /> Recomeçar
        </button>
      </div>
      <Celular aparelho="android" orientacao={a?.orientacao ?? 'retrato'} rotulo="Emulador com o exemplo rodando">
        {a?.erroDeCompilacao
          ? <div className="exf-erro">{a.erroDeCompilacao}</div>
          : <TelaDoAplicativo arvore={a?.arvore() ?? null} acoes={acoes} release />}
      </Celular>
      {logs.length > 0 && (
        <pre className="exf-console" aria-label="Logcat">{logs.map(l => `${l.nivel}  ${l.tag}  ${l.texto}`).join('\n')}</pre>
      )}
    </div>
  );
}

const CSS_EXA = `
.exf { display: flex; flex-direction: column; gap: 6px; width: 100%; max-width: 300px; }
.exf .fl-lugar-do-celular { max-width: 300px; }
.exf-barra { display: flex; gap: 6px; }
.exf-barra button { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; padding: 4px 8px; border-radius: 6px;
  border: 1px solid var(--color-border, #3A3F4B); background: transparent; color: inherit; cursor: pointer; }
.exf-erro { position: absolute; inset: 0; padding: 10px; background: #CC0000; color: #FFFF00; font: 11px ui-monospace, monospace; white-space: pre-wrap; overflow: auto; }
.exf-console { margin: 0; padding: 6px 8px; border-radius: 6px; background: #0C0F14; color: #D7DCE6; font: 11.5px ui-monospace, monospace; white-space: pre-wrap; max-height: 120px; overflow: auto; }
`;
