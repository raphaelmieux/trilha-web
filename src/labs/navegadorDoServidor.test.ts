import { describe, it, expect } from 'vitest';
import {
  enderecoDigitado, folhasPedidas, paginaComBastidor, pedidoDoFormulario, pedidoGet, proximoPasso,
  resolverEndereco, telaDaResposta,
} from './navegadorDoServidor';
import type { RespostaHttp } from './servidorSimulado';

/*
  As regras do navegador da página dinâmica. Cada uma erra calado se
  invertida: o formulário GET mandando os campos no corpo não chega a
  req.query; o 303 repetindo o POST cadastra duas vezes quem recarregou; e a
  folha que fica como <link> sai sem estilo, porque o iframe não alcança o
  servidor.
*/

const resposta = (status: number, cabecalhos: [string, string][], corpo = ''): RespostaHttp =>
  ({ status, mensagem: '', cabecalhos, corpo, bytes: corpo.length });

describe('o endereço', () => {
  it('resolve o relativo a partir da página, e recusa outro site', () => {
    expect(resolverEndereco('cadastro', '/')).toBe('/cadastro');
    expect(resolverEndereco('../contato?x=1', '/a/b')).toBe('/contato?x=1');
    expect(resolverEndereco('http://localhost:3000/membros', '/')).toBe('/membros');
    expect(resolverEndereco('https://www.adventistas.org/', '/')).toBeNull();
    expect(resolverEndereco('http://localhost:8080/', '/')).toBeNull();
  });

  it('entende o que se digita na barra', () => {
    expect(enderecoDigitado('localhost:3000')).toBe('/');
    expect(enderecoDigitado('localhost:3000/contato')).toBe('/contato');
    expect(enderecoDigitado('/cadastro')).toBe('/cadastro');
    expect(enderecoDigitado('')).toBe('/');
    expect(enderecoDigitado('google.com')).toBeNull();
  });
});

describe('o formulário', () => {
  it('no POST manda os campos no corpo, codificados', () => {
    const p = pedidoDoFormulario('post', '/cadastro', [['nome', "Zé d'Ávila"], ['email', 'a@b.c']], '/cadastro')!;
    expect(p.metodo).toBe('POST');
    expect(p.corpo).toBe('nome=Z%C3%A9+d%27%C3%81vila&email=a%40b.c');
    expect(p.cabecalhos).toContainEqual(['content-type', 'application/x-www-form-urlencoded']);
    expect(p.cabecalhos).toContainEqual(['content-length', String(p.corpo.length)]);
  });

  it('no GET, e sem method, manda no endereço; sem action, para a própria página', () => {
    const p = pedidoDoFormulario('', '', [['busca', 'Tucano']], '/membros?antigo=1')!;
    expect(p.metodo).toBe('GET');
    expect(p.caminho).toBe('/membros?busca=Tucano');
    expect(p.corpo).toBe('');
  });
});

describe('o redirecionamento', () => {
  const post = pedidoDoFormulario('post', '/cadastro', [['nome', 'Ana']], '/cadastro')!;

  it('depois do 303 (e do 302 e do 301) o navegador pede com GET', () => {
    for (const s of [301, 302, 303]) {
      const p = proximoPasso(resposta(s, [['Location', '/bem-vindo']]), post)!;
      expect(p.metodo, String(s)).toBe('GET');
      expect(p.caminho).toBe('/bem-vindo');
      expect(p.corpo).toBe('');
    }
  });

  it('o 307 repete o pedido, e o 200 não é redirecionamento', () => {
    expect(proximoPasso(resposta(307, [['location', '/outro']]), post)).toMatchObject({ metodo: 'POST', caminho: '/outro', corpo: 'nome=Ana' });
    expect(proximoPasso(resposta(200, []), post)).toBeNull();
  });
});

describe('a página na moldura', () => {
  it('troca a folha do site pelo conteúdo dela, e põe o bastidor antes dos scripts da página', () => {
    const html = '<!DOCTYPE html><html><head><link rel="stylesheet" href="/estilo.css"><script src="app.js"></script></head><body><a href="https://x.org">x</a></body></html>';
    expect(folhasPedidas(html, '/')).toEqual(['/estilo.css']);
    const pronta = paginaComBastidor(html, { '/estilo.css': 'body { color: red; }' }, '/');
    expect(pronta).toContain('<style>body { color: red; }</style>');
    expect(pronta).not.toContain('<link');
    expect(pronta.indexOf('__navegador')).toBeLessThan(pronta.indexOf('app.js'));
  });

  it('a folha de outro site fica como estava, e a que não veio também', () => {
    const html = '<head><link rel="stylesheet" href="https://cdn.x/a.css"><link rel="stylesheet" href="falta.css"></head>';
    expect(folhasPedidas(html, '/')).toEqual(['/falta.css']);
    expect(paginaComBastidor(html, {}, '/')).toContain('href="https://cdn.x/a.css"');
  });

  it('HTML é página, JSON é texto arrumado, e a recusa é a página de erro do navegador', () => {
    expect(telaDaResposta(resposta(200, [['Content-Type', 'text/html; charset=utf-8']], '<title> Oi </title>'), '/').tipo).toBe('pagina');
    expect(telaDaResposta(resposta(200, [['Content-Type', 'application/json']], '{"a":1}'), '/x')).toEqual({ tipo: 'texto', caminho: '/x', texto: '{\n  "a": 1\n}', status: 200 });
    expect(telaDaResposta({ falha: 'recusado', mensagem: 'x' }, '/').tipo).toBe('recusado');
    expect(pedidoGet('/').cabecalhos).toContainEqual(['host', 'localhost:3000']);
  });
});
