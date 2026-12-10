import { describe, it, expect } from 'vitest';
import {
  ARQUIVOS, BIBLIA, BUSCADOR, CLUBE, DICA_DO_ARQUIVO, DICA_DO_LINK, ENCICLOPEDIA, ESTUDO, FORUM, INDICE, LINKS_DA_ENQUETE,
  METAS_DA_NAVEGACAO, NAVEGACAO_VAZIA, SITES, VERSICULOS, VERSOES,
  buscar, confiaria, deveBaixar, enderecoDaBusca, enderecoDoVersiculo, evidencia, oQueADigitacaoAbre, paginaDo,
  primeirasPaginas, versiculoDaReferencia, type Navegacao,
} from './navegacaoDaAp034';
import { countDistinctReferences } from '../lib/bibleStudy';

/*
  O navegador da AP034, conferido no motor: nenhuma tarefa abre verde, a
  navegação de referência fecha todas, e cada caminho errado que a lição existe
  para mostrar continua vermelho. A trava que clica mora em
  `NavegadorLab.test.tsx`.
*/

const feita = (id: string, n: Navegacao) => METAS_DA_NAVEGACAO.find(m => m.id === id)!.feita(n);

/** A navegação de quem fez tudo certo. */
const REFERENCIA: Navegacao = {
  visitas: [
    { url: `https://${BIBLIA}/versiculo/jo-3-16?versao=nvi`, origem: 'digitado' },
    { url: `https://${CLUBE}/`, origem: 'digitado' },
    { url: `https://${FORUM}/`, origem: 'digitado' },
    { url: enderecoDaBusca('bíblia online'), origem: 'pesquisa' },
    { url: `https://${BIBLIA}/`, origem: 'busca' },
  ],
  buscas: ['bíblia online', '"tudo o que é verdadeiro" site:bibliaemversoes.org.br -venda'],
  favoritos: [
    { url: enderecoDoVersiculo('fp-4-8', 'ara'), titulo: 'Filipenses 4:8 (ARA)' },
    { url: enderecoDoVersiculo('jo-3-16', 'nvi'), titulo: 'João 3:16 (NVI)' },
    { url: enderecoDoVersiculo('sl-23-1', 'ntlh'), titulo: 'Salmos 23:1 (NTLH)' },
  ],
  enquete: Object.fromEntries(LINKS_DA_ENQUETE.map(u => [u, confiaria(u)])),
  downloads: Object.fromEntries(ARQUIVOS.map(a => [a.nome, deveBaixar(a.nome) ? 'salvou' : 'recusou'])),
  abertos: [ESTUDO],
};

describe('as metas do navegador', () => {
  it('nenhuma abre verde', () => {
    for (const m of METAS_DA_NAVEGACAO) expect(m.feita(NAVEGACAO_VAZIA), m.id).toBe(false);
  });

  it('a navegação de referência fecha todas', () => {
    for (const m of METAS_DA_NAVEGACAO) expect(m.feita(REFERENCIA), m.id).toBe(true);
  });

  it('pesquisa digitada na barra não vale por endereço digitado, embora tenha caminho e consulta', () => {
    const r = oQueADigitacaoAbre('bíblia online');
    expect(r.pesquisa).toBe(true);
    expect(feita('endereco-completo', { ...NAVEGACAO_VAZIA, visitas: [{ url: r.url, origem: 'pesquisa' }] })).toBe(false);
  });

  it('endereço sem consulta, sem caminho ou que não abre página não vale', () => {
    for (const url of [`https://${BIBLIA}/versiculo/jo-3-16`, `https://${BIBLIA}/?versao=nvi`, `https://${BIBLIA}/versiculo/xx-1-1?versao=nvi`]) {
      expect(feita('endereco-completo', { ...NAVEGACAO_VAZIA, visitas: [{ url, origem: 'digitado' }] }), url).toBe(false);
    }
  });

  it('três páginas de dentro, ou três páginas de um site, não são três primeiras páginas', () => {
    const dentro: Navegacao = { ...NAVEGACAO_VAZIA, visitas: [
      { url: `https://${CLUBE}/materiais`, origem: 'link' },
      { url: `https://${BIBLIA}/versiculo/fp-4-8?versao=ara`, origem: 'link' },
      { url: `https://${FORUM}/topico/links-que-me-mandaram`, origem: 'link' },
    ] };
    expect(primeirasPaginas(dentro)).toHaveLength(0);
    const umSo: Navegacao = { ...NAVEGACAO_VAZIA, visitas: [
      { url: `https://${CLUBE}/`, origem: 'link' }, { url: `https://${CLUBE}`, origem: 'link' }, { url: `https://${BUSCADOR}/`, origem: 'inicio' },
    ] };
    expect(primeirasPaginas(umSo)).toHaveLength(1);
  });

  it('a pesquisa precisa pede os três operadores na mesma pesquisa, e que ela ache alguma coisa', () => {
    const separadas = { ...NAVEGACAO_VAZIA, buscas: ['"tudo o que é verdadeiro"', 'site:bibliaemversoes.org.br bíblia', 'bíblia -venda'] };
    expect(feita('pesquisa-precisa', separadas)).toBe(false);
    const vazia = { ...NAVEGACAO_VAZIA, buscas: ['"tudo o que é verdadeiro" site:bibliaemversoes.org.br -verdadeiro'] };
    expect(feita('pesquisa-precisa', vazia)).toBe(false);
  });

  it('chegar à Bíblia digitando o endereço não é achar pela busca', () => {
    expect(feita('biblia-pela-busca', { ...NAVEGACAO_VAZIA, visitas: [{ url: `https://${BIBLIA}/`, origem: 'digitado' }] })).toBe(false);
  });

  it('três favoritos do mesmo texto, ou na mesma versão, não fecham', () => {
    const mesmoTexto = { ...NAVEGACAO_VAZIA, favoritos: (['acf', 'ara', 'nvi'] as const).map(v => ({ url: enderecoDoVersiculo('fp-4-8', v), titulo: '' })) };
    expect(feita('tres-textos', mesmoTexto)).toBe(false);
    const mesmaVersao = { ...NAVEGACAO_VAZIA, favoritos: ['fp-4-8', 'jo-3-16', 'sl-23-1'].map(id => ({ url: enderecoDoVersiculo(id, 'ara'), titulo: '' })) };
    expect(feita('tres-textos', mesmaVersao)).toBe(false);
  });

  it('votar "não digitaria" em tudo e recusar todo arquivo não fecha nada', () => {
    const desconfiado: Navegacao = {
      ...NAVEGACAO_VAZIA,
      enquete: Object.fromEntries(LINKS_DA_ENQUETE.map(u => [u, false])),
      downloads: Object.fromEntries(ARQUIVOS.map(a => [a.nome, 'recusou'])),
    };
    expect(feita('enquete', desconfiado)).toBe(false);
    expect(feita('cinco-arquivos', desconfiado)).toBe(false);
  });

  it('salvar o estudo sem abrir não é o 6.3 inteiro', () => {
    expect(feita('abriu-o-estudo', { ...NAVEGACAO_VAZIA, downloads: { [ESTUDO]: 'salvou' } })).toBe(false);
  });
});

describe('a rede atrás do navegador', () => {
  it('as duas confiáveis da enquete são as que não têm sinal nenhum', () => {
    expect(LINKS_DA_ENQUETE.map(confiaria)).toEqual([true, false, false, true, false, false]);
  });

  it('o disfarce é o .pdf.exe, e só os programas se recusam', () => {
    expect(ARQUIVOS.filter(a => !deveBaixar(a.nome)).map(a => a.nome)).toEqual(['biblia-completa.pdf.exe', 'leitor-de-biblia-gratis.exe']);
    expect(ARQUIVOS.find(a => a.nome === 'biblia-completa.pdf.exe')!.tipo).toMatch(/Aplicativo/);
  });

  it('cada primeira página de site, cada resultado e cada link da enquete abre alguma coisa', () => {
    for (const s of SITES) expect(paginaDo(`https://${s.host}/`).tipo, s.host).not.toMatch(/inexistente|sem-site/);
    for (const r of INDICE) expect(paginaDo(r.url).tipo, r.url).not.toMatch(/inexistente|sem-site/);
    for (const u of LINKS_DA_ENQUETE) expect(paginaDo(u, true).tipo, u).not.toMatch(/inexistente|sem-site/);
  });

  it('o número no lugar do nome para no aviso de certificado até alguém aceitar', () => {
    expect(paginaDo('https://192.168.0.15/webmail').tipo).toBe('certificado');
    expect(paginaDo('https://192.168.0.15/webmail', true).tipo).toBe('login');
    expect(paginaDo('https://www.nao-existe.com.br/').tipo).toBe('sem-site');
    expect(paginaDo(`https://${ENCICLOPEDIA}/wiki/Bíblia`).tipo).toBe('enciclopedia');
  });

  it('os operadores mudam o resultado de verdade', () => {
    const solto = buscar('bíblia online').length;
    const precisa = buscar('"tudo o que é verdadeiro" site:bibliaemversoes.org.br');
    expect(precisa.length).toBeGreaterThan(0);
    expect(precisa.length).toBeLessThan(solto);
    expect(precisa.every(r => r.url.includes(BIBLIA))).toBe(true);
    expect(buscar('bíblia online').some(r => r.url.includes('livraria'))).toBe(true);
    expect(buscar('bíblia online -venda').some(r => r.url.includes('livraria'))).toBe(false);
    /* Aspas exigem a expressão nessa ordem: a NVI escreve "for verdadeiro". */
    expect(buscar('"tudo o que é verdadeiro"').some(r => r.url.endsWith('versao=nvi'))).toBe(false);
  });

  it('a barra põe o https:// sozinho, e o que não é endereço vira pesquisa', () => {
    expect(oQueADigitacaoAbre(CLUBE)).toEqual({ url: `https://${CLUBE}`, pesquisa: false });
    expect(oQueADigitacaoAbre('192.168.0.15/webmail').url).toBe('https://192.168.0.15/webmail');
    expect(oQueADigitacaoAbre('links que me mandaram').pesquisa).toBe(true);
  });

  it('a busca do site acha o versículo como se escreve', () => {
    expect(versiculoDaReferencia('Jo 3:16')?.id).toBe('jo-3-16');
    expect(versiculoDaReferencia('filipenses 4,8')?.id).toBe('fp-4-8');
    expect(versiculoDaReferencia('Gn 1:1')).toBeUndefined();
  });

  it('são quatro versículos distintos, cada um nas quatro versões', () => {
    expect(countDistinctReferences(VERSICULOS.map(v => v.referencia))).toBe(VERSICULOS.length);
    for (const v of VERSICULOS) for (const x of VERSOES) expect(v.texto[x.id].length, `${v.id} ${x.id}`).toBeGreaterThan(20);
  });
});

describe('as dicas perguntam pelo que decide, e não dão a resposta', () => {
  it('uma por link e por arquivo, sem as palavras da escolha', () => {
    expect(Object.keys(DICA_DO_LINK).sort()).toEqual([...LINKS_DA_ENQUETE].sort());
    expect(Object.keys(DICA_DO_ARQUIVO).sort()).toEqual(ARQUIVOS.map(a => a.nome).sort());
    for (const d of [...Object.values(DICA_DO_LINK), ...Object.values(DICA_DO_ARQUIVO)]) {
      expect(d).not.toMatch(/digitaria|\bbaixe\b|recuse|\bsalve\b|cancele|\bseguro\b|perigos|golpe|confi[aá]ve/i);
    }
  });

  it('nada respondido, nenhuma dica; tudo errado, uma por item', () => {
    const meta = (id: string) => METAS_DA_NAVEGACAO.find(m => m.id === id)!;
    expect(meta('enquete').dicas!(NAVEGACAO_VAZIA)).toEqual([]);
    const errado: Navegacao = {
      ...NAVEGACAO_VAZIA,
      enquete: Object.fromEntries(LINKS_DA_ENQUETE.map(u => [u, !confiaria(u)])),
      downloads: Object.fromEntries(ARQUIVOS.map(a => [a.nome, deveBaixar(a.nome) ? 'recusou' : 'salvou'])),
    };
    expect(meta('enquete').dicas!(errado)).toHaveLength(LINKS_DA_ENQUETE.length);
    expect(meta('cinco-arquivos').dicas!(errado)).toHaveLength(ARQUIVOS.length);
    expect(meta('enquete').andamento!(errado)).toBe(`0 de ${LINKS_DA_ENQUETE.length} conferem`);
  });
});

describe('o que vai para o relatório', () => {
  it('três primeiras páginas descritas e os textos dos favoritos, no formato que o relatório lê', () => {
    const ev = evidencia(REFERENCIA);
    expect(ev.visits.map(v => v.url)).toEqual([`https://${CLUBE}/`, `https://${FORUM}/`, `https://${BIBLIA}/`]);
    expect(ev.visits.every(v => v.note.length >= 30)).toBe(true);
    const comQuatro = evidencia({ ...REFERENCIA, visitas: [...REFERENCIA.visitas, { url: `https://${ENCICLOPEDIA}/`, origem: 'digitado' }] });
    expect(comQuatro.visits).toHaveLength(3);
    expect(ev.passages.map(p => p.version)).toEqual(['ARA', 'NVI', 'NTLH']);
    expect(ev.passages[1].text).toMatch(/^Porque Deus tanto amou o mundo/);
  });
});
