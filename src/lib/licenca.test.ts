import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
  A licença é dita em quatro lugares, e eles precisam dizer a mesma coisa.

  A plataforma passou de MIT a AGPL-3.0-only quando embutiu o `scratch-gui`. O
  LICENSE, o package.json e o rodapé mudaram, e o README continuou dizendo
  "MIT" por meses: quem chegasse pelo repositório e lesse só a página de
  entrada levava uma licença que não é a do código, e a AGPL é justamente a que
  cobra de quem recebe. Nada estourava, porque nada lia o README.
*/

const raiz = join(__dirname, '..', '..');
const ler = (arquivo: string) => readFileSync(join(raiz, arquivo), 'utf8');

describe('a licença', () => {
  const pacote = JSON.parse(ler('package.json')) as { license: string };

  it('o package.json diz AGPL-3.0-only', () => {
    expect(pacote.license).toBe('AGPL-3.0-only');
  });

  it('o LICENSE é o texto da AGPL versão 3', () => {
    expect(ler('LICENSE')).toMatch(/GNU AFFERO GENERAL PUBLIC LICENSE\s+Version 3/);
  });

  it('o README diz a mesma licença, e não outra', () => {
    const readme = ler('README.md');
    const secao = readme.slice(readme.indexOf('## Licença'));
    expect(secao).toContain(pacote.license);
    expect(secao).not.toMatch(/\bMIT\]|\[MIT|\bBSD\]|\bApache\]/);
  });

  it('o rodapé de toda tela nomeia a AGPL', () => {
    expect(ler('src/components/ui/CodigoFonte.tsx')).toContain('AGPL-3.0');
  });
});
