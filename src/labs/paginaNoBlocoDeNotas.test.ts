// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import {
  COMPUTADOR_INICIAL, METAS_DA_PAGINA, PAGINA_DE_REFERENCIA,
  abrirNoNavegador, camposPresentes, ehPagina, itensDoMenu, nomeAoSalvar, nomeNaPasta,
  paginaEmFoco, recarregar, salvar,
  type ComputadorDaPagina,
} from './paginaNoBlocoDeNotas';

const feitas = (c: ComputadorDaPagina) =>
  METAS_DA_PAGINA.filter(m => m.feita(c)).map(m => m.id);

const meta = (id: string) => METAS_DA_PAGINA.find(m => m.id === id)!;

describe('a página no bloco de notas', () => {
  it('nenhuma tarefa abre verde no computador de partida', () => {
    expect(feitas(COMPUTADOR_INICIAL)).toEqual([]);
  });

  it('a página de referência, salva com Todos os arquivos e aberta no navegador, fecha todas', () => {
    const nome = nomeAoSalvar('contato.html', 'todos');
    let c = salvar(COMPUTADOR_INICIAL, nome, PAGINA_DE_REFERENCIA, 1);
    c = abrirNoNavegador(c, nome);
    expect(feitas(c)).toEqual(METAS_DA_PAGINA.map(m => m.id));
  });

  it('com o tipo de texto, o .txt entra no fim, e a página não abre no navegador', () => {
    const nome = nomeAoSalvar('contato.html', 'txt');
    expect(nome).toBe('contato.html.txt');
    expect(ehPagina(nome)).toBe(false);
    let c = salvar(COMPUTADOR_INICIAL, nome, PAGINA_DE_REFERENCIA, 1);
    c = abrirNoNavegador(c, nome);
    expect(c.navegador).toBeNull();
    expect(meta('extensao').feita(c)).toBe(false);
    expect(meta('extensao').detalhe(c)).toContain('contato.html.txt');
    /* E as tarefas das tags não ficam verdes com o texto num arquivo de texto:
       o navegador nunca chegaria a ler aquilo. */
    expect(meta('title').feita(c)).toBe(false);
  });

  it('com as extensões escondidas, a página disfarçada aparece com o nome que engana', () => {
    expect(nomeNaPasta('contato.html.txt', false)).toBe('contato.html');
    expect(nomeNaPasta('contato.html.txt', true)).toBe('contato.html.txt');
    expect(nomeNaPasta('contato.html', false)).toBe('contato');
  });

  it('nome vazio vira o Sem título que o programa propõe', () => {
    expect(nomeAoSalvar('  ', 'txt')).toBe('Sem título.txt');
    expect(nomeAoSalvar('notas.txt', 'txt')).toBe('notas.txt');
  });

  it('salvar de novo não muda o navegador: a tarefa dele volta a vermelho até recarregar', () => {
    let c = salvar(COMPUTADOR_INICIAL, 'contato.html', PAGINA_DE_REFERENCIA, 1);
    c = abrirNoNavegador(c, 'contato.html');
    expect(meta('navegador').feita(c)).toBe(true);
    c = salvar(c, 'contato.html', PAGINA_DE_REFERENCIA.replace('Contato</title>', 'Fale conosco</title>'), 2);
    expect(meta('navegador').feita(c)).toBe(false);
    expect(meta('navegador').detalhe(c)).toContain('F5');
    c = recarregar(c);
    expect(meta('navegador').feita(c)).toBe(true);
  });

  it('o que se confere é o arquivo salvo, e não o que está no editor', () => {
    /* Só o esqueleto salvo: o resto, por mais que esteja escrito no editor, não conta. */
    const c = salvar(COMPUTADOR_INICIAL, 'contato.html', '<html><head></head><body></body></html>', 1);
    expect(meta('body').feita(c)).toBe(true);
    expect(meta('title').feita(c)).toBe(false);
    expect(meta('formulario').feita(c)).toBe(false);
  });

  it('body inventado pelo leitor não conta como body escrito', () => {
    const c = salvar(COMPUTADOR_INICIAL, 'contato.html', '<h1>Oi</h1>', 1);
    expect(meta('body').feita(c)).toBe(false);
  });

  it('tag vazia não conta, e tag dentro de comentário também não', () => {
    let c = salvar(COMPUTADOR_INICIAL, 'contato.html', '<body><header></header><footer> </footer></body>', 1);
    expect(meta('header').feita(c)).toBe(false);
    expect(meta('footer').feita(c)).toBe(false);
    c = salvar(COMPUTADOR_INICIAL, 'contato.html', '<body><!-- <header>Clube</header> --></body>', 1);
    expect(meta('header').feita(c)).toBe(false);
  });

  it('o menu pede dois itens com texto, e diz quanto falta', () => {
    expect(itensDoMenu('<menu><li>Início</li></menu>')).toBe(1);
    expect(itensDoMenu('<menu><li>Início</li><li> </li></menu>')).toBe(1);
    expect(itensDoMenu('<menu><li>Início</li><li>Contato</li></menu>')).toBe(2);
    const c = salvar(COMPUTADOR_INICIAL, 'contato.html', '<body><menu><li>Início</li></menu></body>', 1);
    expect(meta('menu').andamento?.(c)).toBe('1 de 2 itens');
  });

  it('o campo sem name, ou com o tipo errado, não conta, e o campo fora do form também não', () => {
    expect(camposPresentes('<form><input type="email"></form>')).toEqual([]);
    expect(camposPresentes('<form><input type="text" name="email"></form>')).toEqual(['nome']);
    expect(camposPresentes('<input type="tel" name="telefone">')).toEqual([]);
    expect(camposPresentes('<form><input name="nome"><textarea name="m"></textarea></form>')).toEqual(['nome', 'mensagem']);
  });

  it('o formulário diz quantos campos já conferem', () => {
    const c = salvar(COMPUTADOR_INICIAL, 'contato.html', '<body><form><input type="text" name="nome"><textarea name="m"></textarea></form></body>', 1);
    expect(meta('formulario').andamento?.(c)).toBe('2 de 4 campos');
    expect(meta('formulario').detalhe(c)).toContain('E-mail');
  });

  it('a página em foco é a aberta no navegador, e sem ela a última salva', () => {
    let c = salvar(COMPUTADOR_INICIAL, 'a.html', 'A', 1);
    c = salvar(c, 'b.html', 'B', 2);
    expect(paginaEmFoco(c)?.nome).toBe('b.html');
    c = abrirNoNavegador(c, 'a.html');
    expect(paginaEmFoco(c)?.nome).toBe('a.html');
  });
});
