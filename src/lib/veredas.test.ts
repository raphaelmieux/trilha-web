// @vitest-environment jsdom
import { passosDaLicao, VEREDAS_DE_UMA_DAS_MODALIDADES } from '../labs/metasDaCcBe006';
import { metasDoCadernoDaCcBe006 } from '../labs/propostaDoServidor';
import { METAS_DO_INSTALAVEL } from '../labs/instalavelDoApp';
import { LICOES_DA_CC_MB002 } from '../labs/metasDaCcMb002';
import { LICOES_DA_CC_MB003 } from '../labs/metasDaCcMb003';
import { METAS_DA_CC_MB005, ehLicaoDeApp } from '../labs/metasDaCcMb005';
import { metasDoCadernoDaCcMb005 } from '../labs/projetoDeAplicativo';
import { LICOES_DA_CC_MB004 } from '../labs/metasDaCcMb004';
import { LICOES_DA_CC_BE001 } from '../labs/metasDaCcBe001';
import { LICOES_DA_CC_BE002 } from '../labs/metasDaCcBe002';
import { LICOES_DA_CC_BE003 } from '../labs/metasDaCcBe003';
import { LICOES_DA_CC_SI001 } from '../labs/metasDaCcSi001';
import { LICOES_DA_CC_SI002 } from '../labs/metasDaCcSi002';
import { LICOES_DA_CC_SI003 } from '../labs/metasDaCcSi003';
import { LICOES_DA_CC_SI004 } from '../labs/metasDaCcSi004';
import { LICOES_DA_CC_IE001 } from '../labs/metasDaCcIe001';
import { LICOES_DA_CC_IE002 } from '../labs/metasDaCcIe002';
import { passosDaImplantacao } from '../labs/metasDaCcIe003';
import { PROJETO_DA_CC_SI003 } from '../labs/projetoDaCcSi003';
import { LICOES_DA_CC_BE004 } from '../labs/metasDaCcBe004';
import { LICOES_DA_CC_BE005 } from '../labs/metasDaCcBe005';
import { passosDoProjetoDeSistema, VEREDAS_DA_LINGUAGEM_DO_SISTEMA } from '../labs/metasDaCcSi005';
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VEREDAS, veredasAbertas, veredasComConteudo, licoesDaVereda, topicosDaVereda,
  textoDaOrigem, preRequisitoDaVeredaCumprido, veredasQueFaltamAntes, alternativasQueFaltam,
  codigoDaInsigniaDoLaboratorioDeVereda, type LicaoDeVereda, type Vereda } from '../curriculum/veredas';
import { getAllSpecialties } from '../curriculum';
import {
  EVENTO_TOPICO, EVENTO_TEORIA, EVENTO_LABORATORIO,
  percursoDosEventos, veredasConcluidas, licaoVencida, licoesVencidas,
  conquistasNasVeredas,
} from './veredas';
import type { EventoDeAtividade } from './atividade';
import { validateHtml, CHECKS, TABLE_CHALLENGE_CHECKS, SITE_CHECKS } from './htmlValidator';
import { validateCss, IDS_DE_CSS } from './cssValidator';
import { validarBlocos, IDS_DE_BLOCOS } from './blocosValidator';
import { validarScratch, IDS_DE_SCRATCH, type ProjetoSb3 } from './scratchValidator';
import { validarAmbiente, IDS_DO_AMBIENTE, estadoInicial } from '../labs/ambientePython';
import { PASSOS_DO_AMBIENTE } from '../labs/passosDoAmbiente';
import { PASSOS_DO_TERMINAL } from '../labs/passosDeTerminal';
import { validarTerminal, IDS_DO_TERMINAL } from './terminalValidator';
import { computadorDaLicao } from '../labs/computadores';
import { validarExplorador, IDS_DO_EXPLORADOR, gestosVazios } from './exploradorValidator';
import { discoDoClube } from '../labs/discoDoClube';
import { dispositivoInicial } from '../labs/dispositivoExterno';
import { PASSOS_DO_EXPLORADOR } from '../labs/passosDeExplorador';
import { validarPython, IDS_DE_PYTHON } from './pythonValidator';
import { validarJavascript, IDS_DE_JAVASCRIPT } from './javascriptValidator';
import { PASSOS_DE_JAVASCRIPT } from '../labs/passosDeJavascript';
import { validarDart, IDS_DE_DART } from './dartValidator';
import { PASSOS_DE_DART } from '../labs/passosDeDart';
import { classificacaoInicial } from '../labs/falhasDePython';
import { PASSOS } from '../labs/desafioDeHtml';
import { PASSOS_DE_CSS } from '../labs/passosDeCss';
import { PASSOS_DE_BLOCOS } from '../labs/passosDeBlocos';
import { PASSOS_DE_SCRATCH } from '../labs/passosDeScratch';
import { PASSOS_DE_PYTHON } from '../labs/passosDePython';
import { ROTEIROS } from '../labs/redacaoGuiada';
import { OFICIO_INICIAL, METAS_DO_OFICIO } from '../labs/oficioDoClube';
import { CIRCULAR_INICIAL, METAS_DA_CIRCULAR, gestosVazios as gestosDaCircular } from '../labs/circularDoClube';
import { RELATORIO_INICIAL, METAS_DO_RELATORIO } from '../labs/relatorioDoAcampamento';
import { RELATORIO_ANUAL_INICIAL, METAS_DO_RELATORIO_ANUAL } from '../labs/relatorioAnual';
import { DIA_DO_DESBRAVADOR_INICIAL, METAS_DA_REVISAO } from '../labs/diaDoDesbravador';
import { RELATORIO_DA_ENTREGA_INICIAL, ENTREGA_INICIAL, METAS_DA_ENTREGA } from '../labs/entregaDoRelatorio';
import { CADERNOS_DA_CC_ES003 } from '../labs/cadernosDaCcEs003';
import { PASTAS_DA_CC_ES004 } from '../labs/metasDaCcEs004';
import { LICOES_DA_CC_ES005 } from '../labs/metasDaCcEs005';
import { LICOES_DA_CC_ES006 } from '../labs/metasDaCcEs006';
import { LICOES_DA_CC_ES007 } from '../labs/metasDaCcEs007';
import { LICOES_DA_CC_ES008 } from '../labs/metasDaCcEs008';
import { LICOES_DA_CC_ES009 } from '../labs/metasDaCcEs009';
import { LICOES_DA_CC_ES010 } from '../labs/metasDaCcEs010';
import { METAS_DA_LICAO } from '../labs/metasDaCcEs011';
import { metasDa } from '../labs/metasDaCcEs012';
import { metasDa as metasDaCcEs013 } from '../labs/metasDaCcEs013';
import { metasDa as metasDaCcDg001 } from '../labs/metasDaCcDg001';
import { metasDa as metasDaCcDg002 } from '../labs/metasDaCcDg002';
import { metasDa as metasDaCcDg003 } from '../labs/metasDaCcDg003';
import { metasDa as metasDaCcDg004 } from '../labs/metasDaCcDg004';
import { metasDa as metasDaCcDg005 } from '../labs/metasDaCcDg005';
import { metasDa as metasDaCcDg006 } from '../labs/metasDaCcDg006';
import { metasDa as metasDaCc005 } from '../labs/metasDaCc005';
import { metasDaCc006 } from '../labs/metasDaCc006';
import { metasDoCadernoDaCcFe007 } from '../labs/projetoDeInterface';
import { metasDaCcFe004 } from '../labs/metasDaCcFe004';
import { metasDaCcFe005 } from '../labs/metasDaCcFe005';
import { LICOES_DE_REACT } from '../labs/licoesDeReact';
import { METAS_DA_HOSPEDAGEM } from '../labs/hospedagem';

/*
  Os laboratórios de Word partem de documentos diferentes, e a trava precisa
  saber de qual. Sem esta escolha ela conferiria sempre o mesmo par, e a lição
  nova passaria sem ser olhada — o defeito que o `switch` exaustivo logo abaixo
  acabou de consertar do outro lado.

  As metas da circular recebem contexto, e as do ofício recebem o documento
  direto: uma delas depende de gesto que não deixa marca (ligar as marcas de
  parágrafo), e a outra não tem nenhum desses.
*/
const DOCUMENTOS_DE_WORD = {
  oficio: {
    metas: METAS_DO_OFICIO.map(m => ({ id: m.id, passos: m.passos, feita: () => m.feita(OFICIO_INICIAL) })),
  },
  circular: {
    metas: METAS_DA_CIRCULAR.map(m => ({
      id: m.id,
      passos: m.passos,
      feita: () => m.feita({ doc: CIRCULAR_INICIAL, gestos: gestosDaCircular() }),
    })),
  },
  relatorio: {
    metas: METAS_DO_RELATORIO.map(m => ({
      id: m.id, passos: m.passos, feita: () => m.feita(RELATORIO_INICIAL),
    })),
  },
  anual: {
    metas: METAS_DO_RELATORIO_ANUAL.map(m => ({
      id: m.id, passos: m.passos, feita: () => m.feita(RELATORIO_ANUAL_INICIAL),
    })),
  },
  revisao: {
    metas: METAS_DA_REVISAO.map(m => ({
      id: m.id, passos: m.passos, feita: () => m.feita(DIA_DO_DESBRAVADOR_INICIAL),
    })),
  },
  entrega: {
    metas: METAS_DA_ENTREGA.map(m => ({
      id: m.id,
      passos: m.passos,
      feita: () => m.feita({ doc: RELATORIO_DA_ENTREGA_INICIAL, entrega: ENTREGA_INICIAL }),
    })),
  },
} as const;

/* O validador de HTML lança em id desconhecido, então a lista dele se monta
   dos três registros que `validateHtml` consulta. */
const IDS_DE_HTML = Object.keys({ ...CHECKS, ...TABLE_CHALLENGE_CHECKS, ...SITE_CHECKS });

const vereda = veredasAbertas()[0];
const licoes = licoesDaVereda(vereda);
const topicos = topicosDaVereda(vereda).map(t => t.id);
const teorias = licoes.filter(l => l.tipo === 'teoria').map(l => l.id);
/*
  Tudo o que não é teoria: laboratório e redação.

  Estava escrito `tipo === 'laboratorio'`, e por isso a redação da CC001 ficou
  de fora de `tudo` — o conjunto que representa "a vereda inteira vencida"
  cobria treze das quatorze lições, e o teste da conclusão reprovou. A trava
  fez o trabalho dela; o defeito era do próprio conjunto.

  Escrito pela negativa de propósito: um quarto tipo de lição entra aqui
  sozinho, em vez de sumir em silêncio como este sumiu.
*/
const deFazer = licoes.filter(l => l.tipo !== 'teoria').map(l => l.id);

const lido = (topico: string, qual = vereda.id): EventoDeAtividade =>
  ({ event_type: EVENTO_TOPICO, metadata: { vereda: qual, topico } });
const vencido = (licao: string, evento = EVENTO_LABORATORIO, qual = vereda.id): EventoDeAtividade =>
  ({ event_type: evento, metadata: { vereda: qual, licao } });

const tudo = [
  ...teorias.map(l => vencido(l, EVENTO_TEORIA)),
  ...deFazer.map(l => vencido(l)),
];

/* `tudo` precisa ser mesmo tudo: é ele que representa a vereda inteira
   vencida, e um conjunto incompleto faria a trava da conclusão medir outra
   coisa. */
if (tudo.length !== licoes.length) {
  throw new Error(`o conjunto do teste cobre ${tudo.length} de ${licoes.length} lições`);
}

describe('o percurso de uma vereda', () => {
  it('junta as lições vencidas, de qualquer tipo', () => {
    const p = percursoDosEventos([
      vencido(teorias[0], EVENTO_TEORIA), vencido(deFazer[0]),
    ])[vereda.id];
    expect(p.licoes).toEqual(new Set([teorias[0], deFazer[0]]));
  });

  it('não conta a mesma lição duas vezes', () => {
    const p = percursoDosEventos([vencido(deFazer[0]), vencido(deFazer[0])])[vereda.id];
    expect(p.licoes.size).toBe(1);
  });

  /* A vereda se chamou mini-trilha por uma hora, e nessa hora houve quem
     lesse. Apagar o que essa pessoa fez para arrumar um nome nosso seria
     cobrar dela o preço da nossa decisão. */
  it('ainda lê os eventos gravados com o nome antigo', () => {
    const antigo: EventoDeAtividade = {
      event_type: 'mini_trilha_topico',
      metadata: { trilha: vereda.id, topico: topicos[0] },
    };
    expect(percursoDosEventos([antigo])[vereda.id].topicos).toEqual(new Set([topicos[0]]));
  });
});

describe('o que conta como lição vencida', () => {
  it('a teoria pede o evento dela: abrir os tópicos não vence mais', () => {
    const teoria = licoes.find(l => l.tipo === 'teoria')!;
    expect(licaoVencida(teoria, percursoDosEventos([vencido(teoria.id, EVENTO_TEORIA)])[vereda.id]))
      .toBe(true);
  });

  /*
    A regra mudou depois que a vereda ganhou questões, e quem percorreu a
    teoria pelo caminho antigo — todos os tópicos abertos — continua com ela
    vencida. Nada novo entra por aí: o evento de tópico deixou de ser escrito.
  */
  it('aceita a teoria vencida pela regra antiga, com todos os tópicos abertos', () => {
    const teoria = licoes.find(l => l.tipo === 'teoria')!;
    const seus = teoria.tipo === 'teoria' ? teoria.topicos.map(t => t.id) : [];
    expect(licaoVencida(teoria, percursoDosEventos(seus.slice(0, -1).map(t => lido(t)))[vereda.id]))
      .toBe(false);
    expect(licaoVencida(teoria, percursoDosEventos(seus.map(t => lido(t)))[vereda.id]))
      .toBe(true);
  });

  it('o laboratório pede o evento dele, e ler a teoria não o vence', () => {
    const lab = licoes.find(l => l.tipo === 'laboratorio')!;
    expect(licaoVencida(lab, percursoDosEventos(topicos.map(t => lido(t)))[vereda.id])).toBe(false);
    expect(licaoVencida(lab, percursoDosEventos([vencido(lab.id)])[vereda.id])).toBe(true);
  });
});

describe('quando a vereda acaba', () => {
  it('não acaba com a teoria toda vencida e os laboratórios por fazer', () => {
    expect(veredasConcluidas(teorias.map(l => vencido(l, EVENTO_TEORIA)))).toEqual([]);
  });

  it('não acaba com os laboratórios feitos e a teoria por vencer', () => {
    expect(veredasConcluidas(deFazer.map(l => vencido(l)))).toEqual([]);
  });

  it('acaba quando as duas metades estão vencidas', () => {
    expect(licoesVencidas(vereda, percursoDosEventos(tudo)[vereda.id])).toBe(licoes.length);
    expect(veredasConcluidas(tudo)).toEqual([vereda.id]);
  });

  /*
    A coluna é jsonb, e jsonb aceita lista e escalar. Um evento de outra
    versão do aplicativo não pode derrubar o percurso de quem já andou.
  */
  it('ignora evento com metadata que não é do formato esperado', () => {
    const torto: EventoDeAtividade[] = [
      { event_type: EVENTO_TOPICO, metadata: null },
      { event_type: EVENTO_TOPICO, metadata: [1, 2] },
      { event_type: EVENTO_TOPICO, metadata: { vereda: vereda.id } },
      { event_type: EVENTO_LABORATORIO, metadata: { vereda: vereda.id } },
      { event_type: 'outra_coisa', metadata: { vereda: vereda.id, licao: deFazer[0] } },
    ];
    expect(percursoDosEventos(torto)).toEqual({});
    expect(veredasConcluidas(torto)).toEqual([]);
  });
});

/*
  Nenhum laboratório de vereda abre resolvido.

  É a mesma trava dos desafios da trilha, e pela mesma razão: o erro é
  invisível de dentro, porque o painel mostra tarefas concluídas — que é
  exatamente o que se espera de quem já trabalhou. Sete laboratórios são sete
  chances de repetir o erro sem ninguém ver.
*/
describe('os modelos dos laboratórios da vereda', () => {
  for (const vereda of veredasComConteudo()) {
    for (const licao of licoesDaVereda(vereda)) {
      if (licao.tipo !== 'laboratorio') continue;
      it(`${vereda.code} · ${licao.id} abre sem nenhuma verificação verde`, () => {
        /*
          Cada linguagem tem o seu validador, e o modelo é conferido pelo mesmo
          que o laboratório usa — conferir CSS com o validador de HTML não
          mediria nada.

          E blocos precisou entrar aqui explicitamente. Caindo no `else`, o
          modelo vazio de um laboratório de blocos era conferido pelo validador
          de HTML, que não conhece nenhum daqueles ids: nada passava, a lista
          saía vazia e o teste ficava verde sem ter conferido coisa alguma. É a
          armadilha do "zero link não é zero link quebrado", agora na trava que
          existe justamente para pegá-la. Toda linguagem nova entra aqui — foi
          por isso que `scratch` entrou junto com o editor de verdade.
        */
        const verdes = (licao.linguagem === 'dart'
          /* O mesmo do JavaScript: sem execução nada rodou. A trava que roda o
             modelo de verdade mora em `laboratoriosDeDart.test.ts`. */
          ? validarDart({ achados: null, execucao: null, saidaEsperada: licao.saidaEsperada,
            saidaContem: licao.saidaContem }, licao.verificacoes)
          : licao.linguagem === 'javascript'
          /* Sem execução nada roda, e é o estado em que o laboratório abre. A
             trava que executa o modelo de verdade mora em
             `laboratoriosDeJavascript.test.ts`. */
          ? validarJavascript({ achados: {}, ilegiveis: [], execucao: null,
            saidaEsperada: licao.saidaEsperada, saidaContem: licao.saidaContem,
            jsonEsperado: licao.jsonEsperado }, licao.verificacoes)
          : licao.linguagem === 'python'
          /* Sem execução não há resultado, e é justamente esse o estado em que
             o laboratório abre: nada rodou ainda, então nada pode estar verde. */
          ? validarPython({
            codigo: licao.modelo, achados: {}, erroDeAnalise: null,
            execucao: null, saidaEsperada: licao.saidaEsperada,
            /* As falhas da própria lição, e o painel como ele abre: sem isto a
               trava conferiria uma lição sem falha nenhuma, que é o contrário
               do que ela existe para conferir. */
            falhas: licao.falhas,
            classificacao: classificacaoInicial(licao.falhas ?? []),
          }, licao.verificacoes)
          : licao.linguagem === 'scratch'
            ? validarScratch(
              JSON.parse(licao.projetoDeScratch ?? '{"targets":[]}') as ProjetoSb3,
              licao.verificacoes)
            : licao.linguagem === 'blocos'
              ? validarBlocos(licao.projetoDeBlocos ?? { atores: [], variaveis: [] }, licao.verificacoes)
              : licao.linguagem === 'css'
                ? validateCss(licao.modelo, licao.marcacao ?? '', licao.verificacoes)
                : validateHtml(licao.modelo, licao.verificacoes))
          .filter(r => r.passed).map(r => r.id);
        expect(verdes).toEqual([]);
      });

      it(`${vereda.code} · ${licao.id} cobra verificação que o validador conhece`, () => {
        /*
          Id desconhecido vira uma verificação que nunca passa — os validadores
          fazem isso de propósito, para o laboratório não encolher em silêncio.
          O efeito colateral é que a trava acima aprova qualquer lista de ids
          inventados. Aqui se confere que cada um existe de verdade.
        */
        const conhecidos = licao.linguagem === 'python' ? IDS_DE_PYTHON
          : licao.linguagem === 'javascript' ? IDS_DE_JAVASCRIPT
          : licao.linguagem === 'dart' ? IDS_DE_DART
          : licao.linguagem === 'scratch' ? IDS_DE_SCRATCH
            : licao.linguagem === 'blocos' ? IDS_DE_BLOCOS
              : licao.linguagem === 'css' ? IDS_DE_CSS : IDS_DE_HTML;
        expect(licao.verificacoes.filter(id => !conhecidos.includes(id))).toEqual([]);
      });
    }
  }

  /*
    O computador simulado passa pelas mesmas travas, e por um caminho próprio:
    o ponto de partida dele não vem da lição, vem de `estadoInicial()`. Não há
    `modelo` a conferir — há um computador, e o que se cobra é que ele comece
    sem nada baixado e sem nada instalado.
  */
  for (const vereda of veredasComConteudo()) {
    for (const licao of licoesDaVereda(vereda)) {
      if (licao.tipo !== 'ambiente') continue;

      it(`${vereda.code} · ${licao.id} abre num computador sem nada feito`, () => {
        const verdes = validarAmbiente(estadoInicial(), licao.verificacoes)
          .filter(r => r.passed).map(r => r.id);
        expect(verdes).toEqual([]);
      });

      it(`${vereda.code} · ${licao.id} cobra verificação que o validador conhece`, () => {
        expect(licao.verificacoes.filter(id => !IDS_DO_AMBIENTE.includes(id))).toEqual([]);
      });
    }
  }

  /*
    O terminal, pela mesma razão do ambiente.

    Ele também não tem `modelo`: o ponto de partida é um computador, e ele mora
    em `computadorDaLicao()`. O que se cobra é que ele comece sem repositório, sem
    a pasta que a tarefa manda criar, e sem nenhum comando executado — porque a
    forma que o defeito toma aqui é o disco de partida já ter o que a lição pede.
  */
  for (const vereda of veredasComConteudo()) {
    for (const licao of licoesDaVereda(vereda)) {
      if (licao.tipo !== 'terminal') continue;

      it(`${vereda.code} · ${licao.id} abre num computador sem nada feito`, () => {
        const verdes = validarTerminal({ maquina: computadorDaLicao(licao), executados: [] }, licao.verificacoes)
          .filter(r => r.passed).map(r => r.id);
        expect(verdes).toEqual([]);
      });

      it(`${vereda.code} · ${licao.id} cobra verificação que o validador conhece`, () => {
        expect(licao.verificacoes.filter(id => !IDS_DO_TERMINAL.includes(id))).toEqual([]);
      });
    }
  }

  /*
    O Explorador, pela mesma razão do ambiente e do terminal.

    Ele também não tem `modelo`: o ponto de partida é um computador, e ele mora
    em `discoDoClube()`. São sete lições sobre o **mesmo** disco, e é isso que
    torna a trava aqui mais necessária do que nas outras: uma sobra no disco de
    partida não abriria uma lição resolvida, abriria qualquer uma das sete.
  */
  for (const vereda of veredasComConteudo()) {
    for (const licao of licoesDaVereda(vereda)) {
      if (licao.tipo !== 'explorador') continue;

      it(`${vereda.code} · ${licao.id} abre num computador sem nada feito`, () => {
        const agora = Date.UTC(2026, 8, 14, 12);
        const verdes = validarExplorador({
          arvore: discoDoClube(agora),
          inicial: discoDoClube(agora),
          dispositivo: dispositivoInicial(),
          gestos: gestosVazios(),
        }, licao.verificacoes).filter(r => r.passed).map(r => r.id);
        expect(verdes).toEqual([]);
      });

      it(`${vereda.code} · ${licao.id} cobra verificação que o validador conhece`, () => {
        expect(licao.verificacoes.filter(id => !IDS_DO_EXPLORADOR.includes(id))).toEqual([]);
      });
    }
  }

  /*
    O editor de texto, pela mesma razão do ambiente, do terminal e do Explorador.

    Ele também não tem `modelo`: o ponto de partida é um documento, e ele mora
    em `OFICIO_INICIAL`. E aqui a trava tem um trabalho a mais do que nas
    outras — o documento **parece pronto**, então uma meta que abrisse verde
    passaria por documento bem formatado, que é exatamente a impressão que a
    lição existe para desfazer.
  */
  for (const vereda of veredasComConteudo()) {
    for (const licao of licoesDaVereda(vereda)) {
      if (licao.tipo !== 'word') continue;

      const { metas } = DOCUMENTOS_DE_WORD[licao.documento];

      it(`${vereda.code} · ${licao.id} abre num documento sem nada consertado`, () => {
        const verdes = metas
          .filter(m => licao.verificacoes.includes(m.id) && m.feita())
          .map(m => m.id);
        expect(verdes).toEqual([]);
      });

      it(`${vereda.code} · ${licao.id} cobra meta que existe`, () => {
        const conhecidas = metas.map(m => m.id);
        expect(licao.verificacoes.filter(id => !conhecidas.includes(id))).toEqual([]);
      });
    }
  }

  /*
    A planilha, pela mesma razão do editor de texto.

    E aqui a trava tem o mesmo trabalho a mais: a planilha **parece certa** —
    a de conferência mostra doze valores plausíveis e um total que fecha —,
    então uma meta que abrisse verde passaria por planilha conferida, que é
    exatamente a impressão que a lição existe para desfazer.
  */
  for (const vereda of veredasComConteudo()) {
    for (const licao of licoesDaVereda(vereda)) {
      if (licao.tipo !== 'planilha') continue;

      const { inicial, metas } = CADERNOS_DA_CC_ES003[licao.caderno];

      it(`${vereda.code} · ${licao.id} abre numa planilha sem nada resolvido`, () => {
        const cad = inicial();
        const verdes = metas
          .filter(m => licao.verificacoes.includes(m.id) && m.feita(cad))
          .map(m => m.id);
        expect(verdes).toEqual([]);
      });

      it(`${vereda.code} · ${licao.id} cobra meta que existe`, () => {
        const conhecidas = metas.map(m => m.id);
        expect(licao.verificacoes.filter(id => !conhecidas.includes(id))).toEqual([]);
      });
    }
  }

  /*
    Falha plantada e verificação são as duas metades da mesma coisa.

    Uma lição que cobra `classificouAsFalhas` e não escreve falha nenhuma dá uma
    tarefa que ninguém pode cumprir; uma que escreve as falhas e não cobra a
    verificação põe um painel na tela que não conta para nada. Nos dois casos
    nada estoura — a lista simplesmente diz uma coisa e a lição faz outra.
  */
  describe('as falhas plantadas e a verificação que as cobra', () => {
    /* Um `it` que varre tudo, e não um por lição: enquanto nenhuma lição
       plantar falha, um laço por lição não geraria teste nenhum — e suíte
       vazia é o próprio "zero de zero" que estas travas existem para pegar. */
    const laboratorios = veredasComConteudo().flatMap(v => licoesDaVereda(v)
      .filter(l => l.tipo === 'laboratorio')
      .map(l => [`${v.code}/${l.id}`, l] as const));

    it('nenhuma cobra a classificação sem escrever falha nenhuma', () => {
      const vazias = laboratorios
        .filter(([, l]) => l.verificacoes.includes('classificouAsFalhas') && !(l.falhas ?? []).length)
        .map(([nome]) => nome);
      expect(vazias).toEqual([]);
    });

    it('nenhuma escreve falha que a lista de tarefas não cobra', () => {
      const soltas = laboratorios
        .filter(([, l]) => (l.falhas ?? []).length > 0 && !l.verificacoes.includes('classificouAsFalhas'))
        .map(([nome]) => nome);
      expect(soltas).toEqual([]);
    });

    it('nenhuma repete o id de uma falha', () => {
      const repetidas = laboratorios
        .filter(([, l]) => {
          const ids = (l.falhas ?? []).map(f => f.id);
          return new Set(ids).size !== ids.length;
        })
        .map(([nome]) => nome);
      expect(repetidas).toEqual([]);
    });
  });

  it('toda verificação cobrada tem passo a passo para quem travar', () => {
    const passosDe = (linguagem: string | undefined) =>
      (linguagem === 'python' ? PASSOS_DE_PYTHON
        : linguagem === 'javascript' ? PASSOS_DE_JAVASCRIPT
        : linguagem === 'dart' ? PASSOS_DE_DART
        /* Scratch e blocos cobram os mesmos dez ids e mesmo assim têm passo a
           passo separado: um é de arrastar e o outro era de tocar, e a
           instrução errada chega justamente para quem já travou. */
        : linguagem === 'scratch' ? PASSOS_DE_SCRATCH
          : linguagem === 'blocos' ? PASSOS_DE_BLOCOS
            : linguagem === 'css' ? PASSOS_DE_CSS : PASSOS);
    /*
      O `switch` é exaustivo de propósito, e o `never` é o que o torna uma
      trava de verdade.

      A escolha era uma escada de `if`, e uma escada de `if` **ignora em
      silêncio** o tipo que ninguém acrescentou nela: foi o que aconteceu com
      o editor de texto, que entrou como sexto tipo e passou três travas sem
      ser olhado — a mesma família do `describe.each` com quatro trilhas
      escritas à mão. Agora o sétimo tipo não compila até alguém dizer de onde
      sai o passo a passo dele.
    */
    const mapaDosPassos = (l: LicaoDeVereda): Record<string, string[] | undefined> | null => {
      switch (l.tipo) {
        case 'ambiente': return PASSOS_DO_AMBIENTE;
        case 'terminal': return PASSOS_DO_TERMINAL;
        case 'explorador': return PASSOS_DO_EXPLORADOR;
        /* O do editor de texto não é um mapa à parte: cada meta carrega os
           próprios passos, porque quem os escreve é quem escreve o enunciado
           dela — separá-los daria duas listas para a mesma tarefa. */
        case 'word': return Object.fromEntries(
          DOCUMENTOS_DE_WORD[l.documento].metas.map(m => [m.id, m.passos]));
        /* Pela mesma razão do de Word: cada meta da planilha carrega os
           próprios passos, porque quem os escreve é quem escreve o enunciado
           dela. O mapa dos cadernos mora fora do teste — a tela também o lê. */
        case 'planilha': return Object.fromEntries(
          CADERNOS_DA_CC_ES003[l.caderno].metas.map(m => [m.id, m.passos]));
        /* E pela mesma razão do de Word e do de planilha: cada meta do PDF
           carrega os próprios passos. O mapa das pastas mora fora do teste —
           a tela também o lê. */
        case 'pdf': return Object.fromEntries(
          PASTAS_DA_CC_ES004[l.pasta].metas.map(m => [m.id, m.passos]));
        /* E a CC-ES005 pelo mesmo motivo dos três acima. O registro dela mora
           fora do teste — a tela também o lê — e ele cobre os três programas
           da vereda de uma vez, porque quem responde pelos passos é a meta, e
           não a janela em que ela acontece. */
        case 'contas': return Object.fromEntries(
          LICOES_DA_CC_ES005[l.licao].metas.map(m => [m.id, m.passos]));
        /* E a CC-ES006 pelo mesmo motivo. O registro dela também mora fora do
           teste, e vale para as duas telas do serviço — a lista de arquivos e
           o editor —, porque quem responde pelos passos é a meta. */
        case 'nuvem': return Object.fromEntries(
          LICOES_DA_CC_ES006[l.licao].metas.map(m => [m.id, m.passos]));
        /* E a CC-ES007 pelo mesmo motivo, agora com três programas: o correio,
           o calendário e a sala de reunião. Quem responde pelos passos é a
           meta, e não a janela em que ela acontece. */
        case 'comunicacao': return Object.fromEntries(
          LICOES_DA_CC_ES007[l.licao].metas.map(m => [m.id, m.passos]));
        /* E a CC-ES008 pelo mesmo motivo, agora com quatro telas: o construtor
           de formulários, a planilha, o editor de texto e a da plataforma.
           Quem responde pelos passos continua sendo a meta. */
        case 'dados': return Object.fromEntries(
          LICOES_DA_CC_ES008[l.licao].metas.map(m => [m.id, m.passos]));
        /* E a CC-ES009 pelo mesmo motivo, com a planilha e a tela da
           plataforma. Quem responde pelos passos continua sendo a meta, e não
           a tela em que ela acontece. */
        case 'analise': return Object.fromEntries(
          LICOES_DA_CC_ES009[l.licao].metas.map(m => [m.id, m.passos]));
        case 'estatistica': return Object.fromEntries(
          LICOES_DA_CC_ES010[l.licao].metas.map(m => [m.id, m.passos]));
        /* E a CC-ES011 pelo mesmo motivo, com o PowerPoint e o caderno. Quem
           responde pelos passos continua sendo a meta. */
        case 'apresentacao': return Object.fromEntries(
          METAS_DA_LICAO[l.licao].map(m => [m.id, m.passos]));
        /* E a CC-ES012 pelo mesmo motivo, agora com seis programas: o Word, o
           Excel, o construtor de formulários, o PowerPoint, o leitor de PDF e
           a nuvem, mais duas telas da plataforma. Quem responde pelos passos
           continua sendo a meta, e não a superfície em que ela acontece. */
        case 'projeto': return Object.fromEntries(
          metasDa(l.licao).map(m => [m.id, m.passos]));
        /* E a CC-ES013 pelo mesmo motivo, com a planilha, a nuvem e a tela da
           plataforma. */
        case 'projeto-de-dados': return Object.fromEntries(
          metasDaCcEs013(l.licao).map(m => [m.id, m.passos]));
        /* E a CC-DG001 pelo mesmo motivo, com o editor de design e a tela da
           plataforma. */
        case 'design': return Object.fromEntries(
          metasDaCcDg001(l.licao).map(m => [m.id, m.passos]));
        case 'vetorial': return Object.fromEntries(
          metasDaCcDg002(l.licao).map(m => [m.id, m.passos]));
        case 'foto': return Object.fromEntries(
          metasDaCcDg003(l.licao).map(m => [m.id, m.passos]));
        case 'identidade': return Object.fromEntries(
          metasDaCcDg004(l.licao).map(m => [m.id, m.passos]));
        case 'diagramacao': return Object.fromEntries(
          metasDaCcDg005(l.licao).map(m => [m.id, m.passos]));
        case 'projeto-de-design': return Object.fromEntries(
          metasDaCcDg006(l.licao).map(m => [m.id, m.passos]));
        case 'banco': return Object.fromEntries(
          metasDaCc005(l.licao).map(m => [m.id, m.passos]));
        case 'projeto-de-programa': return Object.fromEntries(
          metasDaCc006(l.licao).map(m => [m.id, m.passos]));
        case 'projeto-de-interface': return Object.fromEntries(
          metasDoCadernoDaCcFe007(l.licao).map(m => [m.id, m.passos]));
        /* E a CC-FE004 pelo mesmo motivo, com a página viva e as ferramentas
           do navegador. */
        case 'dom': return Object.fromEntries(
          metasDaCcFe004(l.licao).map(m => [m.id, m.passos]));
        case 'typescript': return Object.fromEntries(
          metasDaCcFe005(l.licao).map(m => [m.id, m.passos]));
        case 'hospedagem': return Object.fromEntries(
          METAS_DA_HOSPEDAGEM.map(m => [m.id, m.passos]));
        case 'react': return Object.fromEntries(
          LICOES_DE_REACT[l.licao].metas.map(m => [m.id, m.passos]));
        case 'flutter': return Object.fromEntries(
          LICOES_DA_CC_MB002[l.licao].metas.map(m => [m.id, m.passos]));
        case 'android': return Object.fromEntries(
          LICOES_DA_CC_MB003[l.licao].metas.map(m => [m.id, m.passos]));
        case 'swift': return Object.fromEntries(
          LICOES_DA_CC_MB004[l.licao].metas.map(m => [m.id, m.passos]));
        /* A CC-MB005 escreve cada passo três vezes, uma por plataforma: os três precisam existir. */
        case 'mobile': return ehLicaoDeApp(l.licao)
          ? Object.fromEntries(METAS_DA_CC_MB005[l.licao].map(m => [m.id, [...m.passos.flutter, ...m.passos.android, ...m.passos.ios]]))
          : l.licao === 'versoes' ? PASSOS_DO_TERMINAL
            : l.licao === 'instalavel' ? Object.fromEntries(METAS_DO_INSTALAVEL.map(m => [m.id, [...m.passos.flutter, ...m.passos.android, ...m.passos.ios]]))
            : Object.fromEntries(metasDoCadernoDaCcMb005(l.licao).map(m => [m.id, m.passos]));
        case 'servidor': return Object.fromEntries(
          LICOES_DA_CC_BE001[l.licao].metas.map(m => [m.id, m.passos]));
        case 'dotnet': return Object.fromEntries(
          LICOES_DA_CC_BE002[l.licao].metas.map(m => [m.id, m.passos]));
        case 'java': return Object.fromEntries(
          LICOES_DA_CC_BE003[l.licao].metas.map(m => [m.id, m.passos]));
        case 'caderno': return Object.fromEntries(
          LICOES_DA_CC_BE004[l.licao].metas.map(m => [m.id, m.passos]));
        case 'c': return Object.fromEntries(
          LICOES_DA_CC_SI001[l.licao].metas.map(m => [m.id, m.passos]));
        case 'cpp': return Object.fromEntries(
          LICOES_DA_CC_SI002[l.licao].metas.map(m => [m.id, m.passos]));
        /* O projeto tem duas modalidades, e as duas listas valem para a mesma lição. */
        case 'go': return Object.fromEntries(
          (l.licao === 'projeto' ? [...PROJETO_DA_CC_SI003.cli.metas, ...PROJETO_DA_CC_SI003.http.metas] : LICOES_DA_CC_SI003[l.licao].metas)
            .map(m => [m.id, m.passos]));
        case 'rust': return Object.fromEntries(
          LICOES_DA_CC_SI004[l.licao].metas.map(m => [m.id, m.passos]));
        case 'bash': return Object.fromEntries(
          LICOES_DA_CC_IE001[l.licao].metas.map(m => [m.id, m.passos]));
        case 'docker': return Object.fromEntries(
          LICOES_DA_CC_IE002[l.licao].metas.map(m => [m.id, m.passos]));
        case 'implantacao': return passosDaImplantacao(l.licao);
        case 'rstudio': return Object.fromEntries(
          LICOES_DA_CC_BE005[l.licao].metas.map(m => [m.id, m.passos]));
        /* A CC-BE006 escreve cada passo uma vez por linguagem: as cinco precisam existir. */
        case 'servidor-projeto': return passosDaLicao(l.licao)
          ?? (l.licao === 'versoes' ? PASSOS_DO_TERMINAL : Object.fromEntries(metasDoCadernoDaCcBe006(l.licao as 'proposta' | 'apresentacao').map(m => [m.id, m.passos])));
        /* A CC-SI005 escreve cada passo uma vez por linguagem: as três precisam existir. */
        case 'sistema-projeto': return passosDoProjetoDeSistema(l.licao);
        case 'laboratorio': return passosDe(l.linguagem);
        /* Teoria e redação não têm verificação com passo a passo. */
        case 'teoria': case 'redacao': return null;
        default: {
          const naoTratado: never = l;
          throw new Error(`tipo de lição sem passo a passo declarado: ${JSON.stringify(naoTratado)}`);
        }
      }
    };

    const sem = veredasComConteudo().flatMap(v => licoesDaVereda(v))
      .flatMap(l => {
        const mapa = mapaDosPassos(l);
        if (!mapa || l.tipo === 'teoria' || l.tipo === 'redacao') return [];
        return l.verificacoes.map(id => [mapa, id] as const);
      })
      .filter(([mapa, id]) => !mapa[id]?.length)
      .map(([, id]) => id);
    expect([...new Set(sem)]).toEqual([]);
  });

  /*
    A redação não tem modelo nem verificação, e por isso escapa das duas travas
    acima. O que ela pode quebrar é o par com o servidor: um roteiro que a tela
    aponta e o servidor não conhece devolve "Etapa desconhecida" depois de a
    pessoa já ter escrito. `redacao.test.ts` confere os ids das etapas; aqui se
    confere que o roteiro citado pela lição existe.
  */
  it('toda lição de redação aponta para um roteiro que existe', () => {
    const sem = veredasComConteudo().flatMap(v => licoesDaVereda(v))
      .filter(l => l.tipo === 'redacao' && !ROTEIROS[l.roteiro])
      .map(l => (l.tipo === 'redacao' ? `${l.id} → ${l.roteiro}` : ''));
    expect(sem).toEqual([]);
  });
});

/*
  Módulo e lição não repetem a mesma frase.

  A primeira montagem herdava o título e o resumo do capítulo para a lição de
  teoria, e o cartão do módulo saía dizendo duas vezes a mesma coisa, uma
  embaixo da outra — que lido de cima parece erro de montagem, e não hierarquia.
*/
describe('os nomes dentro de um módulo', () => {
  for (const vereda of veredasComConteudo()) {
    for (const modulo of vereda.modulos) {
      it(`${modulo.id} não repete o próprio nome numa lição`, () => {
        for (const licao of modulo.licoes) {
          expect(licao.titulo).not.toBe(modulo.titulo);
          expect(licao.resumo).not.toBe(modulo.resumo);
        }
      });
    }
  }
});

/*
  A vereda anunciada não se conclui sozinha.

  Ela tem zero lições, e "zero vencidas de zero" satisfazia a comparação: as
  trinta e uma que ainda não existem apareciam concluídas para todo mundo, com
  insígnia. É o mesmo vazio que já enganou a verificação de links quebrados.
*/
describe('as veredas ainda em construção', () => {
  it('não contam como concluídas, nem para quem nunca abriu nada', () => {
    expect(veredasConcluidas([])).toEqual([]);
    expect(veredasConcluidas(tudo)).toEqual([vereda.id]);
  });

  /*
    Não há mais vereda anunciada no registro — a CC-IE003 foi a última —, e a
    trava continua de pé com uma posta à mão: a próxima que se anunciar cai
    na mesma conta.
  */
  it('ficam de fora do que se cobra insígnia', () => {
    const anunciada: Vereda = { id: 'anunciada', code: 'CC-XX999', name: 'Anunciada', familia: 'Base', description: '', emConstrucao: true, mostraResultado: false, modulos: [] };
    const comLicoes: Vereda = { ...vereda, id: 'em-construcao', emConstrucao: true };
    const eventos = [...tudo, ...tudo.map(e => ({ ...e, metadata: { ...(e.metadata as Record<string, unknown>), vereda: comLicoes.id } }))];
    const registro = [...VEREDAS, anunciada, comLicoes];
    expect(veredasConcluidas(eventos, registro)).toContain(vereda.id);
    expect(veredasConcluidas(eventos, registro)).not.toContain(anunciada.id);
    expect(veredasConcluidas(eventos, registro)).not.toContain(comLicoes.id);
  });
});

/*
  Toda vereda anunciada tem emblema e certificado esperando por ela.

  A arte foi enviada antes do conteúdo, de propósito: o cartão em construção
  mostra o emblema, e é ele que faz o clube ver o que vem. Um código sem
  arquivo cai no ícone de reserva e some da lista do que está por vir.
*/
/*
  De onde a vereda saiu tem de existir, e ser chamado pelo nome certo.

  `origem` é um código solto, e a tela o imprime sem conferir nada: um caractere
  trocado vira "saiu da trilha CC0O1", que ninguém percebe relendo o currículo.
  E a palavra importa — a de CSS sai da de HTML, e chamar uma vereda de trilha
  ensina errado justamente sobre a distinção que a plataforma estabeleceu.
*/
describe('a origem de cada vereda', () => {
  const codigos = () => new Set([
    ...VEREDAS.map(v => v.code),
    ...getAllSpecialties().map(e => e.code),
  ]);

  it('toda origem declarada existe', () => {
    const orfas = VEREDAS
      .filter(v => v.origem && !codigos().has(v.origem))
      .map(v => `${v.code} → ${v.origem}`);
    expect(orfas).toEqual([]);
  });

  it('vereda é chamada de vereda, e trilha de trilha', () => {
    expect(textoDaOrigem('CC001')).toBe('da vereda CC001');
    expect(textoDaOrigem('AP035')).toBe('da trilha AP035');
  });
});

/*
  O pré-requisito de uma vereda, e as três formas de escrevê-lo errado.

  Ele é um **id**, e não um código: escrever `preRequisito: 'CC001'` compila,
  passa por toda revisão de currículo, e tranca a vereda seguinte para sempre —
  nenhum percurso é gravado com esse nome, então a resposta é sempre não. Apontar
  para uma vereda em construção tranca do mesmo jeito, porque ela não pode ser
  concluída. E apontar para si mesma tranca de vez.

  Nada disso estoura: a tela mostra o cartão cinza dizendo "conclua", e quem lê
  vai tentar concluir uma coisa que já concluiu.
*/
describe('o pré-requisito de cada vereda', () => {
  /* As de `umaDestas` entram junto: o id errado ali tranca igual, e o ciclo também. */
  const exigencias = () => VEREDAS.flatMap(v => [...(v.preRequisitos ?? []), ...(v.umaDestas ?? [])].map(id => ({ v, id })));

  it('todo pré-requisito é o id de uma vereda que existe', () => {
    const ids = new Set(VEREDAS.map(v => v.id));
    const perdidos = exigencias().filter(e => !ids.has(e.id)).map(e => `${e.v.code} → ${e.id}`);
    expect(perdidos).toEqual([]);
  });

  /*
    A trava mudou de forma quando as veredas de escritório e de design
    chegaram.

    A antiga dizia "nenhum pré-requisito aponta para vereda que ainda não
    abriu", e estava certa enquanto toda vereda anunciada era solta. As de
    escritório vêm em grafo: a de Editor de Texto exige a de Arquivos, e as
    duas estão em construção. Cobrar a regra antiga reprovaria dezenove
    veredas por um bloqueio que não bloqueia ninguém — quem não pode entrar em
    nenhuma das duas não fica preso em nenhuma delas.

    O defeito real é outro, e continua cobrado: vereda **aberta** cuja chave
    está numa que não abriu. Aí sim a pessoa entra no catálogo, encontra o
    cartão cinza dizendo "conclua", e vai tentar concluir uma coisa que não
    existe.
  */
  it('nenhuma vereda aberta exige uma que ainda não abriu', () => {
    const abertas = new Set(veredasAbertas().map(v => v.id));
    const impossiveis = exigencias()
      .filter(e => !e.v.emConstrucao && !abertas.has(e.id))
      .map(e => `${e.v.code} → ${e.id}`);
    expect(impossiveis).toEqual([]);
  });

  it('nenhuma vereda exige a si mesma', () => {
    const circulares = exigencias().filter(e => e.id === e.v.id).map(e => e.v.code);
    expect(circulares).toEqual([]);
  });

  /*
    E nenhum ciclo, nem com três no meio.

    A exigência de si mesma é o ciclo de tamanho um, e era a única cobrada. Com
    dezenove veredas em grafo — cinco delas com duas ou três exigências — um
    ciclo maior passa despercebido em qualquer revisão e tranca todas as
    veredas do laço para sempre, cada uma esperando a seguinte.
  */
  it('o grafo de exigências não tem ciclo', () => {
    const porId = new Map(VEREDAS.map(v => [v.id, v]));
    const estado = new Map<string, 'visitando' | 'pronto'>();
    const ciclos: string[] = [];

    const descer = (id: string, caminho: string[]): void => {
      if (estado.get(id) === 'pronto') return;
      if (estado.get(id) === 'visitando') {
        ciclos.push([...caminho.slice(caminho.indexOf(id)), id].join(' → '));
        return;
      }
      estado.set(id, 'visitando');
      const v = porId.get(id);
      for (const proximo of [...(v?.preRequisitos ?? []), ...(v?.umaDestas ?? [])]) descer(proximo, [...caminho, id]);
      estado.set(id, 'pronto');
    };

    for (const v of VEREDAS) descer(v.id, []);
    expect(ciclos).toEqual([]);
  });

  it('sem pré-requisito, a vereda está sempre liberada', () => {
    const livre = VEREDAS.find(v => !v.preRequisitos?.length)!;
    expect(preRequisitoDaVeredaCumprido(livre, () => false)).toBe(true);
  });

  it('com pré-requisito, ela depende de todas as anteriores', () => {
    /* Uma que exija duas: é aí que "cumpriu a primeira" deixa de bastar, e era
       o que o campo único não sabia representar. */
    const presa = VEREDAS.find(v => (v.preRequisitos ?? []).length > 1);
    expect(presa, 'nenhuma vereda declara duas exigências').toBeDefined();
    const [primeira, ...resto] = presa!.preRequisitos!;
    expect(preRequisitoDaVeredaCumprido(presa!, () => false)).toBe(false);
    expect(preRequisitoDaVeredaCumprido(presa!, id => id === primeira)).toBe(false);
    expect(veredasQueFaltamAntes(presa!, id => id === primeira).map(v => v.id)).toEqual(resto);
    expect(preRequisitoDaVeredaCumprido(presa!, () => true)).toBe(true);
  });

  /*
    A CC-BE006 pede a CC006 e uma de cinco. Com as cinco em `preRequisitos`
    ela exigiria as cinco; com nenhuma, abriria para quem não fez nenhuma.
  */
  it('de "uma destas", basta uma — e a obrigatória continua obrigatória', () => {
    const v = VEREDAS.find(x => x.umaDestas?.length)!;
    expect(v, 'nenhuma vereda declara "uma destas"').toBeDefined();
    const [obrigatoria] = v.preRequisitos!;
    const [, segunda] = v.umaDestas!;
    expect(preRequisitoDaVeredaCumprido(v, id => id === obrigatoria)).toBe(false);
    expect(alternativasQueFaltam(v, id => id === obrigatoria).map(x => x.id)).toEqual(v.umaDestas);
    expect(preRequisitoDaVeredaCumprido(v, id => id === obrigatoria || id === segunda)).toBe(true);
    expect(alternativasQueFaltam(v, id => id === segunda)).toEqual([]);
    expect(preRequisitoDaVeredaCumprido(v, id => id === segunda)).toBe(false);
  });

  it('as cinco da CC-BE006 são as que o laboratório oferece, na mesma ordem', () => {
    expect(VEREDAS.find(x => x.code === 'CC-BE006')!.umaDestas).toEqual(VEREDAS_DE_UMA_DAS_MODALIDADES);
  });

  /* A CC-SI005 não tem obrigatória: só as três, e basta uma. */
  it('a CC-SI005 abre com uma das três, e só com ela', () => {
    const v = VEREDAS.find(x => x.code === 'CC-SI005')!;
    expect(v.umaDestas).toEqual(VEREDAS_DA_LINGUAGEM_DO_SISTEMA);
    expect(preRequisitoDaVeredaCumprido(v, () => false)).toBe(false);
    for (const id of v.umaDestas!) expect(preRequisitoDaVeredaCumprido(v, x => x === id), id).toBe(true);
  });
});

/*
  Toda vereda registrada tem emblema e fundo de certificado.

  A regra foi esta, virou outra, e voltou — e o vaivém é o registro de uma
  circunstância, não de uma indecisão.

  Ela valia para as anunciadas também, "porque a arte chega antes do conteúdo
  para que o cartão anunciado mostre o que vem". As dezenove veredas de
  escritório e de design inverteram a ordem: os requisitos oficiais saíram e a
  arte ainda estava sendo desenhada. Cobrar arte para anunciar deixava duas
  saídas ruins — segurar o registro do percurso até o último desenho ficar
  pronto, ou pôr no repositório dezenove imagens de mentira que alguém teria de
  lembrar de trocar. Então a trava passou a valer só para as abertas, onde o
  que está em jogo é outro: quem percorre até o fim recebe certificado, e
  certificado sem fundo é papel em branco.

  A arte definitiva chegou inteira — as sessenta e quatro, treze trilhas e
  cinquenta e uma veredas. A exceção acabou junto com o motivo dela.

  O que se ganha voltando é o dia em que alguém registrar a próxima vereda: com
  o filtro, ela entraria sem arte e ninguém saberia até o dia de abrir, que é
  quando o desbravador já está dentro. Sem ele, a falta aparece no primeiro
  `ci.yml`.
*/
describe('a arte de cada vereda', () => {
  for (const v of VEREDAS) {
    it(`${v.code} tem emblema e certificado no repositório`, () => {
      expect(existsSync(`public/assets/specialties/${v.code}.png`), 'emblema').toBe(true);
      expect(existsSync(`public/assets/certificates/${v.code}.png`), 'certificado').toBe(true);
    });
  }

  /* Lista vazia não seria trava nenhuma: seria a mesma armadilha do "zero link
     não é zero link quebrado", com a build verde porque não conferiu nada. */
  it('e há vereda para a trava conferir', () => {
    expect(VEREDAS.length).toBeGreaterThan(0);
  });
});

/*
  A mesma conta, feita em dois lugares, divergiu.

  `veredasConcluidas` foi corrigida quando as trinta e uma anunciadas
  apareceram concluídas para todo mundo. O `andamento` do hook é outra cópia da
  mesma comparação e ficou para trás — e é dele que o relatório entregue ao
  clube tirava a lista de veredas cumpridas.
*/
describe('zero de zero não é tudo, em nenhuma das contas', () => {
  /*
    A trava dizia que vereda em construção está vazia, e isso deixou de ser
    verdade: uma vereda leva vários dias para ficar pronta, e a teoria chega
    antes dos laboratórios — foi por isso que `veredasComConteudo()` passou a
    existir. O que continua tendo de valer não é o vazio, são as duas contas
    abaixo.
  */
  it('vereda sem lição nenhuma nunca conta como concluída', () => {
    /* Nenhuma vazia sobrou no registro; a trava confere uma posta à mão. */
    const vazias: Vereda[] = [...VEREDAS.filter(v => licoesDaVereda(v).length === 0),
      { id: 'vazia', code: 'CC-XX999', name: 'Vazia', familia: 'Base', description: '', mostraResultado: false, modulos: [] }];
    expect(veredasConcluidas([], vazias)).toEqual([]);
    for (const v of vazias) {
      /* A conta do hook: `total > 0 && vencidas === total`. Sem o `total > 0`,
         isto seria verdadeiro para todas elas. */
      const total = licoesDaVereda(v).length;
      expect(total > 0 && 0 === total, v.code).toBe(false);
    }
  });

  /*
    E a que ainda não abriu não conta, mesmo com tudo o que ela já tem vencido:
    semear insígnia e certificado por um percurso que ninguém pode percorrer
    inteiro é prometer prêmio por nada.
  */
  /* Todas as veredas abriram, e a lista das anunciadas ficou vazia: o laço
     não conferiria nada. A trava usa o parâmetro de registro, com uma vereda
     de verdade de volta à construção, e confere também que aberta ela conta. */
  it('vereda em construção não conta como concluída nem com tudo feito', () => {
    const v = VEREDAS.find(x => !x.emConstrucao && licoesDaVereda(x).length > 0)!;
    const feito = licoesDaVereda(v).map(l => vencido(l.id, l.tipo === 'teoria' ? EVENTO_TEORIA : EVENTO_LABORATORIO, v.id));
    expect(veredasConcluidas(feito), `${v.code} aberta e com tudo feito`).toContain(v.id);
    const registro = VEREDAS.map(x => (x.id === v.id ? { ...x, emConstrucao: true } : x));
    expect(veredasConcluidas(feito, registro), v.code).not.toContain(v.id);
  });
});

describe('o que a vereda rende para as escadas de conquista', () => {
  /*
    A escada de Lições se alimenta de `lesson_attempts`, que só a lição de
    trilha escreve, e a de Módulos de requisito cumprido, que a vereda não
    guarda de propósito. O resultado era que catorze lições de vereda vencidas
    somavam **zero** em toda escada menos a de Veredas: quem percorresse três
    veredas inteiras e nenhuma trilha via a estante dizer que não estudou nada.

    Nada disso estoura, e é a família do "número guardado não responde por
    hoje": o contador mostra um número plausível, que é o que se espera de um
    contador funcionando.
  */
  const comConteudo = VEREDAS.filter(v => licoesDaVereda(v).length > 0);
  expect(comConteudo.length, 'não há vereda com conteúdo para conferir').toBeGreaterThan(0);
  const aVereda = comConteudo[0];
  const oModulo = aVereda.modulos.find(m => m.licoes.length > 0)!;

  const evento = (vereda: string, licao: LicaoDeVereda): EventoDeAtividade => ({
    event_type: licao.tipo === 'teoria' ? EVENTO_TEORIA : EVENTO_LABORATORIO,
    metadata: { vereda, licao: licao.id },
  });

  it('sem evento nenhum, nada é contado', () => {
    expect(conquistasNasVeredas([])).toEqual({ licoes: 0, modulos: 0, requisitos: 0, laboratoriosDeVereda: [], teoriasPerfeitas: 0 });
  });

  /* A escada Sem erro conta a teoria de vereda feita sem errar: a vitória
     com nota cheia, ou a refeita depois com nota cheia. Vitória com 80% não
     conta, e o laboratório, que não tem nota, também não. */
  it('conta a teoria sem erro, de primeira ou refeita', () => {
    const teoria = oModulo.licoes.find(l => l.tipo === 'teoria')!;
    const com = (event_type: string, metadata: Record<string, unknown>): EventoDeAtividade =>
      ({ event_type, created_at: '2026-11-10T15:00:00Z', metadata: { vereda: aVereda.id, licao: teoria.id, ...metadata } as never });
    expect(conquistasNasVeredas([com('vereda_teoria', { score: 8, total: 10 })]).teoriasPerfeitas).toBe(0);
    expect(conquistasNasVeredas([com('vereda_teoria', { score: 10, total: 10 })]).teoriasPerfeitas).toBe(1);
    expect(conquistasNasVeredas([
      com('vereda_teoria', { score: 8, total: 10 }),
      com('vereda_teoria_perfeita', {}),
      com('vereda_teoria_perfeita', {}),
    ]).teoriasPerfeitas).toBe(1);
  });

  it('cada lição vencida conta uma, e ela anda nas duas escadas', () => {
    const uma = conquistasNasVeredas([evento(aVereda.id, oModulo.licoes[0])]);
    expect(uma.licoes, 'a lição vencida não somou').toBe(1);
    /*
      É o que a trilha já faz: passar numa lição grava o `requirement_progress`
      dos códigos que ela cita, e a mesma lição anda na escada de Lições e na
      de Requisitos. A vereda não tem requisito oficial para citar — e não vai
      ter —, então quem responde é a lição, que é a unidade que ela pede.
    */
    expect(uma.requisitos, 'a lição de vereda não somou na escada de Requisitos').toBe(1);
  });

  /*
    O laboratório vencido sai daqui já pelo código da insígnia dele, e só o
    laboratório: a teoria anda nas escadas de Lições e de Requisitos, mas não
    rende insígnia própria — a regra é por laboratório concluído.
  */
  it('cada laboratório vencido sai pelo código da insígnia, e a teoria não', () => {
    const lab = oModulo.licoes.find(l => l.tipo !== 'teoria')!;
    const teoria = oModulo.licoes.find(l => l.tipo === 'teoria')!;
    expect(lab, 'o módulo de prova não tem laboratório').toBeTruthy();
    expect(teoria, 'o módulo de prova não tem teoria').toBeTruthy();

    const r = conquistasNasVeredas([evento(aVereda.id, lab), evento(aVereda.id, teoria)]);
    expect(r.laboratoriosDeVereda).toEqual([codigoDaInsigniaDoLaboratorioDeVereda(aVereda.id, lab.id)]);

    /* E vencer duas vezes não rende duas: o percurso guarda lições, não cliques. */
    const repetido = conquistasNasVeredas([evento(aVereda.id, lab), evento(aVereda.id, lab)]);
    expect(repetido.laboratoriosDeVereda).toHaveLength(1);
  });

  it('o módulo só conta com todas as lições dele vencidas', () => {
    const faltando = oModulo.licoes.slice(0, -1).map(l => evento(aVereda.id, l));
    if (faltando.length > 0) {
      expect(conquistasNasVeredas(faltando).modulos,
        'um módulo pela metade contou como fechado').toBe(0);
    }
    const todas = oModulo.licoes.map(l => evento(aVereda.id, l));
    expect(conquistasNasVeredas(todas).modulos, 'o módulo inteiro não contou').toBe(1);
    expect(conquistasNasVeredas(todas).licoes).toBe(oModulo.licoes.length);
  });

  it('módulo sem lição nenhuma não conta como fechado', () => {
    /*
      A armadilha de sempre — "zero de zero é tudo": "todas as lições vencidas"
      é verdade quando não há lição nenhuma. `veredasConcluidas` já teve de
      consertar isto uma vez; aqui ele voltaria premiando um módulo que ninguém
      percorreu, para todo mundo, de graça.

      O módulo vazio é **construído**, e não procurado no registro: hoje vereda
      anunciada vem com a lista de módulos vazia, e não com módulo vazio dentro,
      então contra `VEREDAS` esta trava não conferiria nada. O dia que ela
      espera é aquele em que alguém registrar o esqueleto de um módulo antes de
      escrever as lições — que é como as veredas desta leva vêm sendo feitas.
    */
    const comModuloVazio: Vereda = {
      ...aVereda,
      id: 'vereda-de-prova',
      modulos: [{ id: 'm-vazio', titulo: 'Por escrever', resumo: 'Ainda sem lição', licoes: [] }],
    };
    const tocou: EventoDeAtividade[] = [{
      event_type: EVENTO_TEORIA,
      metadata: { vereda: comModuloVazio.id, licao: 'nao-existe' },
    }];
    const r = conquistasNasVeredas(tocou, [comModuloVazio]);
    expect(r.licoes, 'uma lição que não existe foi contada').toBe(0);
    expect(r.modulos, 'um módulo sem lição contou como fechado').toBe(0);
    expect(r.requisitos, 'um módulo sem lição rendeu requisito').toBe(0);
  });

  it('o registro de quando a vereda se chamava mini-trilha conta junto', () => {
    /* O id ia em `trilha`, e quem percorreu assim não perde o que fez. */
    const antigo: EventoDeAtividade[] = [{
      event_type: EVENTO_TEORIA,
      metadata: { trilha: aVereda.id, licao: oModulo.licoes[0].id },
    }];
    expect(conquistasNasVeredas(antigo).licoes).toBe(1);
  });

  it('vencer a mesma lição duas vezes conta uma', () => {
    const duas = [evento(aVereda.id, oModulo.licoes[0]), evento(aVereda.id, oModulo.licoes[0])];
    expect(conquistasNasVeredas(duas).licoes,
      'a lição repetida contou duas vezes').toBe(1);
  });

  it('o resumo soma todos os campos desta conta, e não os que havia no dia', () => {
    /*
      A conta mora aqui e a soma mora em `montarResumo`, que fala com o banco e
      por isso não se testa sem subir um. O buraco entre as duas é calado: um
      campo novo aqui — como `requisitos` acabou de ser — fica valendo zero na
      estante de todo mundo, e nada reprova, porque todo teste deste arquivo
      continua verde conferindo a conta que está certa.

      Então a trava lê a fonte do resumo e cobra **cada** campo, tirados do
      próprio retorno e não de uma lista escrita à mão: lista escrita à mão é o
      que deixou de conferir a AP043 e a AP044 quando elas abriram.
    */
    const fonte = readFileSync(resolve(__dirname, 'gamification.ts'), 'utf8');
    const campos = Object.keys(conquistasNasVeredas([]));

    expect(campos.length, 'a conta das veredas ficou sem campo nenhum').toBeGreaterThan(0);
    for (const campo of campos) {
      expect(fonte.includes(`naVereda.${campo}`),
        `montarResumo não soma "${campo}": a escada dele conta zero para toda vereda`)
        .toBe(true);
    }
  });
});
