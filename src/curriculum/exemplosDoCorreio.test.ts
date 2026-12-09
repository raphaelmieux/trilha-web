import { describe, it, expect } from 'vitest';
import { INBOX } from '../labs/caixaDaAp034';
import { CAIXA_DOS_SENTINELAS } from '../exemplos/caixaDosSentinelas';
import { assessDownload } from '../lib/webSkills';
import { getSpecialty } from './index';

/*
  As telas da teoria da AP034 e a caixa que elas fotografam.

  A teoria mostra o webmail com a caixa do Davi, dos Sentinelas do Cerrado; o
  laboratório usa a do clube. Uma mensagem em comum poria na teoria a resposta
  do exercício — qual é golpe, qual anexo é programa —, uma lição antes de a
  pessoa precisar dela. E as legendas afirmam coisas sobre a caixa do exemplo
  que se conferem aqui, para não mentirem calado no dia em que ela mudar.
*/

const EXEMPLO = CAIXA_DOS_SENTINELAS.mensagens;
const legendas = () => getSpecialty('AP034')!.modules.flatMap(m => m.lessons)
  .flatMap(l => Object.values(l.telas ?? {}).flat()).map(t => t.legenda).join('\n');

describe('a caixa de exemplo da teoria da AP034', () => {
  it('não divide remetente, assunto nem anexo com a caixa do laboratório', () => {
    const do_lab = new Set(INBOX.flatMap(m => [m.from, m.subject, m.attachment?.name ?? '']).filter(Boolean));
    const comuns = EXEMPLO.flatMap(m => [m.from, m.subject, m.attachment?.name ?? '']).filter(x => x && do_lab.has(x));
    expect(comuns).toEqual([]);
    expect(CAIXA_DOS_SENTINELAS.endereco).not.toBe('voce@clubeolhodetigre.org.br');
  });

  it('o anexo que a legenda chama de programa é programa, e os outros não', () => {
    const perigosos = EXEMPLO.filter(m => m.attachment && assessDownload(m.attachment.name).level === 'perigoso')
      .map(m => m.attachment!.name);
    expect(perigosos).toEqual(['boleto-agosto.pdf.scr']);
    expect(legendas()).toContain('boleto-agosto.pdf.scr');
  });

  it('o link do golpe escreve um endereço e leva a outro domínio', () => {
    const golpe = EXEMPLO.find(m => m.links?.length)!;
    const [link] = golpe.links!;
    const dominio = (u: string) => new URL(u.startsWith('http') ? u : `https://${u}`).hostname;
    expect(golpe.phishing).toBe(true);
    expect(dominio(link.texto)).not.toBe(dominio(link.para));
    expect(golpe.from.split('@')[1]).toBe(dominio(link.para));
    expect(legendas()).toContain(dominio(link.texto));
  });

  it('a caixa abre com as cinco não lidas que a legenda do webmail conta', () => {
    expect(EXEMPLO).toHaveLength(5);
    expect(legendas()).toContain('cai para 4');
  });
});
