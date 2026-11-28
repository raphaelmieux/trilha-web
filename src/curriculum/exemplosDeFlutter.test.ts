import { describe, it, expect } from 'vitest';
import { VEREDAS, licoesDaVereda } from './veredas';
import { AppFlutter } from '../labs/appFlutter';
import { PUBSPEC_COM, linhaDoPacote } from '../labs/metasDaCcMb002';

/*
  Os exemplos de Flutter da teoria, rodados.

  O exemplo aparece num celular ao lado do código, e a lição descreve o que
  ele mostra. Escrever essa descrição de cabeça erra por pouco — um texto que
  o código não desenha, uma tela que só aparece depois de carregar —, e quem
  confere o próprio aplicativo contra um exemplo errado conclui que o dele é
  que está errado. É a regra de `exemplosDePython.test.ts`, com a tela no
  lugar da saída.
*/

const PUBSPEC = PUBSPEC_COM([linhaDoPacote('http'), linhaDoPacote('shared_preferences')]);
const vereda = VEREDAS.find(v => v.id === 'cc-mb002')!;
const topicos = licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.topicos : []));
const deFlutter = topicos.filter(t => t.exemploComo === 'flutter');

describe('os exemplos de Flutter da teoria', () => {
  it('existem — uma lista vazia aprovaria tudo calada', () => {
    expect(deFlutter.length).toBeGreaterThanOrEqual(15);
  });

  it.each(deFlutter.map(t => [t.id, t] as const))('%s compila, roda sem erro e mostra o que a lição diz', (_, t) => {
    const app = new AppFlutter({ 'lib/main.dart': t.exemplo!, 'pubspec.yaml': PUBSPEC });
    expect(app.erroDeCompilacao).toBeNull();
    /* O que a tela mostra nos três primeiros segundos: o relógio que começa
       em 0 s e a lista que chega depois do indicador contam os dois. */
    const tela = new Set(app.textos());
    for (let i = 0; i < 3; i++) {
      app.avancar(1000);
      app.textos().forEach(x => tela.add(x));
    }
    expect(app.console.filter(l => l.tipo === 'erro').map(l => l.texto)).toEqual([]);
    expect(t.exemploTela?.length).toBeGreaterThan(0);
    for (const texto of t.exemploTela!) expect([...tela]).toContain(texto);
  });

  it('só os exemplos de Flutter declaram a tela', () => {
    expect(topicos.filter(t => t.exemploTela && t.exemploComo !== 'flutter').map(t => t.id)).toEqual([]);
  });
});
