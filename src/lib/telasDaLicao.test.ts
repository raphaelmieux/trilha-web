import { describe, it, expect } from 'vitest';
import { marcadoresDeTelas, partirNasTelas } from './telasDaLicao';

describe('as telas no meio da teoria de trilha', () => {
  const texto = '<h2>A</h2>\n<div data-telas="um"></div>\n<p>B</p>\n<div data-telas="dois"></div>\n';

  it('parte o HTML nos marcadores, na ordem, sem pedaço vazio', () => {
    expect(partirNasTelas(texto)).toEqual([
      { html: '<h2>A</h2>\n' }, { telas: 'um' }, { html: '\n<p>B</p>\n' }, { telas: 'dois' },
    ]);
  });

  it('sem marcador, o texto inteiro é um pedaço só — a lição de antes não muda', () => {
    expect(partirNasTelas('<p>só texto</p>')).toEqual([{ html: '<p>só texto</p>' }]);
  });

  it('acha os ids marcados', () => {
    expect(marcadoresDeTelas(texto)).toEqual(['um', 'dois']);
  });
});
