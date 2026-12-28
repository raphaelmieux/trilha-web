import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { montarRoteador } from '../../scripts/roteadorDoNavegador.mjs';

/*
  O roteador da prévia da CC-FE006 é montado aqui, e não copiado do pacote.

  Duas coisas erram calado se a montagem mudar. A primeira é levar o React
  junto: a prévia já carregou o dela, e com dois React na página o contexto
  que o HashRouter cria não chega no Link, que reclama de estar fora de um
  roteador — a lição de navegação inteira quebra com uma mensagem que aponta
  para o código de quem estuda. A segunda é a versão: o arquivo tem de ser o
  do pacote que o package-lock fixa, senão a prévia roda um roteador e o
  compilador confere os tipos de outro.
*/
describe('o roteador que a prévia carrega', () => {
  it('lê o React da janela, e não leva o seu', async () => {
    const codigo = await montarRoteador();
    expect(codigo).toMatch(/window\.React\b/);
    expect(codigo).toMatch(/window\.ReactDOM\b/);
    expect(codigo).not.toMatch(/Meta Platforms|Facebook, Inc/);
  }, 60000);

  it('deixa o roteador na janela, com o que as lições usam', async () => {
    const janela: Record<string, unknown> = { React: createRequire(import.meta.url)('react'), ReactDOM: {} };
    new Function('window', `${await montarRoteador()}\nwindow.ReactRouterDOM = ReactRouterDOM;`)(janela);
    const r = janela.ReactRouterDOM as Record<string, unknown>;
    for (const nome of ['HashRouter', 'Routes', 'Route', 'Link', 'NavLink', 'Navigate', 'useParams', 'useNavigate']) {
      expect(r[nome], nome).toBeDefined();
    }
  }, 60000);

  it('é o roteador que o package-lock fixa', async () => {
    const { version } = createRequire(import.meta.url)('react-router-dom/package.json') as { version: string };
    /* O cabeçalho de licença diz a versão — "React Router DOM v6..." até a 6,
       "react-router-dom v7..." da 7 em diante. */
    const cabecalho = new RegExp(`react[ -]router[ -]dom v${version.replace(/\./g, '\\.')}\\b`, 'i');
    expect(await montarRoteador()).toMatch(cabecalho);
  }, 60000);
});
