import { describe, it, expect } from 'vitest';
import { VEREDAS, licoesDaVereda } from './veredas';
import { AppAndroid } from '../labs/appAndroid';
import { projetoDoExemplo } from '../labs/metasDaCcMb003';

/*
  Os exemplos de Android da teoria, rodados no hospedeiro do laboratório.

  O exemplo aparece num emulador ao lado do código, e a lição descreve o que
  ele mostra. É a regra dos exemplos de Flutter: a lição não pode descrever
  uma tela que o código não desenha. O CI ainda compila cada um num projeto
  Android de verdade.
*/

const vereda = VEREDAS.find(v => v.id === 'cc-mb003')!;
const topicos = licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.topicos : []));
const deAndroid = topicos.filter(t => t.exemploComo === 'android');

describe('os exemplos de Android da teoria', () => {
  it('existem — uma lista vazia aprovaria tudo calada', () => {
    expect(deAndroid.length).toBeGreaterThanOrEqual(8);
  });

  it.each(deAndroid.map(t => [t.id, t] as const))('%s compila, abre e mostra o que a lição diz', (_, t) => {
    const app = new AppAndroid(projetoDoExemplo(t.exemplo!));
    expect(app.erroDeCompilacao).toBeNull();
    app.abrir();
    expect(app.estado).toBe('aberto');
    expect(app.logcat.filter(l => l.nivel === 'E')).toEqual([]);
    expect(t.exemploTela?.length).toBeGreaterThan(0);
    const tela = [...app.textos(), ...app.campos().map(c => c.rotulo)];
    for (const texto of t.exemploTela!) expect(tela).toContain(texto);
  });
});
