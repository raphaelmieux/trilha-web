import { describe, it, expect } from 'vitest';
import {
  EMAIL_DA_ANA, ETAPA_DA_SEMANA_PASSADA, ETAPA_DE_AGORA, METAS_DO_INSTALAVEL,
  abrirApp, aceitarConvite, arquivar, comandoDoFlutter, contextoDoInstalavel, convidar, distribuir, enviar,
  gerarAssinado, instalar, instalarTestFlight, permitirDesconhecidos, problemaDaChave, terminarProcessamento,
  tocarNoArquivo, type ContextoDoInstalavel, type EscolhaDoAssistente,
} from './instalavelDoApp';
import type { PlataformaMobile } from './appDoProjeto';

/*
  O instalável da CC-MB005, nas três plataformas.

  Nenhuma tarefa abre feita, a referência fecha todas, e cada armadilha — o
  APK da semana passada, o .aab que o Android Studio propõe primeiro, o
  convite mandado antes de o build novo ficar pronto — deixa a última tarefa
  vermelha, com o app velho de verdade no celular da Ana.
*/

const feitas = (ctx: ContextoDoInstalavel) => METAS_DO_INSTALAVEL.filter(m => m.feita(ctx)).map(m => m.id);
const TODAS = METAS_DO_INSTALAVEL.map(m => m.id);

const CHAVE: EscolhaDoAssistente['chave'] = { caminho: '/home/desbravador/chaves/saidas.jks', senha: 'pioneiros', apelido: 'saidas' };

/** A Ana recebe, permite, instala e abre. */
const naAnaAndroid = (ctx: ContextoDoInstalavel) =>
  abrirApp(instalar(permitirDesconhecidos(tocarNoArquivo(ctx), true)));

const referencia: Record<PlataformaMobile, () => ContextoDoInstalavel> = {
  flutter: () => naAnaAndroid(enviar(comandoDoFlutter(contextoDoInstalavel('flutter'), 'flutter build apk').ctx, 'build/app/outputs/flutter-apk/app-release.apk')),
  android: () => naAnaAndroid(enviar(gerarAssinado(contextoDoInstalavel('android'), { formato: 'apk', chave: CHAVE, variante: 'release' }), 'app/release/app-release.apk')),
  ios: () => {
    let c = terminarProcessamento(distribuir(arquivar(contextoDoInstalavel('ios')), 'testflight'));
    c = convidar(c, EMAIL_DA_ANA);
    return abrirApp(instalar(aceitarConvite(instalarTestFlight(c))));
  },
};

describe.each(['flutter', 'android', 'ios'] as PlataformaMobile[])('o instalável em %s', p => {
  it('nenhuma tarefa abre feita', () => {
    expect(feitas(contextoDoInstalavel(p))).toEqual([]);
  });

  it('a referência fecha todas, com o app de agora no celular da Ana', () => {
    const c = referencia[p]();
    expect(feitas(c)).toEqual(TODAS);
    expect(c.ana.instalado).toBe(ETAPA_DE_AGORA);
  });

  it('toda tarefa tem passo a passo na plataforma', () => {
    for (const m of METAS_DO_INSTALAVEL) expect(m.passos[p].length, m.id).toBeGreaterThan(0);
  });
});

describe('as armadilhas', () => {
  it('o APK da semana passada instala sem reclamar, e a Ana fica com o app velho', () => {
    for (const p of ['flutter', 'android'] as const) {
      const pasta = contextoDoInstalavel(p).pasta[0];
      expect(pasta.etapa).toBe(ETAPA_DA_SEMANA_PASSADA);
      const c = naAnaAndroid(enviar(contextoDoInstalavel(p), pasta.caminho));
      expect(c.ana.instalado).toBe(ETAPA_DA_SEMANA_PASSADA);
      const v = feitas(c);
      expect(v).toContain('instalou-sem-ide');
      expect(v).not.toContain('mandou-o-que-abre');
      expect(v).not.toContain('abre-a-versao-de-agora');
    }
  });

  it('o .aab não tem quem o abra no celular', () => {
    const c = tocarNoArquivo(enviar(gerarAssinado(contextoDoInstalavel('android'), { formato: 'aab', chave: CHAVE, variante: 'release' }), 'app/release/app-release.aab'));
    expect(c.ana.tela).toBe('sem-app-para-abrir');
    expect(instalar(permitirDesconhecidos(c, true)).ana.instalado).toBeNull();
    expect(feitas(c)).not.toContain('gerou-o-instalavel');
    const f = comandoDoFlutter(contextoDoInstalavel('flutter'), 'flutter build appbundle').ctx;
    expect(feitas(f)).not.toContain('gerou-o-instalavel');
  });

  it('sem permitir apps desconhecidos, o Android barra o APK', () => {
    const c = tocarNoArquivo(enviar(comandoDoFlutter(contextoDoInstalavel('flutter'), 'flutter build apk').ctx, 'build/app/outputs/flutter-apk/app-release.apk'));
    expect(c.ana.tela).toBe('bloqueado');
    expect(instalar(c).ana.instalado).toBeNull();
  });

  it('chave com senha curta não assina nada', () => {
    const curta = { formato: 'apk' as const, chave: { ...CHAVE, senha: '123' }, variante: 'release' as const };
    expect(problemaDaChave(curta)).toMatch(/6 caracteres/);
    expect(gerarAssinado(contextoDoInstalavel('android'), curta).pasta).toHaveLength(1);
  });

  it('o flutter install pede o aparelho no cabo, e a Ana não está ali', () => {
    const r = comandoDoFlutter(contextoDoInstalavel('flutter'), 'flutter install');
    expect(r.saida.join('\n')).toContain('No supported devices connected.');
    expect(r.ctx).toEqual(contextoDoInstalavel('flutter'));
  });

  it('convidar antes de o build novo sair do processamento instala o build 1', () => {
    let c = distribuir(arquivar(contextoDoInstalavel('ios')), 'testflight');
    c = abrirApp(instalar(aceitarConvite(instalarTestFlight(convidar(c, EMAIL_DA_ANA)))));
    expect(c.ana.instalado).toBe(ETAPA_DA_SEMANA_PASSADA);
    expect(feitas(c)).not.toContain('abre-a-versao-de-agora');
    /* Quando o novo fica pronto, ela atualiza pelo TestFlight. */
    const depois = abrirApp(instalar(terminarProcessamento(c)));
    expect(feitas(depois)).toEqual(TODAS);
  });

  it('o .ipa da depuração não abre no iPhone da Ana', () => {
    const c = distribuir(arquivar(contextoDoInstalavel('ios')), 'depuracao');
    const r = tocarNoArquivo(enviar(c, 'Saidas/Saidas.ipa'));
    expect(r.ana.tela).toBe('sem-app-para-abrir');
    expect(feitas(r)).toEqual([]);
  });

  it('o convite para outro e-mail não chega à Ana', () => {
    let c = terminarProcessamento(distribuir(arquivar(contextoDoInstalavel('ios')), 'testflight'));
    c = aceitarConvite(instalarTestFlight(convidar(c, 'ana@gmail.com')));
    expect(c.ana.conviteAceito).toBe(false);
  });
});
