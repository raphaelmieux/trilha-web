import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  INSIGNIAS, SEM_CLASSE, insigniasConquistadas, codigoDaInsigniaDaTrilha,
  insigniasDosLaboratoriosDeVereda, classeDoLaboratorioDeVereda, classeDaVereda,
  type ResumoDoDesbravador,
} from './insignias';
import { fileirasDaEstante } from './estante';
import { ESCADAS } from './escadasDeInsignia';
import { getOpenSpecialties } from '../curriculum';
import {
  VEREDAS, veredasAbertas, codigoDaInsigniaDaVereda, licoesDaVereda,
  codigoDaInsigniaDoLaboratorioDeVereda,
} from '../curriculum/veredas';
import { NIVEIS_DA_INSIGNIA } from './nivelDaInsignia';
import { hasIcon, RAIO_DA_TINTA, iconeCanonico } from './badgeIcons';
import { laboratorioDoEvento, LABORATORIO_DO_EVENTO } from './atividade';
import { catalogoSemeado } from '../../supabase/migrations/catalogoSemeado';

/* O evento que cada laboratório grava ao concluir, invertido do mapa. */
const EVENTO_DA_LICAO: Record<string, string> = Object.fromEntries(
  Object.entries(LABORATORIO_DO_EVENTO).map(([evento, lab]) => [lab, evento]),
);

/*
  Toda migration que semeia insígnia, e não só o catálogo original.

  Apontava para um arquivo só, o 20260822030000. Mas a insígnia da AP041 já
  nascia noutro arquivo, e cada trilha nova traz as suas do mesmo jeito — o
  catálogo deixou de ser um arquivo e passou a ser o conjunto deles. Manter o
  teste preso ao primeiro exigiria editar uma migration já aplicada a cada
  trilha, que é justamente o que este repositório proíbe.
*/
const DIR_MIGRATIONS = 'supabase/migrations';

function insigniasSemeadas(): Set<string> {
  const codigos = new Set<string>();
  for (const arquivo of readdirSync(DIR_MIGRATIONS).filter(f => f.endsWith('.sql'))) {
    const sql = readFileSync(join(DIR_MIGRATIONS, arquivo), 'utf8');
    /* Só o bloco de VALUES de cada INSERT em badges: um arquivo pode ter outras
       tuplas indentadas, e elas não são códigos de insígnia. */
    for (const bloco of sql.split(/INSERT INTO badges/i).slice(1)) {
      const valores = bloco.split(';')[0];
      for (const m of valores.matchAll(/^ {2}\('([a-z0-9_]+)'/gm)) codigos.add(m[1]);
    }
  }
  return codigos;
}

/** Um percurso vazio: nada feito, nenhuma insígnia. */
const zerado = (): ResumoDoDesbravador => ({
  requisitos: 0, licoes: 0, licoesPerfeitas: 0, modulos: 0, trilhas: [],
  laboratorios: new Set(), provas: 0, provasPerfeitas: 0, melhorSequencia: 0,
  diasAtivos: 0, horas: new Set(), diasDaSemana: new Set(), xp: 0, certificados: [],
  veredas: [], laboratoriosDeVereda: [], curiosidades: new Map(),
});

const com = (mudancas: Partial<ResumoDoDesbravador>): ResumoDoDesbravador => ({ ...zerado(), ...mudancas });

describe('o catálogo', () => {
  it('não repete código', () => {
    const codigos = INSIGNIAS.map(i => i.code);
    expect(new Set(codigos).size).toBe(codigos.length);
  });

  /*
    Duas insígnias de laboratório de trilha com o mesmo nome eram uma só para
    quem lê a Faixa: o pin da AP063 se chamava "Página escrita à mão", como o
    de HTML da AP035, e o cartão de cada um não dizia qual dos dois era. As de
    laboratório de vereda repetem nome de propósito — é o título da lição, e a
    descrição diz a vereda —, e ficam fora daqui por isso.
  */
  it('dois laboratórios de trilha não dividem o nome', () => {
    const nomes = INSIGNIAS.filter(i => i.code.startsWith('lab_') && !i.code.startsWith('lab_vereda_')).map(i => i.nome);
    expect(nomes.length, 'a trava não achou laboratório nenhum').toBeGreaterThan(30);
    expect(nomes.filter((n, i) => nomes.indexOf(n) !== i)).toEqual([]);
  });

  /*
    Ícone que não existe não quebra nada: as duas pontas caem no troféu
    genérico. É esse o problema — cinquenta insígnias iguais, e nenhum sinal
    de que alguma coisa deu errado.

    A tela e o PDF desenham do mesmo `iconShape` desde as sete classes, então
    não há mais dois lados para comparar. O que restou para conferir é o que
    a unificação não cobre: um ícone sem raio de tinta medido sai com o
    tamanho de outro desenho, e é o tamanho que faz a fileira parecer
    desalinhada.
  */
  it('só usa ícones que a plataforma sabe desenhar', () => {
    for (const i of INSIGNIAS) expect(hasIcon(i.icone), i.code).toBe(true);
  });

  /*
    O `tier` e o ícone do banco batem com os do catálogo.

    Esta faltava, e a falta custou meses de divergência calada: `primeira_licao`
    era `theory` aqui e `footprints` na migration; `licoes_5` era `theory` aqui
    e `layers` lá. A tela lê o do banco, então quem mandava era sempre a
    migration — e o campo daqui era escrito, revisado e nunca lido. Duas fontes
    para a mesma coisa, e a trava antiga só conferia que o **código** existia
    nos dois lados.
  */
  /*
    E as que não estão no catálogo em TypeScript também são conferidas.

    A trava acima filtra por `INSIGNIAS`, e a insígnia de vereda **não está
    lá**: ela nasce da estante, de `classeDaVereda` e do ícone `route`. O filtro
    passava por cima dela em silêncio, então escrever qualquer classe na
    migration de uma vereda não reprovava nada — e é exatamente a divergência
    que esta trava existe para pegar, com o agravante de que ninguém sabia que
    não estava pegando. Achou-se mutando `excursionista` para `pioneiro` na
    migration da CC-ES004: nenhum teste caiu.

    A estante é a fonte certa da comparação porque é ela que a tela desenha.
    Ela cobre de uma vez as três origens de insígnia — degrau de escada,
    trilha e vereda —, então uma família nova entra aqui sozinha.
  */
  it('o tier e o ícone semeados são os que a estante desenha', () => {
    const semeado = catalogoSemeado();
    const lugares = fileirasDaEstante().flatMap(f => f.lugares);

    const divergentes = lugares
      .filter(l => semeado.has(l.code))
      .map(l => ({ code: l.code, banco: semeado.get(l.code)!, estante: { icon: l.icone, tier: l.classe } }))
      /* Off-white não é classe nenhuma, e as de horário ficam fora da escala:
         o banco guarda um tier para elas e a estante não desenha nenhum. */
      .filter(l => !SEM_CLASSE.has(l.code))
      .filter(x => x.banco.icon !== x.estante.icon || x.banco.tier !== x.estante.tier);

    expect(divergentes,
      'a estante e a migration discordam — a tela lê o banco, então o que a '
      + 'estante calcula não chega a ela e ninguém percebe.',
    ).toEqual([]);

    /* A guarda contra o vazio: uma estante que esvaziasse, ou um filtro que
       tirasse tudo, deixaria esta trava verde por não ter conferido nada. */
    expect(lugares.filter(l => semeado.has(l.code)).length).toBeGreaterThan(50);
  });

  it('o tier e o ícone semeados são os do catálogo', () => {
    const semeado = catalogoSemeado();
    const divergentes = INSIGNIAS
      .filter(i => semeado.has(i.code))
      .map(i => ({ code: i.code, banco: semeado.get(i.code)!, catalogo: { icon: i.icone, tier: i.tier } }))
      .filter(x => x.banco.icon !== x.catalogo.icon || x.banco.tier !== x.catalogo.tier);
    expect(divergentes,
      'o catálogo em TypeScript e a migration discordam — a tela lê o banco, '
      + 'então o que estiver escrito aqui em lib/insignias.ts não chega à '
      + 'estante e ninguém percebe.',
    ).toEqual([]);
  });

  /*
    E o nome e a descrição também.

    Esta trava conferia ícone e tier e parava ali, e a falta deixou quinze
    linhas divergirem — onze com "avaliações finals", que não é plural de nada
    em português, e quatro degraus de XP escritos em algarismo no meio de
    irmãos por extenso.

    Aqui os dois lados **são lidos na tela**, e não é o caso de "campo escrito
    e nunca lido" que motivou a conferência de ícone e tier: a estante mostra o
    nome do **banco** no degrau já conquistado e o do **catálogo** no degrau que
    falta. Divergir é a mesma insígnia se chamando uma coisa antes de ser
    conquistada e outra depois — e quem vê as duas é justamente quem está no
    meio da escada.
  */
  it('o nome e a descrição semeados são os do catálogo', () => {
    const semeado = catalogoSemeado();
    const divergentes = INSIGNIAS
      .filter(i => semeado.has(i.code))
      .map(i => ({ code: i.code, banco: semeado.get(i.code)!, catalogo: { name: i.nome, description: i.descricao } }))
      .filter(x => x.banco.name !== x.catalogo.name || x.banco.description !== x.catalogo.description)
      .map(x => ({ code: x.code, banco: [x.banco.name, x.banco.description], catalogo: [x.catalogo.name, x.catalogo.description] }));
    expect(divergentes,
      'o nome no banco e o nome no catálogo discordam — a estante mostra um '
      + 'no degrau conquistado e o outro no degrau que falta, e quem está no '
      + 'meio da escada vê os dois.',
    ).toEqual([]);
  });

  /* Um apagador que não achasse nada aprovaria qualquer divergência, calado. */
  it('acha as tuplas semeadas para comparar', () => {
    expect(catalogoSemeado().size).toBeGreaterThan(100);
  });

  it('todo ícone tem o raio da tinta medido', () => {
    for (const i of INSIGNIAS) {
      expect(RAIO_DA_TINTA[iconeCanonico(i.icone)], `${i.code} usa ${i.icone}`)
        .toBeGreaterThan(0);
    }
  });

  /*
    Insígnia sem linha na tabela é ignorada sem erro e sem prêmio — de fora,
    parece que a pessoa simplesmente não conquistou nada. Só um teste vê.
  */
  it('tem todas as insígnias semeadas na migration', () => {
    const semeados = insigniasSemeadas();

    for (const i of INSIGNIAS) expect(semeados, i.code).toContain(i.code);
    /* Inclusive a de cada trilha aberta: trilha nova sem linha aqui é uma
       especialidade que se conclui e não dá nada. */
    for (const e of getOpenSpecialties()) {
      expect(semeados, e.code).toContain(codigoDaInsigniaDaTrilha(e.code));
    }
  });
});

/*
  Os sete degraus de uma escada se leem juntos, e por isso precisam soar iguais.

  Nenhum defeito daqui estoura: a insígnia abre, o desenho aparece, o nome está
  escrito embaixo. Só quem vê os sete lado a lado percebe que um deles destoa —
  e eles chegam com meses de diferença, um por conquista.

  As duas travas abaixo nasceram do mesmo gerador. Ele montava o plural com
  `palavra + 's'`, o que escreveu "avaliações finals" onze vezes; e buscava o
  número por extenso numa tabela que caía para o algarismo quando não achava,
  o que deixou "9 Notas Máximas" entre Três e Treze e quatro degraus de XP em
  algarismo entre Cem e Mil. Uma tabela que erra calada é pior do que uma que
  falta.
*/
describe('a escrita dos degraus', () => {
  /* Guarda contra o vazio: uma lista que esvaziasse deixaria as duas travas
     abaixo verdes por não terem conferido nada. */
  it('tem as treze escadas para conferir', () => {
    expect(ESCADAS.length).toBeGreaterThanOrEqual(13);
    for (const e of ESCADAS) expect(e.degraus, e.chave).toHaveLength(7);
  });

  /*
    Ou todos os sete usam algarismo, ou nenhum usa.

    A escada de Ofensiva é a que mostra que a regra não é "nunca use algarismo":
    ali os sete dizem "Sequência de 30 Dias", e nenhum destoa. O que não pode é
    a mistura, porque é ela que se lê como descuido.
  */
  it('nenhuma escada mistura algarismo com número por extenso', () => {
    const misturadas = ESCADAS
      .map(e => ({
        chave: e.chave,
        /* O `100%` de "Acertou 100% em..." é porcentagem, e não a contagem do
           degrau — o nome é onde a contagem aparece, e é só ele que se olha. */
        comAlgarismo: e.degraus.filter(d => /\d/.test(d.nome)).map(d => d.nome),
        semAlgarismo: e.degraus.filter(d => !/\d/.test(d.nome)).map(d => d.nome),
      }))
      .filter(x => x.comAlgarismo.length > 0 && x.semAlgarismo.length > 0);
    expect(misturadas,
      'uma escada escreve parte dos degraus em algarismo e parte por extenso; '
      + 'os sete aparecem na mesma fileira da estante, e a mistura se lê como '
      + 'descuido.',
    ).toEqual([]);
  });

  /*
    Palavra terminada em -al faz plural em -ais.

    É a única classe de plural que a regra ingênua do `+ 's'` erra no
    vocabulário destas insígnias, e ela errou: "final" virou "finals" em onze
    descrições. Conferir a forma errada diretamente é mais honesto do que
    tentar conjugar português num teste.
  */
  it('não escreve plural de palavra em -al com s', () => {
    const errados = ESCADAS
      .flatMap(e => e.degraus)
      .filter(d => /\b\w+als\b/i.test(`${d.nome} ${d.descricao}`))
      .map(d => ({ code: d.code, texto: `${d.nome} — ${d.descricao}` }));
    expect(errados,
      'plural de palavra terminada em -al é -ais: "finais", e não "finals".',
    ).toEqual([]);
  });
});

describe('quem não fez nada', () => {
  it('não conquista nenhuma', () => {
    expect(insigniasConquistadas(zerado())).toEqual([]);
  });
});

describe('os marcos', () => {
  it('dão a de baixo junto com a de cima', () => {
    const conquistadas = insigniasConquistadas(com({ licoes: 25 }));
    expect(conquistadas).toContain('licoes_25');
    expect(conquistadas).toContain('licoes_10');
    expect(conquistadas).toContain('primeira_licao');
    expect(conquistadas).not.toContain('licoes_50');
  });

  it('valem no número exato, e não só acima dele', () => {
    expect(insigniasConquistadas(com({ melhorSequencia: 7 }))).toContain('streak_7');
    expect(insigniasConquistadas(com({ melhorSequencia: 6 }))).not.toContain('streak_7');
  });
});

/*
  A regra que não pode ser quebrada por engano: os critérios olham só para
  marcas acumuladas. Uma insígnia que sumisse porque a sequência foi
  interrompida puniria justamente quem voltou depois de faltar.
*/
describe('insígnia não se perde', () => {
  it('continua conquistada quando o resumo cresce', () => {
    const antes = insigniasConquistadas(com({
      licoes: 12, requisitos: 30, melhorSequencia: 8, diasAtivos: 20,
      laboratorios: new Set(['web_lab']), xp: 600, trilhas: ['AP034'],
    }));
    const depois = insigniasConquistadas(com({
      licoes: 40, requisitos: 60, melhorSequencia: 31, diasAtivos: 45,
      laboratorios: new Set(['web_lab', 'mail_lab']), xp: 1500, trilhas: ['AP034', 'AP041'],
    }));
    for (const codigo of antes) expect(depois, codigo).toContain(codigo);
    expect(depois.length).toBeGreaterThan(antes.length);
  });
});

describe('os laboratórios', () => {
  it('dão a marca do laboratório que foi feito, e não a dos outros', () => {
    const conquistadas = insigniasConquistadas(com({ laboratorios: new Set(['computer_care']) }));
    expect(conquistadas).toContain('lab_computer_care');
    expect(conquistadas).toContain('primeiro_laboratorio');
    expect(conquistadas).not.toContain('lab_file_manager');
  });
});

describe('as trilhas', () => {
  it('dão a insígnia da trilha concluída, pelo código dela', () => {
    expect(insigniasConquistadas(com({ trilhas: ['AP041'] }))).toContain('ap041_complete');
  });

  /* Sem lista escrita à mão: a trilha que ainda vai existir já entra aqui. */
  it('valem para uma trilha que o catálogo não conhece', () => {
    expect(insigniasConquistadas(com({ trilhas: ['AP099'] }))).toContain('ap099_complete');
  });
});

/*
  As curiosidades vêm do resumo, que já leu os eventos e sabe quando cada uma
  foi alcançada; as regras moram em `curiosidades.ts` e são conferidas lá.
  Aqui só se confere a ponte: a curiosidade que o resumo traz vira insígnia, e
  a que ele não traz, não.
*/
describe('as curiosidades', () => {
  it('saem do que o resumo traz, e de nada mais', () => {
    expect(insigniasConquistadas(com({ curiosidades: new Map([['madrugador', '2026-11-10T05:00:00Z']]) }))).toEqual(['madrugador']);
    expect(insigniasConquistadas(com({ horas: new Set([2]), diasDaSemana: new Set([0, 1, 2, 3, 4, 5, 6]) }))).toEqual([]);
  });

  it('a Coruja não existe mais', () => {
    expect(INSIGNIAS.some(i => i.code === 'coruja')).toBe(false);
  });
});

/*
  Insígnia de laboratório que nenhum evento consegue disparar.

  Pior que a insígnia sem linha na tabela, porque aqui a linha existe: o
  catálogo está certo, o banco está semeado, a tela desenharia o ícone — e o
  critério espera um laboratório que o motor nunca nomeia. `lab_text_editor`,
  `lab_redacao_guiada` e `lab_table_challenge` ficaram assim desde que foram
  escritas, e ninguém percebeu porque concluir o laboratório simplesmente não
  dava nada, sem erro em lugar nenhum.

  Este teste percorre o caminho inteiro ao contrário: para cada insígnia de
  laboratório, monta o evento que aquela lição gravaria e confere que ele
  chega ao laboratório certo.
*/
describe('toda insígnia de laboratório é alcançável', () => {
  /*
    E o caso que o teste de baixo pulava: laboratório sem insígnia nenhuma.

    Ele conferia só os laboratórios que **já** tinham marca no catálogo, e
    seguia adiante calado em todo o resto. Um laboratório novo que esquecesse
    a entrada em `LABORATORIOS` passava por ele verde — concluir não daria
    nada, e nada reprovaria. A regra é uma conquista por laboratório
    concluído, e quem a cobra é esta trava.
  */
  it('cada laboratório do currículo tem a sua insígnia', () => {
    const laboratorios = new Set<string>();
    for (const e of getOpenSpecialties())
      for (const m of e.modules)
        for (const l of m.lessons)
          if (l.labType && l.labType !== 'final_exam') laboratorios.add(l.labType);

    /* Lista vazia deixaria a trava verde por não ter conferido nada. */
    expect(laboratorios.size).toBeGreaterThan(20);
    const semInsignia = [...laboratorios].filter(lab => !INSIGNIAS.some(i => i.code === `lab_${lab}`));
    expect(semInsignia, `laboratório sem insígnia: ${semInsignia.join(', ')}`).toEqual([]);
  });

  it('cada laboratório do currículo é reconhecido a partir do evento da lição', () => {
    const inalcancaveis: string[] = [];

    for (const e of getOpenSpecialties()) {
      for (const m of e.modules) {
        for (const l of m.lessons) {
          if (!l.labType || l.labType === 'final_exam') continue;

          /* O evento que essa lição grava ao concluir: os laboratórios que
             registram a lição são a maioria, e é por ela que o tipo se resolve. */
          const evento = {
            event_type: EVENTO_DA_LICAO[l.labType] ?? 'text_submitted',
            metadata: { specialtyCode: e.code, lessonCode: l.code },
          };
          if (laboratorioDoEvento(evento) !== l.labType) {
            inalcancaveis.push(`${e.code}/${l.code} (${l.labType})`);
          }
        }
      }
    }

    expect(inalcancaveis, inalcancaveis.join(' | ')).toEqual([]);
  });

  /*
    E o caminho no outro sentido: toda insígnia de laboratório tem uma lição
    aberta que usa aquele laboratório.

    A trava acima parte do currículo, e por isso não enxerga a insígnia cujo
    laboratório saiu dele. Foi assim com `lab_text_editor`: a AP034.3-L2
    passou do editor de texto para a redação guiada, nenhuma lição ficou com
    o editor, e "Primeiro relatório" virou um lugar vazio na estante de todo
    mundo — a mesma falha calada, vinda do lado que ninguém conferia.
  */
  it('cada insígnia de laboratório tem lição aberta que a conceda', () => {
    const usados = new Set(getOpenSpecialties().flatMap(
      e => e.modules.flatMap(m => m.lessons.map(l => l.labType)),
    ));
    const deLaboratorio = INSIGNIAS.filter(i => i.code.startsWith('lab_'));
    /* Guarda contra o vazio: um filtro que não achasse nada aprovaria tudo. */
    expect(deLaboratorio.length).toBeGreaterThan(20);

    const orfas = deLaboratorio
      .filter(i => !usados.has(i.code.slice('lab_'.length) as never))
      .map(i => i.code);
    expect(orfas, `sem lição que as conceda: ${orfas.join(', ')}`).toEqual([]);
  });
});

/*
  As veredas seguem a mesma regra das trilhas: o critério nasce do currículo,
  e a linha do catálogo é à mão. Sem a linha, a insígnia é ignorada
  sem erro e sem prêmio — que é exatamente o tipo de falha que não aparece em
  tela nenhuma.
*/
/*
  E o laboratório de vereda rende a sua, pela mesma regra.

  A vereda rendia uma insígnia só, no fim: quem venceu sete dos doze
  laboratórios de uma vereda não tinha nada na estante dizendo isso — eram
  duzentos e dezenove laboratórios sem prêmio nenhum, sem erro em lugar
  nenhum. Estas travas cobram a regra para a vereda que abrir amanhã: o
  laboratório novo já nasce pedindo a linha dele na tabela.
*/
describe('as insígnias dos laboratórios de vereda', () => {
  const doCatalogo = insigniasDosLaboratoriosDeVereda();

  it('cada laboratório de vereda aberta tem a sua, semeada com o que o catálogo diz', () => {
    const laboratorios = veredasAbertas().flatMap(v => licoesDaVereda(v)
      .filter(l => l.tipo !== 'teoria')
      .map(l => ({ v, l })));
    /* Lista vazia deixaria a trava verde por não ter conferido nada. */
    expect(laboratorios.length).toBeGreaterThan(200);

    const semeadas = catalogoSemeado();
    const faltando: string[] = [];
    const divergentes: string[] = [];
    for (const { v, l } of laboratorios) {
      const code = codigoDaInsigniaDoLaboratorioDeVereda(v.id, l.id);
      const daqui = doCatalogo.find(i => i.code === code);
      const linha = semeadas.get(code);
      if (!daqui || !linha) { faltando.push(`${v.code}/${l.id}`); continue; }
      if (linha.name !== daqui.nome || linha.description !== daqui.descricao
        || linha.icon !== daqui.icone || linha.tier !== daqui.classe) divergentes.push(code);
    }
    expect(faltando, `laboratório de vereda sem insígnia semeada: ${faltando.join(', ')}`).toEqual([]);
    expect(divergentes, `insígnia semeada diferente do catálogo: ${divergentes.join(', ')}`).toEqual([]);
  });

  /* Um código para dois laboratórios daria a insígnia de um a quem venceu o
     outro — e o limpador de hífens é exatamente o que poderia juntá-los. */
  it('não repete código, e o código cabe na tabela', () => {
    const codigos = doCatalogo.map(i => i.code);
    expect(new Set(codigos).size).toBe(codigos.length);
    for (const c of codigos) expect(c).toMatch(/^[a-z0-9_]+$/);
  });

  it('a classe fica um patamar abaixo da vereda, e nunca abaixo de Amigo', () => {
    for (const v of veredasAbertas()) {
      const daVereda = NIVEIS_DA_INSIGNIA.indexOf(classeDaVereda(v.id));
      const doLab = NIVEIS_DA_INSIGNIA.indexOf(classeDoLaboratorioDeVereda(v.id));
      expect(doLab, v.code).toBe(Math.max(0, daVereda - 1));
    }
  });

  it('é conquistada por quem venceu aquele laboratório, e só aquele', () => {
    const [um, outro] = doCatalogo;
    const ganhou = insigniasConquistadas(com({ laboratoriosDeVereda: [um.code] }));
    expect(ganhou).toContain(um.code);
    expect(ganhou).not.toContain(outro.code);
  });

  /* A conta de lições soma o que foi vencido numa vereda em construção, e é o
     certo para as escadas. Aqui seria conceder insígnia que a estante não tem
     onde pôr nem a tabela tem linha para guardar. */
  it('não é conquistada em vereda em construção', () => {
    const emConstrucao = VEREDAS.find(v => v.emConstrucao && licoesDaVereda(v).some(l => l.tipo !== 'teoria'));
    const inventado = emConstrucao
      ? codigoDaInsigniaDoLaboratorioDeVereda(emConstrucao.id, licoesDaVereda(emConstrucao).find(l => l.tipo !== 'teoria')!.id)
      : codigoDaInsigniaDoLaboratorioDeVereda('vereda-por-abrir', 'm1-lab');
    expect(insigniasConquistadas(com({ laboratoriosDeVereda: [inventado] }))).not.toContain(inventado);
  });

  /*
    A migration que as criou concede também a quem já tinha vencido, lendo os
    eventos gravados — e quem liga evento a insígnia é uma tabela escrita no
    SQL. Um id trocado ali não estoura: só deixa alguém sem a insígnia de um
    laboratório que venceu, ou com a de outro.
  */
  it('a concessão retroativa liga cada evento à insígnia certa', () => {
    const sql = readFileSync(join(DIR_MIGRATIONS, '20261027160000_insignias_dos_laboratorios_de_vereda.sql'), 'utf8');
    const ligacoes = [...sql.matchAll(/^ {4}\('([a-z0-9_]+)', '([^']+)', '([^']+)', '([^']+)'\)/gm)];
    expect(ligacoes.length).toBeGreaterThan(200);
    for (const [, code, vereda, licao, percurso] of ligacoes) {
      expect(codigoDaInsigniaDoLaboratorioDeVereda(vereda, licao), code).toBe(code);
      expect(VEREDAS.find(v => v.id === vereda)?.code, code).toBe(percurso);
    }
  });
});

describe('as insígnias das veredas', () => {
  /* Só as abertas: a vereda anunciada ainda não tem conteúdo, e semear a
     insígnia dela agora seria prometer prêmio por percurso que não existe. É
     a mesma regra das trilhas, que usam `getOpenSpecialties`. */
  it('toda vereda aberta tem a linha dela semeada', () => {
    const semeadas = insigniasSemeadas();
    const faltando = veredasAbertas()
      .map(v => codigoDaInsigniaDaVereda(v.id))
      .filter(codigo => !semeadas.has(codigo));
    expect(faltando).toEqual([]);
  });

  it('é conquistada por quem percorreu a vereda inteira, e só por essa pessoa', () => {
    const id = veredasAbertas()[0].id;
    expect(insigniasConquistadas(zerado())).not.toContain(codigoDaInsigniaDaVereda(id));
    expect(insigniasConquistadas({ ...zerado(), veredas: [id] }))
      .toContain(codigoDaInsigniaDaVereda(id));
  });
});
