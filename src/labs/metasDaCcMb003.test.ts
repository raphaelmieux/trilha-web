import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_MB003, contextoInicial, assinaturaDoProjeto, abrir, ATIVIDADE, type LicaoDaCcMb003, type ContextoDoAndroid } from './metasDaCcMb003';
import { contextoDaReferencia } from './referenciasDaCcMb003';
import { compilarAndroid } from './appAndroid';

/*
  As metas da CC-MB003, conferidas pelos dois lados: nenhuma abre verde, e
  a solução de referência fecha todas. É a trava de toda vereda com
  laboratório, e aqui ela também é a única que roda cada armadilha contra
  o programa certo.
*/

const LICOES = Object.keys(LICOES_DA_CC_MB003) as LicaoDaCcMb003[];

describe('as metas da CC-MB003', () => {
  it('cobre as nove lições', () => {
    expect(LICOES).toHaveLength(9);
  });

  it.each(LICOES)('a lição %s abre sem nenhuma meta feita', licao => {
    const ctx: ContextoDoAndroid = { ...contextoInicial(licao) };
    ctx.rodadoNoEmulador = assinaturaDoProjeto(ctx.arquivos);
    const feitas = LICOES_DA_CC_MB003[licao].metas.filter(m => m.feita(ctx)).map(m => m.id);
    expect(feitas).toEqual([]);
  });

  it.each(LICOES)('a referência da lição %s fecha todas as metas', licao => {
    const ctx = contextoDaReferencia(licao);
    const def = LICOES_DA_CC_MB003[licao];
    if (!def.console && !def.caderno) expect(compilarAndroid(ctx.arquivos).erro).toBeNull();
    const faltam = def.metas.filter(m => !m.feita(ctx)).map(m => m.id);
    expect(faltam).toEqual([]);
  });

  it.each(LICOES.filter(l => !LICOES_DA_CC_MB003[l].console && !LICOES_DA_CC_MB003[l].caderno && !LICOES_DA_CC_MB003[l].assistente))(
    'o modelo da lição %s compila — a armadilha acontece rodando', licao => {
      expect(compilarAndroid(LICOES_DA_CC_MB003[licao].arquivos).erro).toBeNull();
    });
});

describe('as armadilhas acontecem', () => {
  const modelo = (l: LicaoDaCcMb003) => contextoInicial(l);

  it('o contador sem estado conta e não redesenha', () => {
    const app = abrir(modelo('estado'));
    expect(app).not.toBeNull();
    app!.tocar(app!.tocaveis().filter(t => t.tipo === 'Checkbox')[0].id);
    expect(app!.textos()).toContain('Presentes: 0');
  });

  it('a câmera aberta sem pedir a permissão derruba o app', () => {
    const app = abrir(modelo('permissao'))!;
    app.tocar(app.acharTocavel('Tirar foto')!);
    expect(app.estado).toBe('travou');
    expect(app.logcat.map(l => l.texto).join('\n')).toContain('java.lang.SecurityException');
  });

  it('o sensor registrado no onCreate acumula ouvintes ao girar', () => {
    const app = abrir(modelo('sensor'))!;
    app.girar(); app.girar();
    expect(app.ouvintesRegistrados).toBe(3);
  });

  it('o nome no remember some ao girar', () => {
    const app = abrir(modelo('ciclo'))!;
    const c = app.campos()[0];
    app.digitar(c.id, 'Davi');
    app.girar();
    expect(app.campos()[0].valor).toBe('');
  });

  it('a lista de estado no rememberSaveable derruba o app ao girar, como no Compose', () => {
    const ctx = modelo('ciclo');
    const arquivos = { ...ctx.arquivos, [ATIVIDADE]: ctx.arquivos[ATIVIDADE]
      .replace('import androidx.compose.runtime.*', 'import androidx.compose.runtime.*\nimport androidx.compose.runtime.saveable.rememberSaveable')
      .replace('val inscritos = remember {', 'val inscritos = rememberSaveable {') };
    const app = abrir({ ...ctx, arquivos })!;
    app.girar();
    expect(app.estado).toBe('travou');
  });
});
