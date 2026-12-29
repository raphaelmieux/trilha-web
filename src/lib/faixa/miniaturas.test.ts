import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, mkdir, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { pecasDaFaixa } from './ultimasDaFaixa';
import { alturaNoPano, miniaturaDe } from './panoDaEntrada';
// @ts-expect-error o script do build é JavaScript puro, sem declaração de tipos
import { ALTURA_DA_MINIATURA, PASTAS_DE_ARTE, montarMiniaturas } from '../../../scripts/miniaturasDaFaixa.mjs';

/*
  As miniaturas do pano da tela de entrar.

  O pano pede a miniatura de toda peça com arte (`miniaturaDe`), e quem a faz
  é o build (`scripts/miniaturasDaFaixa.mjs`), olhando três pastas. Se uma arte
  passar a morar numa quarta, o build não a vê e o pano mostra um buraco — sem
  erro, porque imagem de fundo que não carrega não avisa ninguém. E se a peça
  crescer no pano sem a miniatura crescer junto, ela sai borrada.
*/

const alturas = ALTURA_DA_MINIATURA as Record<string, number>;

describe('as miniaturas da Faixa', () => {
  it('saem de toda pasta em que o catálogo põe arte', () => {
    const pastas = new Set(pecasDaFaixa().flatMap(p => (p.arte ? [p.arte.split('/')[1]] : [])));
    expect(pastas.size).toBeGreaterThan(0);
    for (const pasta of pastas) expect(PASTAS_DE_ARTE, pasta).toContain(pasta);
  });

  it('têm o dobro da altura em que a peça aparece no pano, para a tela de densidade dupla', () => {
    for (const p of pecasDaFaixa()) {
      if (!p.arte) continue;
      const pasta = miniaturaDe(p.arte).split('/')[2];
      expect(alturas[pasta], p.id).toBeGreaterThanOrEqual(2 * alturaNoPano(p));
    }
  });
});

describe('o build das miniaturas', () => {
  let raiz = '';
  afterEach(async () => { if (raiz) await rm(raiz, { recursive: true, force: true }); });

  const png = (largura: number, altura: number) =>
    sharp({ create: { width: largura, height: altura, channels: 4, background: { r: 200, g: 40, b: 20, alpha: 1 } } }).png().toBuffer();

  async function montar() {
    raiz = await mkdtemp(join(tmpdir(), 'miniaturas-'));
    for (const pasta of PASTAS_DE_ARTE as string[]) await mkdir(join(raiz, 'public', 'assets', pasta), { recursive: true });
    await writeFile(join(raiz, 'public', 'assets', 'specialties', 'AP999.png'), await png(710, 558));
    await writeFile(join(raiz, 'public', 'assets', 'pins', 'curioso.png'), await png(300, 300));
  }
  const miniatura = (pasta: string, nome: string) => join(raiz, 'public', 'assets', 'miniaturas', pasta, nome);

  it('faz uma por arte, na altura da pasta, e não refaz a que já está em dia', async () => {
    await montar();
    expect(await montarMiniaturas(raiz)).toBe(2);
    const meta = await sharp(miniatura('specialties', 'AP999.webp')).metadata();
    expect(meta.format).toBe('webp');
    expect(meta.height).toBe(alturas.specialties);
    expect(await montarMiniaturas(raiz)).toBe(0);
  });

  it('refaz a miniatura da arte que mudou', async () => {
    await montar();
    await montarMiniaturas(raiz);
    const futuro = new Date(Date.now() + 60_000);
    await utimes(join(raiz, 'public', 'assets', 'pins', 'curioso.png'), futuro, futuro);
    expect(await montarMiniaturas(raiz)).toBe(1);
  });

  /* Arte retirada não pode continuar servida pelo site. */
  it('apaga a miniatura que ficou sem arte', async () => {
    await montar();
    await montarMiniaturas(raiz);
    await rm(join(raiz, 'public', 'assets', 'pins', 'curioso.png'));
    await montarMiniaturas(raiz);
    expect(await readdir(join(raiz, 'public', 'assets', 'miniaturas', 'pins'))).toEqual([]);
  });

  /* A data só diz se a arte mudou: com a altura pedida diferente, toda
     miniatura continuaria mais nova que a arte e nenhuma se refaria. */
  it('refaz todas quando as alturas gravadas não são as de agora', async () => {
    await montar();
    await montarMiniaturas(raiz);
    await writeFile(join(raiz, 'public', 'assets', 'miniaturas', 'alturas.json'), '{"specialties":10}');
    expect(await montarMiniaturas(raiz)).toBe(2);
  });
});
