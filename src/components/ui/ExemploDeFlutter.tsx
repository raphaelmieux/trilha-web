import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, RotateCcw } from 'lucide-react';
import { AppFlutter, type Orientacao } from '../../labs/appFlutter';
import { Celular, CSS_DO_FLUTTER, TelaDoAplicativo, type AcoesDaTela } from '../../labs/TelaDoFlutter';
import { PUBSPEC_COM, linhaDoPacote } from '../../labs/metasDaCcMb002';

/**
 * O exemplo de Flutter da teoria, rodando: o mesmo hospedeiro do
 * laboratório, num celular ao lado do código. Ele responde ao toque, como o
 * do laboratório, porque a lição de estado e a de navegação só se entendem
 * tocando. Mora num arquivo à parte para a teoria baixar o simulador só
 * quando um exemplo de Flutter aparece na tela.
 */
export const PUBSPEC_DOS_EXEMPLOS = PUBSPEC_COM([linhaDoPacote('http'), linhaDoPacote('shared_preferences')]);

export default function ExemploDeFlutter({ codigo }: { codigo: string }) {
  const [orientacao, setOrientacao] = useState<Orientacao>('retrato');
  const [vez, setVez] = useState(0);
  const [, setVersao] = useState(0);
  const app = useRef<AppFlutter | null>(null);
  useMemo(() => {
    app.current = new AppFlutter({ 'lib/main.dart': codigo, 'pubspec.yaml': PUBSPEC_DOS_EXEMPLOS }, { orientacao: 'retrato' });
  }, [codigo, vez]); // eslint-disable-line react-hooks/exhaustive-deps
  const redesenhar = () => setVersao(v => v + 1);

  const proximo = app.current?.proximoEvento ?? null;
  useEffect(() => {
    if (proximo === null) return undefined;
    const espera = Math.max(16, Math.min(proximo, 1000));
    const t = setTimeout(() => { app.current?.avancar(espera); setVersao(v => v + 1); }, espera);
    return () => clearTimeout(t);
  });

  const acoes: AcoesDaTela = {
    aoTocar: id => { app.current?.tocar(id); redesenhar(); },
    aoTocarItem: (id, i) => { app.current?.tocarItem(id, i); redesenhar(); },
    aoDigitar: (id, t) => { app.current?.digitar(id, t); redesenhar(); },
    aoEnviar: id => { app.current?.enviar(id); redesenhar(); },
    aoVoltar: () => { app.current?.voltar(); redesenhar(); },
  };
  const a = app.current;
  const saida = a?.console.filter(l => l.tipo !== 'sistema') ?? [];
  return (
    <div className="exf">
      <style>{CSS_DO_FLUTTER}</style>
      <style>{CSS_EXF}</style>
      <div className="exf-barra">
        <button type="button" onClick={() => { a?.girar(); setOrientacao(o => (o === 'retrato' ? 'paisagem' : 'retrato')); }}>
          <RotateCw size={13} aria-hidden /> Girar
        </button>
        <button type="button" onClick={() => { setOrientacao('retrato'); setVez(v => v + 1); }}>
          <RotateCcw size={13} aria-hidden /> Recomeçar
        </button>
      </div>
      <Celular aparelho="android" orientacao={orientacao} rotulo="Celular com o exemplo rodando">
        {a?.erroDeCompilacao
          ? <div className="exf-erro">{a.erroDeCompilacao}</div>
          : <TelaDoAplicativo arvore={a?.arvore() ?? null} acoes={acoes} />}
      </Celular>
      {saida.length > 0 && (
        <pre className="exf-console" aria-label="Console">{saida.map(l => l.texto).join('\n')}</pre>
      )}
    </div>
  );
}

const CSS_EXF = `
.exf { display: flex; flex-direction: column; gap: 6px; width: 100%; max-width: 300px; }
.exf .fl-lugar-do-celular { max-width: 300px; }
.exf-barra { display: flex; gap: 6px; }
.exf-barra button { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; padding: 4px 8px; border-radius: 6px;
  border: 1px solid var(--color-border, #3A3F4B); background: transparent; color: inherit; cursor: pointer; }
.exf-erro { position: absolute; inset: 0; padding: 10px; background: #CC0000; color: #FFFF00; font: 11px ui-monospace, monospace; white-space: pre-wrap; overflow: auto; }
.exf-console { margin: 0; padding: 6px 8px; border-radius: 6px; background: #0C0F14; color: #D7DCE6; font: 11.5px ui-monospace, monospace; white-space: pre-wrap; max-height: 120px; overflow: auto; }
`;
