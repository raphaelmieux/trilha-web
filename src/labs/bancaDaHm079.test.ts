// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { comCaixaRefeita, type Caminho, type Forma, type Objeto, type Prancha, type Texto } from './design';
import { type No } from './vetor';
import { DESENHOS, type TipoDeDesenho } from './desenhosDaHm079';
import { svgDaPrancha } from './svg';
import {
  METAS_DA_BANCA, NOME_DO_TIPO, PALAVRAS_DA_APRESENTACAO, arteDaBanca, comentariosDaBanca, comentariosDoDesenho,
  mudou, olharAgora, respondido, tintasDe, type Comentario, type ContextoDaBanca, type Entrega, type Resposta,
} from './bancaDaHm079';

/*
  A banca de profissionais da HM079, pelas contas.

  Cada comentário tem de sair do que o desenho tem — o contraste que falta, a
  peça que passa da borda, o traço que some — e não de um sorteio; o desenho
  que funciona inteiro recebe gosto, e ainda assim uma mudança proposta; e a
  mudança se confere no desenho de agora, contra o comentário de quando ele
  foi levado. A trava que clica mora em `BancaDeProfissionaisLab.test.tsx`.
*/

const canto = (x: number, y: number): No => ({ x, y, entrada: null, saida: null, tipo: 'canto' });
const caminho = (id: string, pts: [number, number][], preenchimento: string | null, extra: Partial<Caminho> = {}): Caminho =>
  comCaixaRefeita<Caminho>({
    id, nome: id, tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0, preenchimento, traco: null,
    contornos: [{ fechado: preenchimento !== null, nos: pts.map(([x, y]) => canto(x, y)) }], ...extra,
  });
const ret = (id: string, x: number, y: number, largura: number, altura: number, cor: string, extra: Partial<Forma> = {}): Forma =>
  ({ id, nome: id, tipo: 'retangulo', x, y, largura, altura, preenchimento: cor, ...extra });
const texto = (id: string, conteudo: string, x: number, y: number, cor: string, extra: Partial<Texto> = {}): Texto => ({
  id, nome: id, tipo: 'texto', texto: conteudo, x, y, largura: 300, familia: 'Arial', peso: 700, corpo: 32,
  entrelinha: 1.2, cor, alinhamento: 'esquerda', ...extra,
});

const pranchaDo = (tipo: TipoDeDesenho, objetos: Objeto[], fundo = '#FFFFFF'): Prancha => {
  const d = DESENHOS[tipo];
  const p = d.inicial.pranchas.find(x => x.id === d.prancha)!;
  return { ...p, fundo, objetos };
};
const entrega = (tipo: TipoDeDesenho, objetos: Objeto[], fundo?: string): Entrega =>
  ({ tipo, svg: svgDaPrancha(pranchaDo(tipo, objetos, fundo)) });

/* Um cartaz com os três defeitos de arquivo: letra apagada, peça cortada, texto vivo. */
const CARTAZ_RUIM = entrega('cartaz_do_evento', [
  texto('titulo', 'Feijoada do clube', 40, 40, '#F2C94C'),
  ret('faixa', 300, 500, 200, 40, '#2F6B4F'),
]);
/* Um animal pronto: seis formas, traços de duas espessuras, longe das bordas, três cores. */
const traco = (espessura: number) => ({ cor: '#1F2A24', espessura, extremidade: 'redonda' as const });
const ANIMAL_PRONTO = entrega('animal_em_detalhe', [
  caminho('corpo', [[120, 100], [520, 100], [520, 300], [120, 300]], '#C9A227', { traco: traco(3) }),
  caminho('cauda', [[60, 140], [120, 200], [60, 260]], '#C9A227', { traco: traco(3) }),
  caminho('olho', [[440, 150], [470, 150], [470, 180], [440, 180]], '#1F2A24', { traco: traco(1) }),
  caminho('barbatana', [[260, 60], [340, 100], [260, 100]], '#A88620'),
  caminho('listra1', [[220, 120], [240, 120], [240, 280], [220, 280]], '#A88620'),
  caminho('listra2', [[300, 120], [320, 120], [320, 280], [300, 280]], '#A88620'),
]);
const ROSTO_CHEIO: Entrega = { tipo: 'rosto_vetorizado', medidas: { cores: 6, caminhos: 52 } };
const ROSTO_LEVE: Entrega = { tipo: 'rosto_vetorizado', medidas: { cores: 3, caminhos: 18 } };

const dele = (cs: Comentario[], profissional: Comentario['profissional']) => cs.find(c => c.profissional === profissional)!;

describe('os comentários saem do desenho', () => {
  it('o cartaz com a letra apagada e a faixa cortada recebe os dois problemas, cada um de quem olha aquilo', () => {
    const cs = comentariosDoDesenho(CARTAZ_RUIM);
    expect(cs.map(c => c.profissional)).toEqual(['ilustrador', 'designer', 'grafica']);
    expect(dele(cs, 'designer').tipo).toBe('problema');
    expect(dele(cs, 'designer').texto).toContain('Feijoada do clube');
    expect(dele(cs, 'designer').texto).toMatch(/\d,\d:1/);
    expect(dele(cs, 'grafica').tipo).toBe('problema');
    expect(dele(cs, 'grafica').texto).toContain('“faixa”');
  });

  it('o desenho que funciona recebe gosto, e a ilustradora ainda propõe uma mudança', () => {
    const cs = comentariosDoDesenho(ANIMAL_PRONTO);
    expect(dele(cs, 'designer').tipo).toBe('gosto');
    expect(dele(cs, 'grafica').tipo).toBe('gosto');
    expect(dele(cs, 'ilustrador').tipo).toBe('sugestao');
    expect(dele(cs, 'ilustrador').texto).toContain(`${tintasDe(olharAgora(contexto([ANIMAL_PRONTO]), 'animal_em_detalhe').prancha!).length} de agora`);
  });

  it('o traço fino e as cores demais aparecem com o número que o desenho tem', () => {
    const cores = ['#C8102E', '#E8B100', '#003DA5', '#2F6B4F', '#7A3E9D', '#F28C28'];
    const e = entrega('emblema_do_clube', [
      ...cores.map((cor, i) => ret(`peca${i}`, 60 + i * 40, 100, 30, 200, cor)),
      caminho('fio', [[80, 340], [320, 340]], null, { traco: { cor: '#1F2A24', espessura: 0.5, extremidade: 'reta' } }),
    ]);
    const cs = comentariosDoDesenho(e);
    expect(dele(cs, 'grafica').tipo).toBe('problema');
    expect(dele(cs, 'grafica').texto).toContain('0,5 px');
    expect(dele(cs, 'designer').tipo).toBe('sugestao');
    expect(dele(cs, 'designer').texto).toContain('São 7 cores');
  });

  it('o rosto se comenta pelas medidas, e o leve não recebe mudança que não se faz aqui', () => {
    const cheio = comentariosDoDesenho(ROSTO_CHEIO);
    expect(dele(cheio, 'grafica').texto).toContain('52 caminhos');
    expect(dele(cheio, 'designer').texto).toContain('6 cores');
    expect(cheio.filter(c => c.tipo === 'sugestao').every(c => c.ondeMudar)).toBe(true);
    expect(comentariosDoDesenho(ROSTO_LEVE).every(c => c.tipo === 'gosto')).toBe(true);
  });

  it('a dica de classificar pergunta pelo que decide, e nunca diz o tipo', () => {
    const cs = [CARTAZ_RUIM, ANIMAL_PRONTO, ROSTO_CHEIO].flatMap(comentariosDoDesenho);
    for (const c of cs) {
      for (const nome of Object.values(NOME_DO_TIPO)) expect(c.dica.toLowerCase(), c.id).not.toContain(nome.toLowerCase());
      expect(c.dica.endsWith('?'), c.id).toBe(true);
    }
  });

  it('o mesmo desenho dá sempre os mesmos comentários', () => {
    expect(comentariosDoDesenho(CARTAZ_RUIM).map(c => c.texto)).toEqual(comentariosDoDesenho(CARTAZ_RUIM).map(c => c.texto));
  });
});

/* ── As respostas ────────────────────────────────────────────────────────── */

function contexto(levados: Entrega[], extra: Partial<ContextoDaBanca> = {}): ContextoDaBanca {
  return { levados, arte: arteDaBanca(levados), respostas: {}, apresentacao: {}, ...extra };
}
const mexer = (c: ContextoDaBanca, tipo: TipoDeDesenho, f: (p: Prancha) => Prancha): ContextoDaBanca =>
  ({ ...c, arte: { ...c.arte, pranchas: c.arte.pranchas.map(p => (p.id === tipo ? f(p) : p)) } });
const MOTIVO = 'o verde é a cor da unidade, e fica';

describe('responder', () => {
  const c0 = contexto([CARTAZ_RUIM]);
  const [, designer, grafica] = comentariosDoDesenho(CARTAZ_RUIM);

  it('o problema não se recusa com motivo: só o conserto no desenho o responde', () => {
    const recusa: Resposta = { segue: false, motivo: MOTIVO };
    expect(respondido(designer, recusa, olharAgora(c0, 'cartaz_do_evento'))).toBe(false);
    const escuro = mexer(c0, 'cartaz_do_evento', p => ({
      ...p, objetos: p.objetos.map(o => (o.tipo === 'texto' ? { ...o, cor: '#1F2A24' } : o)),
    }));
    expect(respondido(designer, recusa, olharAgora(escuro, 'cartaz_do_evento'))).toBe(true);
    expect(respondido(grafica, undefined, olharAgora(escuro, 'cartaz_do_evento'))).toBe(false);
  });

  it('a sugestão recusada pede motivo de verdade, e a seguida pede a mudança no desenho', () => {
    const c = contexto([ANIMAL_PRONTO]);
    const sugestao = dele(comentariosDoDesenho(ANIMAL_PRONTO), 'ilustrador');
    const agora = olharAgora(c, 'animal_em_detalhe');
    expect(respondido(sugestao, { segue: false, motivo: 'não quis' }, agora)).toBe(false);
    expect(respondido(sugestao, { segue: false, motivo: MOTIVO }, agora)).toBe(true);
    expect(respondido(sugestao, { segue: true }, agora)).toBe(false);
    const menos = mexer(c, 'animal_em_detalhe', p => ({
      ...p, objetos: p.objetos.map(o => ('preenchimento' in o && o.preenchimento === '#A88620' ? { ...o, preenchimento: '#C9A227' } : o)),
    }));
    expect(respondido(sugestao, { segue: true }, olharAgora(menos, 'animal_em_detalhe'))).toBe(true);
    expect(mudou(sugestao, { segue: true }, olharAgora(menos, 'animal_em_detalhe'))).toBe(true);
    expect(mudou(sugestao, { segue: false, motivo: MOTIVO }, olharAgora(menos, 'animal_em_detalhe'))).toBe(false);
  });

  it('o gosto se decide para qualquer lado, mas sempre com o porquê', () => {
    const gosto = dele(comentariosDoDesenho(ANIMAL_PRONTO), 'designer');
    const agora = olharAgora(contexto([ANIMAL_PRONTO]), 'animal_em_detalhe');
    expect(respondido(gosto, { segue: true }, agora)).toBe(false);
    expect(respondido(gosto, { segue: true, motivo: MOTIVO }, agora)).toBe(true);
    expect(respondido(gosto, { segue: false, motivo: MOTIVO }, agora)).toBe(true);
  });

  it('o comentário é do desenho de quando foi levado: consertar não o apaga', () => {
    const escuro = mexer(c0, 'cartaz_do_evento', p => ({
      ...p, objetos: p.objetos.map(o => (o.tipo === 'texto' ? { ...o, cor: '#1F2A24' } : o)),
    }));
    expect(comentariosDaBanca(escuro).map(c => c.texto)).toEqual(comentariosDaBanca(c0).map(c => c.texto));
  });

  it('a sugestão do rosto se atende pela última entrega dele', () => {
    const c = contexto([ROSTO_CHEIO], { rostoAgora: ROSTO_CHEIO.medidas });
    const s = dele(comentariosDoDesenho(ROSTO_CHEIO), 'designer');
    expect(respondido(s, { segue: true }, olharAgora(c, 'rosto_vetorizado'))).toBe(false);
    expect(respondido(s, { segue: true }, olharAgora({ ...c, rostoAgora: { cores: 4, caminhos: 52 } }, 'rosto_vetorizado'))).toBe(true);
  });
});

/* ── As tarefas ──────────────────────────────────────────────────────────── */

const feitas = (c: ContextoDaBanca) => METAS_DA_BANCA.filter(m => m.feita(c, comentariosDaBanca(c))).map(m => m.id);
const meta = (id: string) => METAS_DA_BANCA.find(m => m.id === id)!;
const FRASE = 'mudei a cor do título para o verde escuro porque a designer disse que o amarelo não se lia';

/** A solução: classifica tudo certo, conserta os problemas e responde o resto com motivo. */
function resolvido(levados: Entrega[]): ContextoDaBanca {
  let c = contexto(levados, { rostoAgora: { cores: 3, caminhos: 18 } });
  c = mexer(c, 'cartaz_do_evento', p => ({
    ...p,
    objetos: p.objetos.flatMap((o): Objeto[] => (o.tipo === 'texto' ? [{ ...o, cor: '#1F2A24' }] : o.id === 'faixa' ? [] : [o])),
  }));
  c = mexer(c, 'animal_em_detalhe', p => ({
    ...p, objetos: p.objetos.map(o => ('preenchimento' in o && o.preenchimento === '#A88620' ? { ...o, preenchimento: '#C9A227' } : o)),
  }));
  const respostas: Record<string, Resposta> = {};
  for (const k of comentariosDaBanca(c)) {
    respostas[k.id] = { classe: k.tipo, segue: k.tipo !== 'gosto' && k.atendido ? k.atendido(olharAgora(c, k.desenho)) : false, motivo: MOTIVO };
  }
  const apresentacao = Object.fromEntries(levados.map(e => [e.tipo, FRASE]));
  return { ...c, respostas, apresentacao };
}

describe('as tarefas da banca', () => {
  const LEVADOS = [CARTAZ_RUIM, ANIMAL_PRONTO, ROSTO_CHEIO];

  it('abrem sem nada feito, mesmo com os três levados, e toda tarefa tem passo a passo', () => {
    expect(feitas(contexto([]))).toEqual([]);
    expect(feitas(contexto(LEVADOS))).toEqual(['levar']);
    for (const m of METAS_DA_BANCA) expect(m.passos.length, m.id).toBeGreaterThan(0);
  });

  it('a solução fecha todas', () => {
    expect(feitas(resolvido(LEVADOS))).toEqual(METAS_DA_BANCA.map(m => m.id));
  });

  it('dois desenhos não são a banca, nem quatro', () => {
    expect(meta('levar').feita(contexto(LEVADOS.slice(0, 2)), [])).toBe(false);
    expect(meta('levar').feita(contexto([...LEVADOS, ROSTO_LEVE]), [])).toBe(false);
  });

  it('classificar diz quanto confere, e a dica só vem do que foi classificado errado', () => {
    const c = resolvido(LEVADOS);
    const cs = comentariosDaBanca(c);
    const errado = { ...c, respostas: { ...c.respostas, [cs[0].id]: { ...c.respostas[cs[0].id], classe: 'gosto' as const } } };
    expect(meta('classificar').feita(errado, cs)).toBe(cs[0].tipo === 'gosto');
    expect(meta('classificar').andamento?.(errado, cs)).toBe(`${cs.length - 1} de ${cs.length} conferem`);
    expect(meta('classificar').dicas?.(errado, cs)).toHaveLength(1);
    expect(meta('classificar').dicas?.(contexto(LEVADOS), cs)).toEqual([]);
  });

  it('recusar tudo com motivo não muda os desenhos, e a tarefa de mudar fica de fora', () => {
    const c = resolvido(LEVADOS);
    const cs = comentariosDaBanca(c);
    const recusou = { ...c, respostas: Object.fromEntries(cs.map(k => [k.id, { classe: k.tipo, segue: false, motivo: MOTIVO }])) };
    expect(meta('mudar').feita(recusou, cs)).toBe(false);
    const parado = contexto(LEVADOS, { respostas: recusou.respostas, rostoAgora: c.rostoAgora });
    expect(meta('responder').feita(parado, cs)).toBe(false);
    expect(meta('responder').dicas?.(parado, cs).length).toBeGreaterThan(0);
  });

  it(`a apresentação pede ${PALAVRAS_DA_APRESENTACAO} palavras de cada desenho`, () => {
    const c = resolvido(LEVADOS);
    const curto = { ...c, apresentacao: { ...c.apresentacao, cartaz_do_evento: 'mudei a cor' } };
    expect(meta('apresentar').feita(curto, comentariosDaBanca(curto))).toBe(false);
    expect(meta('apresentar').andamento?.(curto, comentariosDaBanca(curto))).toBe('2 de 3');
  });

  it('o desenho levado volta do SVG com as mesmas peças', () => {
    const arte = arteDaBanca([ANIMAL_PRONTO]);
    expect(arte.pranchas).toHaveLength(1);
    expect(arte.pranchas[0].id).toBe('animal_em_detalhe');
    expect(arte.pranchas[0].objetos.map(o => o.id)).toEqual(['corpo', 'cauda', 'olho', 'barbatana', 'listra1', 'listra2']);
    expect(arteDaBanca([ROSTO_CHEIO]).pranchas).toEqual([]);
  });
});
