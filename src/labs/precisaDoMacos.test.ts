import { describe, it, expect } from 'vitest';
import { arquivosDoMacos, mudancasQueAlcancam, SEMPRE } from '../../scripts/precisaDoMacos.mjs';

/*
  O job do macOS roda só no PR que alcança o que ele confere, e a conta sai
  das importações do próprio teste. As duas metades erram calado: um arquivo
  de Swift que a conta deixasse de ver faria o job pular justamente a mudança
  que ele existe para pegar, e um currículo de outra vereda que ela visse o
  faria esperar por máquina em PR que não tem o que olhar.
*/

describe('o que o job do macOS confere', () => {
  it('lê o simulador de Swift, o SwiftUI, o app do iPhone e a vereda de Swift', async () => {
    const lidos = await arquivosDoMacos();
    for (const f of [
      'src/labs/swiftuiDeVerdade.test.ts', 'src/labs/swiftuiDeVerdade.ts', 'src/labs/swiftSimulado.ts',
      'src/labs/bibliotecasSwiftUI.ts', 'src/labs/appIos.ts', 'src/labs/referenciasDaCcMb004.ts',
      'src/labs/saidasDoClubeIos.ts', 'src/curriculum/swift.ts', 'src/curriculum/questoesDeSwift.ts',
    ]) expect(lidos.has(f), f).toBe(true);
  });

  it('não atravessa o registro de veredas', async () => {
    const lidos = await arquivosDoMacos();
    expect(lidos.has('src/curriculum/veredas.ts')).toBe(false);
    expect([...lidos].filter(f => f.startsWith('src/curriculum/')).length).toBeLessThan(10);
  });

  it('roda com mudança de Swift e com o workflow, e pula com o resto', async () => {
    expect(await mudancasQueAlcancam(['src/labs/appIos.ts', 'CLAUDE.md'])).toEqual(['src/labs/appIos.ts']);
    expect(await mudancasQueAlcancam(['src/curriculum/swift.ts'])).toEqual(['src/curriculum/swift.ts']);
    for (const f of SEMPRE) expect(await mudancasQueAlcancam([f])).toEqual([f]);
    expect(await mudancasQueAlcancam([
      'CLAUDE.md', 'src/curriculum/ap035.ts', 'src/curriculum/sintaxeHtml.ts', 'src/lib/insignias.ts',
      'supabase/migrations/20261223190000_insignias_ap064.sql', 'public/curriculum files/AP034 Internet.pdf',
    ])).toEqual([]);
  });
});
