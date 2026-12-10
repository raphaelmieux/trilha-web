import { describe, it, expect } from 'vitest';
import {
  EDUCATIVOS, INDICE, METAS_DOS_SITES, NAVEGACAO_VAZIA, SITES, TRECHO_COPIADO,
  buscar, copiaDoSite, dicaDaFicha, evidencia, fichasValidas, paginaDo, primeirasPaginas, problemaDaFicha, umSite,
  type Ficha, type Navegacao,
} from './navegacaoDaAp044';
import { BUSCADOR, enderecoDaBusca, normalizar } from './redeDoNavegador';

/*
  Os sites educativos da AP044, conferidos no motor: nenhuma tarefa abre
  verde, a navegação de referência fecha as três, e cada caminho errado que a
  lição existe para mostrar continua vermelho — anotar o site que não ensina,
  copiar a frase do site, pôr o nome no lugar do assunto, a mesma ficha para
  dois sites, anotar sem abrir a primeira página. A trava que clica mora em
  `SitesEducativosLab.test.tsx`.
*/

const meta = (id: string) => METAS_DOS_SITES.find(m => m.id === id)!;
const feita = (id: string, n: Navegacao) => meta(id).feita(n);

const host = (nome: string) => SITES.find(s => s.nome === nome)!.host;

/** Fichas escritas com as palavras de quem visitou — e não com as do site. */
const FICHAS: Ficha[] = [
  { host: host('Matemática em Vídeo'), assunto: 'Matemática do 6º ao 9º ano', paraQuem: 'Quem está no fundamental e trava em conta', oQueFazer: 'Assistir uma aula curtinha e treinar com exercícios que o site corrige' },
  { host: host('Atlas Vivo'), assunto: 'Geografia do Brasil', paraQuem: 'Estudantes e professores de geografia', oQueFazer: 'Juntar duas camadas de mapa, como rios e floresta, para comparar' },
  { host: host('Céu de Hoje'), assunto: 'Astronomia', paraQuem: 'Quem quer olhar o céu à noite, sem telescópio', oQueFazer: 'Ver quais planetas aparecem hoje na minha cidade e achar o Cruzeiro do Sul' },
  { host: host('Ciência em Casa'), assunto: 'Ciências com experimentos', paraQuem: 'Crianças com um adulto por perto', oQueFazer: 'Fazer um experimento na cozinha e entender por que ele funcionou' },
  { host: host('Código em Blocos'), assunto: 'Programação', paraQuem: 'Quem nunca programou nada', oQueFazer: 'Encaixar blocos para mover um robô e depois montar um jogo meu' },
];

/** A navegação de quem fez tudo certo: pesquisou, abriu cinco primeiras páginas e descreveu cada uma. */
const REFERENCIA: Navegacao = {
  visitas: [
    { url: enderecoDaBusca('aprender matemática'), origem: 'pesquisa' },
    ...FICHAS.map(f => ({ url: `https://${f.host}/`, origem: 'busca' as const })),
  ],
  buscas: ['aprender matemática'],
  fichas: FICHAS,
};

const comFicha = (n: Navegacao, f: Ficha): Navegacao => ({ ...n, fichas: [...n.fichas.filter(o => o.host !== f.host), f] });

describe('a rede', () => {
  it('tem sites que ensinam de sobra, e três que só parecem', () => {
    expect(EDUCATIVOS.length).toBeGreaterThanOrEqual(7);
    expect(SITES.filter(s => !s.educativo).map(s => s.nome)).toEqual(['Trabalhos Prontos', 'Loja do Estudante', 'Jogos Grátis Online']);
  });

  it('todo site que não ensina traz uma dica que pergunta, e não uma que diz', () => {
    for (const s of SITES.filter(x => !x.educativo)) {
      expect(s.porQueNao, s.nome).toMatch(/\?/);
      expect(s.porQueNao, s.nome).not.toMatch(/não (é|ensina)\b/i);
    }
  });

  it('a primeira página é a do caminho "/", e as de dentro existem', () => {
    for (const s of SITES) {
      expect(paginaDo(`https://${s.host}/`)).toEqual({ tipo: 'site', site: s });
      for (const x of s.secoes) expect(paginaDo(`https://${s.host}${x.caminho}`)).toMatchObject({ tipo: 'site', secao: x });
    }
    expect(paginaDo(`https://${host('Atlas Vivo')}/nada`).tipo).toBe('inexistente');
    expect(paginaDo('https://www.sitequenaoexiste.com.br/').tipo).toBe('sem-site');
    expect(paginaDo(`https://${BUSCADOR}/`).tipo).toBe('buscador');
  });

  it('nas pesquisas de escola, o anúncio vem em cima de tudo, e marcado', () => {
    for (const q of ['matemática', 'estudar', 'escola']) {
      const r = buscar(q);
      expect(r.length, q).toBeGreaterThan(1);
      expect(r[0].patrocinado, q).toBe(true);
      expect(umSite(new URL(r[0].url).hostname)?.educativo, q).toBe(false);
      expect(r.some(x => umSite(new URL(x.url).hostname)?.educativo), q).toBe(true);
    }
  });

  it('um anúncio por anunciante, e só a página de entrada dele', () => {
    const anuncios = INDICE.filter(r => r.patrocinado);
    expect(anuncios.map(r => r.url)).toEqual(SITES.filter(s => s.patrocinado).map(s => `https://${s.host}/`));
    expect(new Set(INDICE.map(r => r.url)).size).toBe(INDICE.length);
  });

  it('cada site que ensina se acha por uma palavra do assunto dele', () => {
    const porAssunto: Record<string, string> = {
      'Matemática em Vídeo': 'frações', 'Atlas Vivo': 'biomas', 'Céu de Hoje': 'constelações', 'Ciência em Casa': 'experimento',
      'Dicionário do Português': 'sinônimo', 'Código em Blocos': 'programação', 'História em Linha': 'independência',
    };
    for (const s of EDUCATIVOS) expect(buscar(porAssunto[s.nome]).some(r => r.url === `https://${s.host}/`), s.nome).toBe(true);
  });

  it('"jogos" traz os dois sites de jogo: o que ensina a fazer e o que só diverte', () => {
    const r = buscar('jogos').map(x => umSite(new URL(x.url).hostname)?.nome);
    expect(r).toContain('Código em Blocos');
    expect(r).toContain('Jogos Grátis Online');
  });

  it('todo resultado do índice abre uma página da rede', () => {
    for (const r of INDICE) expect(paginaDo(r.url).tipo, r.url).toBe('site');
  });
});

describe('as metas', () => {
  it('nenhuma abre verde', () => {
    for (const m of METAS_DOS_SITES) expect(m.feita(NAVEGACAO_VAZIA), m.id).toBe(false);
  });

  it('a navegação de referência fecha as três', () => {
    for (const m of METAS_DOS_SITES) expect(m.feita(REFERENCIA), m.id).toBe(true);
  });

  it('digitar o endereço que já sabia não é achar pelo Buscador', () => {
    const n = { ...REFERENCIA, visitas: REFERENCIA.visitas.map(v => ({ ...v, origem: 'digitado' as const })) };
    expect(feita('pela-busca', n)).toBe(false);
  });

  it('a página de dentro não conta como a primeira', () => {
    const s = umSite(host('Atlas Vivo'))!;
    const n: Navegacao = { ...NAVEGACAO_VAZIA, visitas: [{ url: `https://${s.host}/biomas`, origem: 'busca' }] };
    expect(primeirasPaginas(n)).toEqual([]);
  });

  it('a primeira página do site que não ensina não entra na conta', () => {
    const n: Navegacao = {
      ...NAVEGACAO_VAZIA,
      visitas: SITES.filter(s => !s.educativo).concat(EDUCATIVOS.slice(0, 2)).map(s => ({ url: `https://${s.host}/`, origem: 'busca' as const })),
    };
    expect(feita('cinco-primeiras', n)).toBe(false);
    expect(meta('cinco-primeiras').andamento!(n)).toBe('2 de 5');
  });

  it('anotar um site que não ensina deixa a tarefa vermelha, mesmo com cinco boas', () => {
    const intruso = SITES.find(s => s.nome === 'Loja do Estudante')!;
    const n = comFicha(
      { ...REFERENCIA, visitas: [...REFERENCIA.visitas, { url: `https://${intruso.host}/`, origem: 'busca' }] },
      { host: intruso.host, assunto: 'Material escolar', paraQuem: 'Quem vai voltar às aulas', oQueFazer: 'Comprar caderno e mochila com desconto' },
    );
    expect(feita('cinco-fichas', n)).toBe(false);
    expect(meta('cinco-fichas').andamento!(n)).toBe('5 de 5 descritos — 1 anotado não ensina');
    expect(meta('cinco-fichas').dicas!(n)).toEqual([intruso.porQueNao]);
  });

  it('anotar sem abrir a primeira página não vale', () => {
    const f = FICHAS[0];
    const n = { ...REFERENCIA, visitas: REFERENCIA.visitas.filter(v => !v.url.includes(f.host)) };
    expect(problemaDaFicha(n, f)).toEqual({ tipo: 'sem-primeira' });
  });

  it('campo vazio ou curto demais não descreve', () => {
    const f = { ...FICHAS[1], paraQuem: 'alunos' };
    expect(problemaDaFicha(comFicha(REFERENCIA, f), f)).toEqual({ tipo: 'falta', campo: 'paraQuem' });
    const g = { ...FICHAS[1], oQueFazer: 'ver mapas' };
    expect(problemaDaFicha(comFicha(REFERENCIA, g), g)).toEqual({ tipo: 'falta', campo: 'oQueFazer' });
  });

  it('o assunto que repete o nome do site não diz o assunto', () => {
    const f = { ...FICHAS[1], assunto: 'Atlas Vivo' };
    expect(problemaDaFicha(comFicha(REFERENCIA, f), f)).toEqual({ tipo: 'nome-do-site' });
  });

  it(`copiar ${TRECHO_COPIADO} palavras seguidas do site é copiar, e menos que isso não é`, () => {
    const s = umSite(FICHAS[0].host)!;
    const frase = normalizar(s.paragrafos[1]).trim().split(' ').slice(0, TRECHO_COPIADO).join(' ');
    expect(copiaDoSite(`Eu achei que ${frase} e gostei`, s)).toBe(true);
    const curta = normalizar(s.paragrafos[1]).trim().split(' ').slice(0, TRECHO_COPIADO - 1).join(' ');
    expect(copiaDoSite(`${curta}, e eu gostei`, s)).toBe(false);
    const f = { ...FICHAS[0], oQueFazer: s.paragrafos[1] };
    expect(problemaDaFicha(comFicha(REFERENCIA, f), f)).toEqual({ tipo: 'copiada', campo: 'oQueFazer' });
  });

  it('a mesma ficha para dois sites não descreve nenhum dos dois', () => {
    const copia = { ...FICHAS[0], host: FICHAS[1].host };
    const n = comFicha(REFERENCIA, copia);
    expect(problemaDaFicha(n, copia)).toEqual({ tipo: 'repetida', com: 'Matemática em Vídeo' });
    expect(feita('cinco-fichas', n)).toBe(false);
  });

  it('a referência não copia nada do site', () => {
    for (const f of FICHAS) for (const c of ['assunto', 'paraQuem', 'oQueFazer'] as const) {
      expect(copiaDoSite(f[c], umSite(f.host)!), `${f.host} ${c}`).toBe(false);
    }
  });

  it('sem ficha nenhuma não há dica, e a ficha certa não ganha dica', () => {
    expect(meta('cinco-fichas').dicas!(NAVEGACAO_VAZIA)).toEqual([]);
    expect(meta('cinco-fichas').dicas!(REFERENCIA)).toEqual([]);
    for (const f of FICHAS) expect(dicaDaFicha(REFERENCIA, f)).toBeUndefined();
  });

  it('a dica do campo que falta diz qual pergunta responder', () => {
    const f = { ...FICHAS[2], assunto: '' };
    expect(dicaDaFicha(comFicha(REFERENCIA, f), f)).toBe('Na ficha de Céu de Hoje, falta dizer de que assunto ele trata.');
  });
});

describe('o relatório', () => {
  it('leva os cinco sites e o que a pessoa escreveu de cada um', () => {
    const ev = evidencia(REFERENCIA);
    expect(ev.visits).toHaveLength(5);
    expect(ev.visits[0]).toEqual({
      url: `https://${FICHAS[0].host}/`,
      note: 'Matemática em Vídeo — assunto: Matemática do 6º ao 9º ano; para quem: Quem está no fundamental e trava em conta; o que dá para fazer: Assistir uma aula curtinha e treinar com exercícios que o site corrige',
    });
  });

  it('só leva as fichas que valem', () => {
    const intruso = SITES.find(s => !s.educativo)!;
    const n = comFicha(REFERENCIA, { host: intruso.host, assunto: 'Trabalhos', paraQuem: 'Quem tem trabalho', oQueFazer: 'Baixar um trabalho de escola pronto' });
    expect(fichasValidas(n)).toHaveLength(5);
    expect(evidencia(n).visits.map(v => v.url)).not.toContain(`https://${intruso.host}/`);
  });
});
