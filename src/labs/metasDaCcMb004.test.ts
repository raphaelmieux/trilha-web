import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_MB004, contextoInicial, rodar, abrir, MAIN, TELA, type LicaoDaCcMb004 } from './metasDaCcMb004';
import { contextoDaReferencia } from './referenciasDaCcMb004';
import { errosDeCompilacao } from './appIos';

/*
  Os sete laboratórios da CC-MB004: nenhuma tarefa abre verde, a solução de
  referência fecha todas, e a armadilha de cada um acontece de verdade.
*/

const LICOES = Object.keys(LICOES_DA_CC_MB004) as LicaoDaCcMb004[];

describe('os laboratórios da CC-MB004', () => {
  it('são sete, como a tabela de laboratórios previstos promete', () => {
    expect(LICOES.length).toBe(7);
  });

  it.each(LICOES)('%s: nenhuma tarefa abre verde', l => {
    const ctx = contextoInicial(l);
    expect(LICOES_DA_CC_MB004[l].metas.filter(m => m.feita(ctx)).map(m => m.id)).toEqual([]);
  });

  it.each(LICOES)('%s: a solução de referência fecha todas', l => {
    const ctx = contextoDaReferencia(l);
    expect(LICOES_DA_CC_MB004[l].metas.filter(m => !m.feita(ctx)).map(m => m.id)).toEqual([]);
  });

  it.each(LICOES)('%s: toda tarefa tem passo a passo', l => {
    for (const m of LICOES_DA_CC_MB004[l].metas) expect(m.passos.length, m.id).toBeGreaterThan(0);
  });
});

describe('as armadilhas acontecem', () => {
  it('opcional: o ! derruba o programa na idade por extenso', () => {
    const ctx = { ...contextoInicial('opcional'), arquivos: { [MAIN]: LICOES_DA_CC_MB004.opcional.arquivos[MAIN].replace('print(nome)', 'print("\\(nome) (\\(apelido)) — \\(idade) anos")') } };
    expect(rodar(ctx, ['Ana', 'Nana', '12']).saida).toBe('Ana (Nana) — 12 anos\n');
    const r = rodar(ctx, ['Caio', 'Cacá', 'doze']);
    expect(r.caiu).toBe(true);
    expect(r.erro).toBe('clube/main.swift:18: Fatal error: Unexpectedly found nil while unwrapping an Optional value');
  });

  it('estrutura: com a ficha classe, a cópia muda junto; com a unidade estrutura, a da Bia não muda', () => {
    const r = rodar(contextoInicial('estrutura'));
    expect(r.saida).toBe('Antes: 2 especialidade(s)\nAgora: 2 especialidade(s)\nConselheiro da Ana: Tio Davi\nConselheiro da Bia: Tia Rute\n');
  });

  it('estado: sem @State não compila; com @State e a linha com estado próprio, marca e não conta', () => {
    const arquivos = LICOES_DA_CC_MB004.estado.arquivos;
    expect(errosDeCompilacao(arquivos)[0]).toBe("ContentView.swift:32:25: error: cannot assign to property: 'self' is immutable");
    const comState = { ...arquivos, [TELA]: arquivos[TELA].replace('    var presentes', '    @State private var presentes') };
    const app = abrir({ ...contextoInicial('estado'), arquivos: comState })!;
    expect(app).not.toBeNull();
    app.alternar(app.acharTocavel('Ana', 'Toggle')!);
    expect(app.textos()).toContain('Presentes: 0');
  });
});
