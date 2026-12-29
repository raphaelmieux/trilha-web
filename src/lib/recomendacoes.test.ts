import { describe, it, expect } from 'vitest';
import { VEREDAS_RECOMENDADAS } from '../curriculum/recomendacoes';
import { recomendacoesDaTrilha, veredasQueFaltam, trilhaTravada } from './recomendacoes';
import { VEREDAS, veredasAbertas } from '../curriculum/veredas';
import { getAllSpecialties, getOpenSpecialties } from '../curriculum';

const idsDeVeredas = new Set(VEREDAS.map(v => v.id));
const idsAbertas = new Set(veredasAbertas().map(v => v.id));
const todas = Object.entries(VEREDAS_RECOMENDADAS);

describe('a tabela aponta para coisas que existem', () => {
  it('toda vereda recomendada existe no registro', () => {
    const perdidas = todas.flatMap(([trilha, rs]) =>
      rs.filter(r => !idsDeVeredas.has(r.vereda)).map(r => `${trilha} → ${r.vereda}`));
    expect(perdidas).toEqual([]);
  });

  it('toda trilha citada existe, aberta ou anunciada', () => {
    const conhecidas = new Set(getAllSpecialties().map(s => s.code));
    const perdidas = todas.map(([t]) => t).filter(t => !conhecidas.has(t));
    expect(perdidas).toEqual([]);
  });

  it('nenhuma recomendação se repete dentro da mesma trilha', () => {
    for (const [trilha, rs] of todas) {
      expect(new Set(rs.map(r => r.vereda)).size, trilha).toBe(rs.length);
    }
  });

  /* A recomendação comum é só o emblema; a essencial aparece na tela da trilha
     trancada, e ali quem está do lado de fora precisa ler por que ela vem antes. */
  it('toda vereda essencial diz por que tranca a trilha', () => {
    for (const [trilha, rs] of todas) {
      for (const r of rs.filter(x => x.essencial)) {
        expect(r.porque?.length ?? 0, `${trilha} → ${r.vereda}`).toBeGreaterThan(40);
      }
    }
  });
});

/*
  A trava permanente é o defeito a evitar aqui.

  Vereda em construção tem zero lições, e "concluída" nunca fica verdadeiro para
  ela. Uma trava apontando para uma dessas fecharia a trilha para sempre, sem
  que nada na tela explicasse o motivo — a mesma família do "zero de zero é
  tudo" que já enganou o percentual das veredas.
*/
describe('a trava nunca é permanente', () => {
  it('as essenciais só apontam para vereda aberta', () => {
    const presas = todas.flatMap(([trilha, rs]) =>
      rs.filter(r => r.essencial && !idsAbertas.has(r.vereda))
        .map(r => `${trilha} → ${r.vereda}`));
    expect(presas).toEqual([]);
  });

  it('recomendação de vereda ainda fechada não chega à tela', () => {
    /* Nenhuma vereda ficou em construção; a trava fecha uma à mão, e ela some. */
    const [trilha, rs] = todas.find(([, rs]) => rs.length > 0)!;
    const semUma = new Set([...idsAbertas].filter(id => id !== rs[0].vereda));
    expect(recomendacoesDaTrilha(trilha, semUma).map(r => r.vereda)).not.toContain(rs[0].vereda);
    for (const [trilha] of todas) {
      for (const r of recomendacoesDaTrilha(trilha)) {
        expect(idsAbertas.has(r.vereda), `${trilha} → ${r.vereda}`).toBe(true);
      }
    }
  });
});

describe('o que segura a trilha', () => {
  /*
    A AP035 é o contra-exemplo que a tabela guarda de propósito: ela ensina o
    HTML dos requisitos 3.1 a 3.14, e a vereda de HTML saiu dela. Travá-la
    exigiria um curso opcional que repete o conteúdo da própria trilha.
  */
  it('a AP035 recomenda HTML e não trava atrás dela', () => {
    const rs = recomendacoesDaTrilha('AP035');
    expect(rs.map(r => r.vereda)).toContain('html');
    expect(rs.find(r => r.vereda === 'html')?.essencial).toBeUndefined();
    expect(trilhaTravada('AP035', [])).toBe(false);
  });

  /* Nenhuma trilha aberta hoje é impraticável sem vereda: as que ensinam o
     assunto ensinam-no, e as que supõem programação ainda não têm conteúdo. */
  it('nenhuma trilha aberta hoje está travada para quem não fez vereda nenhuma', () => {
    for (const t of getOpenSpecialties()) {
      expect(trilhaTravada(t.code, []), t.code).toBe(false);
    }
  });

  /*
    Nenhuma trilha trava hoje — a AP049, que era o caso, abriu com a CC001 só
    recomendada, pela decisão do dono da plataforma. A trava continua escrita
    para a trilha cujo requisito oficial supuser o que ela não ensina, e por
    isso se confere sobre uma linha posta só para este teste.
  */
  it('a vereda concluída destrava', () => {
    VEREDAS_RECOMENDADAS.TESTE = [{ vereda: 'cc001', porque: 'Só para o teste.', essencial: true }];
    try {
      expect(veredasQueFaltam('TESTE', []).map(r => r.vereda)).toEqual(['cc001']);
      expect(trilhaTravada('TESTE', [])).toBe(true);
      expect(trilhaTravada('TESTE', ['cc001'])).toBe(false);
    } finally {
      delete VEREDAS_RECOMENDADAS.TESTE;
    }
  });

  /* Nenhuma trilha aberta fica sem recomendação hoje, então o caso se confere
     num código que não existe. */
  it('trilha sem recomendação nenhuma nunca trava', () => {
    expect(recomendacoesDaTrilha('SEM-RECOMENDACAO')).toEqual([]);
    expect(trilhaTravada('SEM-RECOMENDACAO', [])).toBe(false);
  });
});

/*
  Toda trilha aconselha.

  Seis trilhas abriram sem cartão nenhum, e entre elas a AP043 e a AP044, de
  onde quatro veredas dizem ter saído. Nada reprovava: trilha sem recomendação
  simplesmente não desenha o cartão, e a tela fica com cara de completa.
*/
describe('toda trilha aconselha', () => {
  const abertas = getOpenSpecialties();
  const codigos = new Set(getAllSpecialties().map(s => s.code));
  const comOrigemEmTrilha = VEREDAS.filter(v => v.origem && codigos.has(v.origem));

  it('há trilhas abertas e veredas que saíram delas para conferir', () => {
    expect(abertas.length).toBeGreaterThan(0);
    expect(comOrigemEmTrilha.length).toBeGreaterThan(0);
  });

  it('toda trilha aberta recomenda pelo menos uma vereda aberta', () => {
    const caladas = abertas.filter(t => recomendacoesDaTrilha(t.code).length === 0).map(t => t.code);
    expect(caladas).toEqual([]);
  });

  it('a vereda que diz ter saído de uma trilha é recomendada nela', () => {
    const esquecidas = comOrigemEmTrilha
      .filter(v => !(VEREDAS_RECOMENDADAS[v.origem!] ?? []).some(r => r.vereda === v.id))
      .map(v => `${v.origem} → ${v.code}`);
    expect(esquecidas).toEqual([]);
  });

  /*
    A tabela listava duas ou três por trilha, e quase sempre as de entrada —
    as que se fazem sem pré-requisito. A AP064 publica um site com domínio e
    não apontava a vereda de implantação. Recomendar só a primeira de cada
    grupo é dizer "comece por aqui" e calar o resto do caminho.
  */
  it('a trilha não recomenda só veredas de entrada', () => {
    const soDeEntrada = abertas
      .filter(t => recomendacoesDaTrilha(t.code).every(r => (r.aberta.preRequisitos ?? []).length === 0))
      .map(t => t.code);
    expect(soDeEntrada).toEqual([]);
  });

  /* O quadro lista na ordem da tabela; a vereda que abre outra vem antes dela,
     senão o primeiro emblema do quadro leva a uma tela trancada. */
  it('a recomendada que exige outra recomendada vem depois dela', () => {
    for (const [trilha, rs] of todas) {
      const ordem = rs.map(r => r.vereda);
      for (const r of rs) {
        const v = VEREDAS.find(x => x.id === r.vereda);
        for (const pre of v?.preRequisitos ?? []) {
          if (ordem.includes(pre)) {
            expect(ordem.indexOf(pre), `${trilha}: ${pre} antes de ${r.vereda}`).toBeLessThan(ordem.indexOf(r.vereda));
          }
        }
      }
    }
  });
});
