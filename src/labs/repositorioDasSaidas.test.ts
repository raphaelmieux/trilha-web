import { describe, it, expect } from 'vitest';
import { rodar, escreverArquivo, mudancas, type Maquina } from './terminal';
import { validarTerminal, mensagemDiz, permissoesDoApp } from '../lib/terminalValidator';
import {
  RAIZ_DAS_SAIDAS, commitsDasSaidas, computadorDasSaidas, mudancasPendentesDasSaidas, readmeDasSaidas,
} from './repositorioDasSaidas';
import { projetoFlutterDaEtapa } from './saidasDoClubeFlutter';
import { projetoAndroidDaEtapa } from './saidasDoClubeAndroid';
import { projetoIosDaEtapa } from './saidasDoClubeIos';
import type { PlataformaMobile } from './appDoProjeto';
import { VERIFICACOES_DAS_VERSOES } from './metasDaCcMb005';

/*
  O repositório do módulo 9 da CC-MB005, nas três plataformas.

  Como na agenda da CC-FE007, o que se confere é o caminho: um commit por
  mudança chega aos vinte e aos cinco dias, e o `git add .` chega aos cinco
  dias com dezesseis. E o README de um aplicativo precisa dizer como pô-lo no
  celular de outra pessoa e para que serve cada licença que ele pede.
*/

const VERSOES_DA_CC_MB005 = VERIFICACOES_DAS_VERSOES;

const PLATAFORMAS: PlataformaMobile[] = ['flutter', 'android', 'ios'];
const ULTIMA_ETAPA = { flutter: projetoFlutterDaEtapa, android: projetoAndroidDaEtapa, ios: projetoIosDaEtapa } as const;

function sessao(linhas: string[], inicial: Maquina) {
  let maquina = inicial;
  for (const linha of linhas) maquina = rodar(maquina, linha).maquina;
  return maquina;
}

const verdes = (maquina: Maquina, ids = VERSOES_DA_CC_MB005) =>
  validarTerminal({ maquina, executados: [] }, ids).filter(r => r.passed).map(r => r.id);

const umPorArquivo = (p: PlataformaMobile) =>
  mudancasPendentesDasSaidas(p).flatMap(m => [`git add ${m.arquivo}`, `git commit -m "${m.mensagem}"`]);

const comReadme = (p: PlataformaMobile, texto = readmeDasSaidas(p)) => (m: Maquina) =>
  sessao(['git add README.md', 'git commit -m "Escreve a instalação e as permissões no README"'], escreverArquivo(m, 'README.md', texto));

/** A referência inteira: as cinco mudanças, cada uma no seu commit, e o README. */
const resolvido = (p: PlataformaMobile) => comReadme(p)(sessao(umPorArquivo(p), computadorDasSaidas(p)));

describe.each(PLATAFORMAS)('o repositório das Saídas em %s', p => {
  it('chega com quinze commits em quatro dias e cinco mudanças sem commit, em cinco arquivos', () => {
    const m = computadorDasSaidas(p);
    const commits = commitsDasSaidas(p);
    expect(m.repo?.commits).toHaveLength(15);
    expect(new Set(commits.map(c => c.data)).size).toBe(4);
    expect(commits.every(c => c.data! < m.hoje!)).toBe(true);
    const { modificados, novos, apagados } = mudancas(m);
    const pendentes = mudancasPendentesDasSaidas(p).map(x => `${RAIZ_DAS_SAIDAS}/${x.arquivo}`);
    expect(new Set(pendentes).size).toBe(5);
    expect([...modificados, ...novos, ...apagados].sort()).toEqual([...pendentes].sort());
  });

  it('cada commit da história muda alguma coisa, e o último é o app da lição do tablet', () => {
    const commits = commitsDasSaidas(p);
    commits.forEach((c, i) => {
      if (i === 0) return;
      expect(JSON.stringify(c.arvore), c.mensagem).not.toBe(JSON.stringify(commits[i - 1].arvore));
    });
    const ultimo = commits[commits.length - 1].arvore;
    for (const [nome, texto] of Object.entries(ULTIMA_ETAPA[p]('adaptar'))) {
      expect(ultimo[`${RAIZ_DAS_SAIDAS}/${nome}`], nome).toBe(texto);
    }
  });

  it('as mensagens da história e as da referência dizem o que mudou', () => {
    for (const c of commitsDasSaidas(p)) expect(mensagemDiz(c.mensagem), c.mensagem).toBe(true);
    for (const x of mudancasPendentesDasSaidas(p)) expect(mensagemDiz(x.mensagem), x.mensagem).toBe(true);
  });

  it('nenhuma tarefa abre verde', () => {
    expect(verdes(computadorDasSaidas(p))).toEqual([]);
  });

  it('um commit por mudança e o README escrito e versionado fecham a lição', () => {
    expect(verdes(resolvido(p))).toEqual(VERSOES_DA_CC_MB005);
  });

  it('git add . chega ao quinto dia sem chegar aos vinte, e junta assuntos', () => {
    const m = comReadme(p)(sessao(['git add .', 'git commit -m "Ajusta o texto, a versão e o ícone"'], computadorDasSaidas(p)));
    const v = verdes(m);
    expect(v).toContain('cincoDias');
    expect(v).toContain('arvoreLimpa');
    expect(v).not.toContain('vinteCommits');
    expect(v).not.toContain('umAssuntoPorCommit');
  });

  it('o README mexido depois do commit não é o que está versionado', () => {
    const m = escreverArquivo(resolvido(p), 'README.md', `${readmeDasSaidas(p)}\nMais uma linha.\n`);
    expect(verdes(m)).not.toContain('leiameDoAppVersionado');
  });

  it('a permissão listada sem dizer para que serve não fecha', () => {
    const seco = readmeDasSaidas(p).replace(/^- \*\*Notificações\*\*:.*$/m, '- Notificações');
    expect(verdes(escreverArquivo(resolvido(p), 'README.md', seco), ['leiameDoAppPermissoes'])).toEqual([]);
  });

  it('instalação sem passos numerados não fecha', () => {
    const corrido = readmeDasSaidas(p).replace(/^\d+\. /gm, '');
    expect(verdes(escreverArquivo(resolvido(p), 'README.md', corrido), ['leiameDoAppInstala'])).toEqual([]);
  });
});

describe('as permissões saem do repositório', () => {
  const arquivosDe = (p: PlataformaMobile) => commitsDasSaidas(p)[14].arvore;

  it('o Android e o Flutter pedem internet e notificação; o iPhone só notificação', () => {
    expect(permissoesDoApp(arquivosDe('flutter'))).toEqual(['INTERNET', 'POST_NOTIFICATIONS']);
    expect(permissoesDoApp(arquivosDe('android'))).toEqual(['INTERNET', 'POST_NOTIFICATIONS']);
    expect(permissoesDoApp(arquivosDe('ios'))).toEqual(['POST_NOTIFICATIONS']);
  });

  it('o README que esquece a internet não fecha no Android', () => {
    const semInternet = readmeDasSaidas('android').replace(/^- \*\*Internet\*\*:.*\n/m, '');
    expect(verdes(escreverArquivo(resolvido('android'), 'README.md', semInternet), ['leiameDoAppPermissoes'])).toEqual([]);
  });

  it('"baixe o APK e abra" trava no celular da outra pessoa', () => {
    const semLicenca = readmeDasSaidas('flutter').replace(/^2\. .*$/m, '2. Toque no arquivo para abrir.');
    expect(verdes(escreverArquivo(resolvido('flutter'), 'README.md', semLicenca), ['leiameDoAppInstala'])).toEqual([]);
  });

  it('o README do Android não serve ao iPhone', () => {
    expect(verdes(escreverArquivo(resolvido('ios'), 'README.md', readmeDasSaidas('android')), ['leiameDoAppInstala'])).toEqual([]);
  });
});
