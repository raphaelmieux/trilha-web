import { describe, it, expect } from 'vitest';
import { VEREDAS, licoesDaVereda } from './veredas';
import { AppIos } from '../labs/appIos';
import { projetoDoExemplo } from '../labs/metasDaCcMb004';

/*
  Os exemplos de SwiftUI da teoria, rodados no hospedeiro do laboratório.

  O exemplo aparece num simulador de iPhone ao lado do código, e a lição
  descreve o que ele mostra. É a regra dos exemplos de Flutter e de Android:
  a lição não pode descrever uma tela que o código não desenha. O CI ainda
  compila cada um com o Xcode de verdade, num Mac.
*/

const vereda = VEREDAS.find(v => v.id === 'cc-mb004')!;
const topicos = licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.topicos : []));
const deSwiftUI = topicos.filter(t => t.exemploComo === 'swiftui');

describe('os exemplos de SwiftUI da teoria', () => {
  it('existem — uma lista vazia aprovaria tudo calada', () => {
    expect(deSwiftUI.length).toBeGreaterThanOrEqual(7);
  });

  it.each(deSwiftUI.map(t => [t.id, t] as const))('%s compila, abre e mostra o que a lição diz', (_, t) => {
    const app = new AppIos(projetoDoExemplo(t.exemplo!));
    expect(app.erroDeCompilacao).toBeNull();
    app.abrir();
    expect(app.estado).toBe('aberto');
    expect(app.queda).toBeNull();
    expect(t.exemploTela?.length).toBeGreaterThan(0);
    const tela = app.textos();
    for (const texto of t.exemploTela!) expect(tela).toContain(texto);
  });

  it('o exemplo do ciclo de vida escreve no console o que a lição manda olhar', () => {
    const t = deSwiftUI.find(x => x.id === 'ciclo-de-vida')!;
    const app = new AppIos(projetoDoExemplo(t.exemplo!));
    app.abrir();
    const alvo = app.acharTocavel('Ver o resumo');
    expect(alvo).toBeTruthy();
    app.tocar(alvo!);
    app.voltar();
    expect(app.console.map(l => l.texto)).toEqual(
      expect.arrayContaining(['chamada apareceu', 'chamada sumiu', 'resumo apareceu', 'resumo sumiu']));
  });
});
