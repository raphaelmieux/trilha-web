import { describe, it, expect } from 'vitest';
import {
  estadoVazio, marcarLidas, alternarEstrela, alternarSelecao, selecionarPor, selecaoVisivel,
  caixaDeSelecao, moverPara, pastaDe, vizinha, dataNaLista, dataPorExtenso, avatarDe,
  resumoDosDestinatarios, buscarNaCaixa,
} from './caixaDoCorreio';

/*
  A memória do correio, regra a regra.

  Estas regras valem para os quatro correios da plataforma de uma vez, e cada
  uma erra calada se for escrita do jeito óbvio — o "Todas" que escolhe o que
  não está à vista, a data que não sabe que hoje é hoje, o Cco que aparece para
  quem recebeu.
*/

const ids = ['a', 'b', 'c'];

describe('lida, estrela e escolha', () => {
  it('marcar como lida e não lida não duplica nem perde ninguém', () => {
    let e = marcarLidas(estadoVazio(), ['a', 'b'], true);
    e = marcarLidas(e, ['a'], true);
    expect(e.lidas).toEqual(['a', 'b']);
    expect(marcarLidas(e, ['a'], false).lidas).toEqual(['b']);
  });

  it('a estrela e a escolha alternam', () => {
    const e = alternarSelecao(alternarEstrela(estadoVazio(), 'a'), 'b');
    expect(e.estrelas).toEqual(['a']);
    expect(e.selecionadas).toEqual(['b']);
    expect(alternarEstrela(e, 'a').estrelas).toEqual([]);
  });

  it('os critérios da caixinha de cima escolhem só o que está à vista', () => {
    /* "Todas" na caixa de entrada não pode escolher o que está arquivado: o
       Excluir seguinte agiria sobre o que ninguém vê. */
    const e = estadoVazio({ lidas: ['a', 'z'], estrelas: ['c', 'z'] });
    expect(selecionarPor(e, ids, 'todas').selecionadas).toEqual(ids);
    expect(selecionarPor(e, ids, 'lidas').selecionadas).toEqual(['a']);
    expect(selecionarPor(e, ids, 'nao-lidas').selecionadas).toEqual(['b', 'c']);
    expect(selecionarPor(e, ids, 'com-estrela').selecionadas).toEqual(['c']);
    expect(selecionarPor(e, ids, 'sem-estrela').selecionadas).toEqual(['a', 'b']);
    expect(selecionarPor(e, ids, 'nenhuma').selecionadas).toEqual([]);
  });

  it('a lida pode vir de fora, que é como a CC-ES007 a guarda', () => {
    const e = estadoVazio();
    expect(selecionarPor(e, ids, 'lidas', id => id === 'b').selecionadas).toEqual(['b']);
  });

  it('a seleção vale podada contra o que está à vista', () => {
    const e = estadoVazio({ selecionadas: ['a', 'z'] });
    expect(selecaoVisivel(e, ids)).toEqual(['a']);
    expect(caixaDeSelecao(e, ids)).toBe('algumas');
    expect(caixaDeSelecao(estadoVazio({ selecionadas: ids }), ids)).toBe('todas');
    expect(caixaDeSelecao(estadoVazio({ selecionadas: ['z'] }), ids)).toBe('nenhuma');
  });

  it('o que muda de pasta sai da seleção', () => {
    const e = moverPara(estadoVazio({ selecionadas: ['a', 'b'] }), ['a'], 'lixeira');
    expect(pastaDe(e, 'a')).toBe('lixeira');
    expect(pastaDe(e, 'b')).toBe('entrada');
    expect(e.selecionadas).toEqual(['b']);
  });

  it('a vizinha anda na ordem da lista e para nas pontas', () => {
    expect(vizinha(ids, 'b', 1)).toBe('c');
    expect(vizinha(ids, 'b', -1)).toBe('a');
    expect(vizinha(ids, 'c', 1)).toBeUndefined();
    expect(vizinha(ids, 'z', 1)).toBeUndefined();
  });
});

describe('a data na ponta da linha', () => {
  it('hoje mostra a hora, e o resto do ano mostra dia e mês', () => {
    expect(dataNaLista('2026-06-23T09:12', '2026-06-23')).toBe('09:12');
    expect(dataNaLista('2026-06-22', '2026-06-23')).toBe('22 de jun.');
    expect(dataNaLista('2026-06-22')).toBe('22 de jun.');
  });

  it('o ano passado mostra a data inteira', () => {
    expect(dataNaLista('2025-12-30', '2026-06-23')).toBe('30/12/2025');
  });

  it('o jeito da CC-ES005 de contar o tempo continua lido', () => {
    expect(dataNaLista('hoje, 08:14')).toBe('08:14');
    expect(dataNaLista('ontem, 16:03')).toBe('ontem');
    expect(dataNaLista('há 3 dias')).toBe('há 3 dias');
  });

  it('por extenso, no cabeçalho', () => {
    expect(dataPorExtenso('2026-06-23T09:12')).toBe('23 de junho de 2026, 09:12');
    expect(dataPorExtenso('hoje, 08:14')).toBe('hoje, 08:14');
  });
});

describe('o círculo de quem mandou', () => {
  it('a cor sai do endereço, e não do nome', () => {
    /* O nome é livre: dois "Banco do Brasil" de domínios diferentes saem de
       cores diferentes, que é uma pista a mais, e verdadeira. */
    const a = avatarDe('Banco do Brasil', 'seguranca@bb.com.br');
    const b = avatarDe('Banco do Brasil', 'seguranca@bb-atendimento-cliente.com');
    expect(a.letra).toBe('B');
    expect(a.cor).not.toBe(b.cor);
    expect(avatarDe('Outro nome', 'seguranca@bb.com.br').cor).toBe(a.cor);
  });
});

describe('a linha de destinatários', () => {
  it('sem lista é "para mim"', () => {
    expect(resumoDosDestinatarios(undefined)).toBe('para mim');
  });

  it('conta todo mundo do Para e do Cc, e "mim" vem primeiro', () => {
    /* É por ela que se vê que alguém mandou a cinquenta famílias sem
       esconder ninguém. */
    const cc = Array.from({ length: 50 }, (_, i) => `f${i}@x.com`);
    expect(resumoDosDestinatarios(['eu@x.com'], cc, 'eu@x.com')).toBe('para mim, f0@x.com e mais 49');
  });

  it('o Cco não aparece para quem recebe', () => {
    expect(resumoDosDestinatarios([], [])).toBe('para destinatários ocultos');
  });
});

describe('a busca', () => {
  const m = (id: string, pasta: string, assunto: string) =>
    ({ id, pasta, assunto, corpo: '', deNome: 'Secretaria', de: 's@x.com' });
  const caixa = [m('1', 'entrada', 'Salão'), m('2', 'arquivados', 'salao novo'),
    m('3', 'lixeira', 'salão velho'), m('4', 'spam', 'salão grátis')];

  it('acha o arquivado, sem acento e sem maiúscula, e não lê lixeira nem spam', () => {
    /* É a assimetria que separa arquivar de excluir. */
    expect(buscarNaCaixa(caixa, 'SALÃO', { spam: 'spam', lixeira: 'lixeira' }).map(x => x.id))
      .toEqual(['1', '2']);
  });

  it('termo vazio não acha nada', () => {
    expect(buscarNaCaixa(caixa, '   ', { lixeira: 'lixeira' })).toEqual([]);
  });
});
