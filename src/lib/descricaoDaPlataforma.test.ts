import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/*
  A descrição da plataforma aparece fora dela: na prévia do link que alguém
  manda no grupo do clube, no buscador e na janela de instalar como aplicativo.
  Ela dizia "para as especialidades AP034 e AP035" quando já havia treze
  trilhas e cinquenta e uma veredas, e nada reprovava, porque nenhuma tela da
  plataforma a lê.

  Mora em dois arquivos que não sabem um do outro, o `index.html` e o
  `manifest.json`. A trava cobra que digam o mesmo e que não citem trilha nem
  vereda: texto com lista de códigos envelhece no dia em que a próxima abre.
*/

const RAIZ = resolve(__dirname, '../..');

function descricoes() {
  const html = readFileSync(resolve(RAIZ, 'index.html'), 'utf8');
  const manifesto = JSON.parse(readFileSync(resolve(RAIZ, 'public/manifest.json'), 'utf8')) as { description?: string };
  return { html: html.match(/<meta name="description" content="([^"]*)"/)?.[1], manifesto: manifesto.description };
}

describe('a descrição da plataforma', () => {
  it('existe nos dois arquivos, e é a mesma', () => {
    const { html, manifesto } = descricoes();
    expect(html, 'o index.html perdeu a descrição').toBeTruthy();
    expect(manifesto, 'o manifest.json perdeu a descrição').toBeTruthy();
    expect(manifesto).toBe(html);
  });

  it('não cita código de trilha nem de vereda', () => {
    const { html } = descricoes();
    expect(html).not.toMatch(/\b[A-Z]{2}\d{3}\b|\bCC-[A-Z]{2}\d{3}\b/);
  });
});
