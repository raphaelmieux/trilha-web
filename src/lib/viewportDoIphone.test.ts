// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ajustarViewport, ehIos, viewportSemZoomAoFocar } from './viewportDoIphone';

/*
  O zoom ao focar só acontece no Safari do iPhone, e nenhum navegador daqui o
  reproduz: o que se confere é a promessa. No iOS a viewport ganha o limite;
  fora dele, e no `index.html`, ela não ganha — lá o limite tiraria a pinça de
  quem usa Android, que é a maioria dos celulares de clube.
*/

const RAIZ = resolve(__dirname, '../..');

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const CHROME_NO_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1';
const IPAD_ANTIGO = 'Mozilla/5.0 (iPad; CPU OS 12_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.1 Mobile/15E148 Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A146M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.71 Mobile Safari/537.36';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function documentoCom(viewport: string): Document {
  const doc = document.implementation.createHTMLDocument('');
  const meta = doc.createElement('meta');
  meta.name = 'viewport';
  meta.content = viewport;
  doc.head.append(meta);
  return doc;
}
const viewportDe = (doc: Document) => doc.querySelector<HTMLMetaElement>('meta[name="viewport"]')!.content;

describe('o zoom ao focar, no iPhone', () => {
  it('reconhece iPhone, iPad antigo e o iPad que se apresenta como Mac', () => {
    expect(ehIos({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(ehIos({ userAgent: CHROME_NO_IPHONE, maxTouchPoints: 5 })).toBe(true);
    expect(ehIos({ userAgent: IPAD_ANTIGO, maxTouchPoints: 5 })).toBe(true);
    expect(ehIos({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true);
  });

  it('não confunde Mac, Android nem Windows com iPhone', () => {
    expect(ehIos({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false);
    expect(ehIos({ userAgent: MAC })).toBe(false);
    expect(ehIos({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe(false);
    expect(ehIos({ userAgent: WINDOWS, maxTouchPoints: 10 })).toBe(false);
  });

  it('no iOS, a viewport ganha o limite uma vez e guarda o que já tinha', () => {
    const doc = documentoCom('width=device-width, initial-scale=1.0');
    ajustarViewport(doc, { userAgent: IPHONE, maxTouchPoints: 5 });
    ajustarViewport(doc, { userAgent: IPHONE, maxTouchPoints: 5 });
    expect(viewportDe(doc)).toBe('width=device-width, initial-scale=1.0, maximum-scale=1');
    expect(viewportSemZoomAoFocar('width=device-width, maximum-scale=2')).toBe('width=device-width, maximum-scale=2');
  });

  it('fora do iOS, a viewport fica como está, e a pinça continua livre', () => {
    for (const userAgent of [ANDROID, WINDOWS, MAC]) {
      const doc = documentoCom('width=device-width, initial-scale=1.0');
      ajustarViewport(doc, { userAgent, maxTouchPoints: userAgent === MAC ? 0 : 5 });
      expect(viewportDe(doc), userAgent).toBe('width=device-width, initial-scale=1.0');
    }
  });

  it('o index.html não trava o zoom de ninguém', () => {
    const html = readFileSync(resolve(RAIZ, 'index.html'), 'utf8');
    const viewport = html.match(/<meta name="viewport" content="([^"]*)"/)?.[1];
    expect(viewport, 'o index.html perdeu a viewport').toBeDefined();
    expect(viewport).toContain('width=device-width');
    expect(viewport).not.toMatch(/maximum-scale|user-scalable/i);
  });

  it('o main.tsx ajusta a viewport antes de a primeira tela montar', () => {
    const main = readFileSync(resolve(RAIZ, 'src/main.tsx'), 'utf8');
    const ajuste = main.indexOf('ajustarViewport(document, navigator)');
    expect(ajuste, 'o main.tsx não chama ajustarViewport').toBeGreaterThan(-1);
    expect(ajuste).toBeLessThan(main.indexOf('createRoot('));
  });
});
