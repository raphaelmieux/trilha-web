import { describe, it, expect } from 'vitest';
import { getAllSpecialties } from './index';
import { VEREDAS } from './veredas';
import {
  LABORATORIOS_PREVISTOS, laboratoriosDaTrilha, laboratoriosDaVereda, tiposDeLaboratorioDaTrilha,
} from './laboratoriosPrevistos';

/*
  O número de laboratórios de cada percurso anunciado é compromisso: a Faixa
  reserva o lugar dos satélites antes de a lição existir.

  Duas formas de errar, as duas caladas. A anunciada sem número fica sem
  satélite nenhum reservado, e a Faixa parece completa com um buraco que não
  se vê. E a que abre com outro número desloca o anel inteiro dela, sem nada
  reprovar — a Faixa de quem já a via muda de desenho.
*/
const TRILHAS = getAllSpecialties();
const CODIGOS = [...TRILHAS.map(t => t.code), ...VEREDAS.map(v => v.code)];

describe('laboratórios previstos', () => {
  /*
    Com a HM090 aberta não sobrou anunciada nenhuma, e a lista vazia aqui é o
    fim do plano, e não um filtro quebrado. A guarda contra conferir nada mudou
    de lugar: está no teste de baixo, que precisa ter conferido todo número
    da tabela, aberto ou anunciado.
  */
  it('toda trilha e vereda anunciada tem o seu número', () => {
    const anunciadas = [...TRILHAS.filter(t => t.emConstrucao), ...VEREDAS.filter(v => v.emConstrucao)];
    for (const p of anunciadas) {
      expect(LABORATORIOS_PREVISTOS[p.code], `${p.code} anunciada sem laboratórios previstos`).toBeGreaterThan(0);
    }
  });

  it('nenhum número sobra para um percurso que não existe', () => {
    for (const codigo of Object.keys(LABORATORIOS_PREVISTOS)) {
      expect(CODIGOS, `${codigo} tem previsão e não está no registro`).toContain(codigo);
    }
  });

  /* Abrir com outro número é permitido, mas não calado: muda-se a tabela junto. */
  it('o percurso que abriu tem exatamente os laboratórios que previu', () => {
    const conferidos: string[] = [];
    for (const t of TRILHAS.filter(t => !t.emConstrucao && t.code in LABORATORIOS_PREVISTOS)) {
      expect(laboratoriosDaTrilha(t), `${t.code} abriu com outro número de laboratórios`).toBe(LABORATORIOS_PREVISTOS[t.code]);
      conferidos.push(t.code);
    }
    for (const v of VEREDAS.filter(v => !v.emConstrucao && v.code in LABORATORIOS_PREVISTOS)) {
      expect(laboratoriosDaVereda(v), `${v.code} abriu com outro número de laboratórios`).toBe(LABORATORIOS_PREVISTOS[v.code]);
      conferidos.push(v.code);
    }
    /* Todo número da tabela é conferido aqui, aberto, ou acima, anunciado: nenhum fica de fora. */
    const anunciados = CODIGOS.filter(c => c in LABORATORIOS_PREVISTOS && !conferidos.includes(c));
    expect(conferidos.length, 'nenhum percurso aberto conferido: a trava não conferiria nada').toBeGreaterThan(0);
    expect(conferidos.length + anunciados.length).toBe(Object.keys(LABORATORIOS_PREVISTOS).length);
  });
});

/*
  Cada tipo de laboratório pertence a uma trilha só.

  A insígnia do laboratório de trilha é `lab_<tipo>`, do tipo e não da lição.
  Um tipo em duas trilhas rende uma insígnia só para as duas, e o pin dela não
  tem como orbitar dois patches na Faixa: uma das trilhas fica com um satélite
  a menos, e quem venceu o laboratório nela não vê nada acender. O motor pode
  ser o mesmo — a redação guiada serve a três trilhas —; o tipo, não.
*/
describe('tipo de laboratório exclusivo por trilha', () => {
  it('nenhum tipo aparece em duas trilhas', () => {
    const dono = new Map<string, string>();
    const repetidos: string[] = [];
    for (const t of TRILHAS) {
      for (const tipo of tiposDeLaboratorioDaTrilha(t)) {
        const outra = dono.get(tipo);
        if (outra) repetidos.push(`${tipo} em ${outra} e ${t.code}`);
        else dono.set(tipo, t.code);
      }
    }
    expect(dono.size, 'nenhum laboratório lido: a trava não conferiria nada').toBeGreaterThan(20);
    expect(repetidos).toEqual([]);
  });
});
