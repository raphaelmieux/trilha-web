/**
 * As oito lições de fazer da CC-IE001 — Bash —, e o que cada uma cobra.
 *
 * É o arranjo das veredas de sistema com o terminal no lugar do compilador:
 * a tarefa olha o disco que ficou, e **refaz** o comando que a pessoa digitou
 * num computador de outro clube. A contagem escrita à mão num arquivo acerta
 * a lição e erra a outra lista; o cano de três programas acerta as duas. É a
 * variante das outras veredas, aplicada a uma linha de comando.
 *
 * O **gesto** vem do que o terminal registrou: ver o "Permission denied" antes
 * do `chmod`, ver o cron rodar sem ninguém olhando. E o script da lição se
 * confere rodando por baixo, com argumentos que a pessoa não escolheu — sem
 * nenhum, com um arquivo que não existe, em dez dias seguidos.
 */

import { analisarTudo, type Cmd, type Lista } from './bashSintaxe';
import { bashC, type ResultadoDoBash } from './bashSimulado';
import { acharSh, arquivoSh, clonarSistema, gravar, porNo, type NoSh, type Sistema } from './bashSistema';
import { minutoCasa, passarTempo, type ExecucaoDoCron } from './bashCron';
import { formatarData, horaDe } from './bashUtilitarios';
import {
  AGORA_DO_CLUBE, CASA_DO_CLUBE, CONTATOS_DE_OUTRO_CLUBE, INSCRITOS_DE_OUTRO_CLUBE, LOGS_DE_OUTRA_SEMANA, computadorDoClube,
} from './computadorDaCcIe001';
import { RESUMO_DE_REFERENCIA } from './referenciasDaCcIe001';

export type LicaoDaCcIe001 = 'redirecionar' | 'cano' | 'grep' | 'regex' | 'script' | 'permissao' | 'cron' | 'backup';

export interface ExecutadoNoBash {
  linha: string;
  /** Onde o terminal estava quando a linha foi digitada: refazer a linha precisa partir de lá. */
  cwd: string;
  codigo: number;
  saida: string;
  erro: string;
}

export interface ContextoDoBash {
  sis: Sistema;
  executados: ExecutadoNoBash[];
  cron: ExecucaoDoCron[];
}

export interface MetaDoBash {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoBash) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoBash) => string | undefined;
  /**
   * A tarefa é um gesto — ver a recusa, ver o cron rodar, usar oito comandos —,
   * e o que se fez fica feito. As outras leem o disco de agora: o script que
   * funcionou e foi estragado depois volta ao vermelho, porque é ele que fica.
   */
  gesto?: boolean;
}

export interface DefinicaoDaLicaoBash {
  inicial: () => Sistema;
  /** Os botões do relógio: só nas lições de agendar o tempo anda. */
  relogio: boolean;
  metas: MetaDoBash[];
}

const CASA = CASA_DO_CLUBE;

/* ── Ler o disco e a árvore ───────────────────────────────────────────────── */

export function lerArquivo(sis: Sistema, rel: string): string | null {
  const no = acharSh(sis.disco, rel.startsWith('/') ? rel : `${CASA}/${rel}`);
  return no?.tipo === 'arquivo' ? no.conteudo ?? '' : null;
}

const linhasDe = (t: string | null) => (t ?? '').split('\n').filter(l => l.trim() !== '');
const normalizar = (l: string) => l.trim().replace(/\s+/g, ' ');

function arvore(linha: string): Lista | null {
  try { return analisarTudo(linha); } catch { return null; }
}

function simples(c: Cmd): string | null {
  return c.k === 'simples' && c.palavras.length ? c.palavras[0].raw : null;
}

/** Os programas de cada cano da linha, na ordem: `cut | sort | uniq -c` dá `[['cut','sort','uniq']]`. */
export function canosDaLinha(linha: string): string[][] {
  const l = arvore(linha);
  if (!l) return [];
  return l.itens.flatMap(i => i.ao.pipes.map(p => p.cmds.map(simples).filter((x): x is string => !!x)));
}

/** Os nomes de comando que a linha chama, em qualquer cano. */
function comandosDaLinha(linha: string): string[] {
  return canosDaLinha(linha).flat();
}

/** Refaz uma linha noutro computador, a partir do lugar em que ela foi digitada. */
export function refazer(e: ExecutadoNoBash, sis: Sistema): ResultadoDoBash {
  return bashC(sis, e.cwd, e.linha, { limiteDePassos: 50_000 });
}

/** O mesmo clube, com outros arquivos no lugar: é a variante que separa o comando da resposta escrita à mão. */
export function comArquivos(sis: Sistema, arquivos: Record<string, string>): Sistema {
  const novo = clonarSistema(sis);
  for (const [rel, conteudo] of Object.entries(arquivos)) gravar(novo, `${CASA}/${rel}`, conteudo);
  return novo;
}

/* ── As respostas, calculadas do disco ────────────────────────────────────── */

/** Quantos de cada unidade, do maior para o menor, como o `uniq -c` escreve. */
export function contagemEsperada(inscritos: string): string[] {
  const conta = new Map<string, number>();
  for (const l of inscritos.split('\n').slice(1)) {
    const u = l.split(',')[1];
    if (u) conta.set(u, (conta.get(u) ?? 0) + 1);
  }
  return [...conta].sort((a, b) => b[1] - a[1]).map(([u, n]) => `${n} ${u}`);
}

const DIAS_DA_SEMANA = ['2026-12-14', '2026-12-15', '2026-12-16'];

/** Os ERRO de 14 a 16 de dezembro, de todos os logs, com o nome do arquivo na frente. */
export function errosEsperados(sis: Sistema): string[] {
  const pasta = acharSh(sis.disco, `${CASA}/logs`);
  const r: string[] = [];
  for (const [nome, no] of Object.entries(pasta?.filhos ?? {})) {
    for (const l of linhasDe(no.conteudo ?? '')) {
      if (DIAS_DA_SEMANA.some(d => l.startsWith(`${d} `)) && / ERRO /.test(l)) r.push(`${nome}:${l}`);
    }
  }
  return r.sort();
}

/** `logs/cantina.log:2026...` e `cantina.log:2026...` dizem o mesmo: o que importa é o arquivo e a linha. */
const semPasta = (l: string) => l.replace(/^(?:\.\/)?(?:logs\/)?/, '');

export function contagemDeErrosEsperada(sis: Sistema): string[] {
  const pasta = acharSh(sis.disco, `${CASA}/logs`);
  return Object.entries(pasta?.filhos ?? {}).map(([nome, no]) =>
    `${nome}:${linhasDe(no.conteudo ?? '').filter(l => / ERRO /.test(l)).length}`).sort();
}

const EMAIL_VALIDO = /^[A-Za-z0-9._-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;

/** As linhas de contato com e-mail que não serve. */
export function invalidosEsperados(contatos: string): string[] {
  return linhasDe(contatos).slice(1).filter(l => !EMAIL_VALIDO.test(l.split(';')[2] ?? ''));
}

/** A lista com todo telefone no mesmo formato: (61) 99999-0000. */
export function contatosArrumados(contatos: string): string {
  return contatos.split('\n').map((l, i) => {
    if (i === 0 || !l) return l;
    const [nome, tel, email] = l.split(';');
    const d = tel.replace(/\D/g, '');
    return `${nome};(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)};${email}`;
  }).join('\n');
}

const mesmasLinhas = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const mesmoConjunto = (a: string[], b: string[]) => mesmasLinhas([...a].sort(), [...b].sort());

/* ── As lições ────────────────────────────────────────────────────────────── */

function nomesDeArquivoNoRelatorio(sis: Sistema): boolean {
  const r = linhasDe(lerArquivo(sis, 'relatorio.txt')).map(normalizar);
  return ['aguia.csv', 'falcao.csv', 'onca.csv', 'tucano.csv'].every(n => r.some(l => l.split(' ').includes(n)));
}

const META_REDIRECIONAR: MetaDoBash[] = [
  {
    id: 'ie1-oito-comandos',
    gesto: true,
    titulo: 'Usar oito comandos diferentes, sem erro',
    passos: [
      'Rode, um de cada vez: pwd, ls, cd fichas, cat aguia.csv, head -3 tucano.csv, wc -l *.csv, cd .., echo pronto.',
      'Conta cada nome de comando uma vez, e só o que terminou sem erro.',
    ],
    feita: ctx => new Set(ctx.executados.filter(e => e.codigo === 0).flatMap(e => comandosDaLinha(e.linha))).size >= 8,
    motivo: ctx => {
      const n = new Set(ctx.executados.filter(e => e.codigo === 0).flatMap(e => comandosDaLinha(e.linha))).size;
      return n < 8 ? `${n} de 8 comandos diferentes até agora.` : undefined;
    },
  },
  {
    id: 'ie1-redirecionar',
    titulo: 'Guardar a lista das fichas em relatorio.txt',
    passos: ['Na casa, rode ls fichas > relatorio.txt.', 'O > manda a saída para o arquivo em vez da tela. Confira com cat relatorio.txt.'],
    feita: ctx => nomesDeArquivoNoRelatorio(ctx.sis),
    motivo: ctx => (lerArquivo(ctx.sis, 'relatorio.txt') === null ? 'Ainda não há relatorio.txt na casa.' : 'O relatorio.txt não tem o nome das quatro fichas.'),
  },
  {
    id: 'ie1-acrescentar',
    titulo: 'Acrescentar ao relatório quantas linhas tem inscritos.csv, sem apagar a lista',
    passos: [
      'Rode wc -l inscritos.csv >> relatorio.txt.',
      'Dois sinais acrescentam no fim; um só apaga o que havia. Se a lista sumiu, refaça a tarefa anterior e use >> desta vez.',
    ],
    feita: ctx => nomesDeArquivoNoRelatorio(ctx.sis)
      && linhasDe(lerArquivo(ctx.sis, 'relatorio.txt')).some(l => /(^|\s)13(\s|$)/.test(l)),
    motivo: ctx => (!nomesDeArquivoNoRelatorio(ctx.sis) ? 'A lista das fichas sumiu do relatório: um > sozinho apaga antes de escrever.' : 'O relatório ainda não diz quantas linhas tem inscritos.csv.'),
  },
  {
    id: 'ie1-erro',
    titulo: 'Mandar só o erro de um comando para erros.txt',
    passos: ['Rode ls nada 2> erros.txt.', 'O 2> é a saída de erro: a tela fica limpa, e a mensagem vai para o arquivo. Confira com cat erros.txt.'],
    feita: ctx => /No such file or directory|cannot access|Permission denied/.test(lerArquivo(ctx.sis, 'erros.txt') ?? '')
      && ctx.executados.some(e => /2>/.test(e.linha)),
    motivo: ctx => (lerArquivo(ctx.sis, 'erros.txt') ? 'O erros.txt não tem mensagem de erro dentro.' : 'Ainda não há erros.txt na casa.'),
  },
  {
    id: 'ie1-encadear',
    gesto: true,
    titulo: 'Encadear: um comando que só roda se o anterior der certo, e um que só roda se ele falhar',
    passos: [
      'Rode mkdir backups && echo criei a pasta. O && só roda o segundo se o primeiro deu certo.',
      'Agora rode ls nada || echo não achei. O || só roda o segundo quando o primeiro falha.',
    ],
    feita: ctx => ctx.executados.some(e => canosDaLinha(e.linha).length >= 2 && e.linha.includes('&&') && e.codigo === 0 && e.saida !== '')
      && ctx.executados.some(e => e.linha.includes('||') && e.erro !== '' && e.saida !== '' && e.codigo === 0),
    motivo: ctx => (!ctx.executados.some(e => e.linha.includes('&&') && e.codigo === 0 && e.saida !== '')
      ? 'Falta uma linha com && em que os dois lados rodaram.' : 'Falta uma linha com || em que o primeiro falhou e o segundo respondeu.'),
  },
];

function contagemConfere(sis: Sistema): boolean {
  const esperado = contagemEsperada(lerArquivo(sis, 'inscritos.csv') ?? '');
  return mesmasLinhas(linhasDe(lerArquivo(sis, 'contagem.txt')).map(normalizar), esperado);
}

const META_CANO: MetaDoBash[] = [
  {
    id: 'ie2-contagem',
    titulo: 'Em contagem.txt, quantos inscritos tem cada unidade, do maior para o menor',
    passos: [
      'A unidade é o segundo campo, separado por vírgula: cut -d, -f2 inscritos.csv.',
      'Tire o cabeçalho com tail -n +2, junte os iguais com sort e conte com uniq -c.',
      'Ponha em ordem do maior para o menor com sort -rn e mande para contagem.txt com >.',
    ],
    feita: ctx => contagemConfere(ctx.sis),
    motivo: ctx => {
      const t = lerArquivo(ctx.sis, 'contagem.txt');
      if (t === null) return 'Ainda não há contagem.txt na casa.';
      if (/unidade/.test(t)) return 'O cabeçalho entrou na conta: há uma "unidade" chamada unidade.';
      return 'A contagem não confere: veja se cada unidade aparece uma vez só, do maior para o menor.';
    },
  },
  {
    id: 'ie2-um-cano',
    gesto: true,
    titulo: 'Num cano só, de pelo menos três programas, que serve para outra lista',
    passos: [
      'Escreva tudo numa linha, ligando os programas com |: o que um escreve, o seguinte lê.',
      'A conferência roda a sua linha na lista de outro clube, e a contagem tem de sair certa lá também.',
    ],
    feita: ctx => {
      const variante = comArquivos(ctx.sis, { 'inscritos.csv': INSCRITOS_DE_OUTRO_CLUBE });
      const esperado = contagemEsperada(INSCRITOS_DE_OUTRO_CLUBE);
      return ctx.executados.some(e => {
        if (!canosDaLinha(e.linha).some(c => c.length >= 3)) return false;
        const r = refazer(e, variante);
        const escrito = linhasDe(lerArquivo(r.sistema, 'contagem.txt')).map(normalizar);
        return mesmasLinhas(escrito, esperado) || mesmasLinhas(linhasDe(r.saida).map(normalizar), esperado);
      });
    },
    motivo: ctx => (ctx.executados.some(e => canosDaLinha(e.linha).some(c => c.length >= 3))
      ? 'O cano tem três programas, mas na lista de outro clube a contagem sai diferente: algum pedaço está escrito à mão.'
      : 'Nenhuma linha ligou três programas com |.'),
  },
];

const META_GREP: MetaDoBash[] = [
  {
    id: 'ie3-semana',
    titulo: 'Em erros-da-semana.txt, os ERRO de 14 a 16 de dezembro, de todos os logs',
    passos: [
      'Os três logs estão em logs/. O grep procura em vários arquivos de uma vez e escreve o nome de cada um na frente: grep ERRO logs/*.log.',
      'Para três dias numa busca só, use uma expressão: ^2026-12-1[4-6] casa o começo da linha com 14, 15 ou 16.',
      'Junte as duas coisas: grep -E "^2026-12-1[4-6] [0-9:]+ ERRO" logs/*.log > erros-da-semana.txt.',
    ],
    feita: ctx => mesmoConjunto(linhasDe(lerArquivo(ctx.sis, 'erros-da-semana.txt')).map(semPasta), errosEsperados(ctx.sis)),
    motivo: ctx => {
      const t = linhasDe(lerArquivo(ctx.sis, 'erros-da-semana.txt'));
      if (!t.length) return 'Ainda não há erros-da-semana.txt com linhas.';
      if (t.some(l => / INFO /.test(l))) return 'Entrou uma linha de INFO: a palavra "erro" minúscula também aparece no texto.';
      return `${t.length} linhas, e a semana tem ${errosEsperados(ctx.sis).length}: confira os dias e o nome do arquivo na frente.`;
    },
  },
  {
    id: 'ie3-expressao',
    gesto: true,
    titulo: 'Com uma expressão regular que serve para outra semana de logs',
    passos: [
      'Faça a busca num grep só, com a expressão, e não com três grep de três dias escritos à mão.',
      'A conferência roda o seu grep nos logs de outra semana, com os ERRO em outras linhas.',
    ],
    feita: ctx => {
      const variante = comArquivos(ctx.sis, LOGS_DE_OUTRA_SEMANA);
      const esperado = errosEsperados(variante);
      return ctx.executados.some(e => {
        if (!comandosDaLinha(e.linha).includes('grep') || !/[[\]^$*+?|.]/.test(e.linha.replace(/\*\.log/g, ''))) return false;
        const r = refazer(e, variante);
        const escrito = linhasDe(lerArquivo(r.sistema, 'erros-da-semana.txt')).map(semPasta);
        return mesmoConjunto(escrito, esperado) || mesmoConjunto(linhasDe(r.saida).map(semPasta), esperado);
      });
    },
    motivo: () => 'Nos logs de outra semana a sua busca não acha os mesmos ERRO: o dia ou a palavra estão presos nesta semana.',
  },
  {
    id: 'ie3-contar',
    gesto: true,
    titulo: 'Quantos ERRO cada log tem, numa busca só',
    passos: ['O grep -c conta as linhas que casam, arquivo por arquivo: grep -c ERRO logs/*.log.', 'Cuidado com -i: ele conta também o "erro" minúsculo de uma linha de INFO.'],
    feita: ctx => ctx.executados.some(e => comandosDaLinha(e.linha).includes('grep')
      && mesmoConjunto(linhasDe(e.saida).map(semPasta), contagemDeErrosEsperada(ctx.sis))),
    motivo: () => 'Nenhuma busca escreveu a conta certa de cada log.',
  },
];

const META_REGEX: MetaDoBash[] = [
  {
    id: 'ie4-filtrar',
    titulo: 'Primeiro uso: em invalidos.txt, os contatos com e-mail que não serve',
    passos: [
      'Um e-mail tem nome, arroba, domínio e pelo menos um ponto depois da arroba.',
      'Escreva a expressão do e-mail bom no fim da linha e peça o contrário com -v: grep -Ev ";[a-z.]+@[a-z]+\\.[a-z.]+$" contatos.csv.',
      'O cabeçalho também não casa: tire-o com tail -n +2 antes, e mande para invalidos.txt.',
    ],
    feita: ctx => mesmoConjunto(linhasDe(lerArquivo(ctx.sis, 'invalidos.txt')), invalidosEsperados(lerArquivo(ctx.sis, 'contatos.csv') ?? '')),
    motivo: ctx => {
      const t = linhasDe(lerArquivo(ctx.sis, 'invalidos.txt'));
      if (!t.length) return 'Ainda não há invalidos.txt com linhas.';
      if (t.some(l => l.startsWith('nome;'))) return 'O cabeçalho entrou na lista.';
      return `${t.length} contatos na lista, e não são os de e-mail ruim.`;
    },
  },
  {
    id: 'ie4-transformar',
    titulo: 'Segundo uso: em contatos-arrumados.csv, todo telefone como (61) 99999-0000',
    passos: [
      'O sed -E troca o que casa com a expressão: s/antes/depois/.',
      'Os telefones têm 2 dígitos de área e 9 de número, com ou sem parênteses, espaço e traço. Guarde os pedaços entre parênteses e use \\1, \\2, \\3 na troca.',
      'Algo como sed -E "s/;\\(?([0-9]{2})\\)? ?([0-9]{5})-?([0-9]{4});/;(\\1) \\2-\\3;/" contatos.csv > contatos-arrumados.csv.',
    ],
    feita: ctx => (lerArquivo(ctx.sis, 'contatos-arrumados.csv') ?? '').trimEnd() === contatosArrumados(lerArquivo(ctx.sis, 'contatos.csv') ?? '').trimEnd(),
    motivo: ctx => (lerArquivo(ctx.sis, 'contatos-arrumados.csv') === null ? 'Ainda não há contatos-arrumados.csv.' : 'Algum telefone ainda está fora do formato (61) 99999-0000, ou outra coluna mudou.'),
  },
  {
    id: 'ie4-outra-lista',
    gesto: true,
    titulo: 'As duas expressões servem para os contatos de outro clube',
    passos: ['A conferência roda os seus dois comandos nos contatos de outro clube.', 'Expressão que só acerta esta lista tem um nome ou um número escrito dentro dela.'],
    feita: ctx => {
      const variante = comArquivos(ctx.sis, { 'contatos.csv': CONTATOS_DE_OUTRO_CLUBE });
      const okFiltro = ctx.executados.some(e => {
        if (!comandosDaLinha(e.linha).includes('grep')) return false;
        const r = refazer(e, variante);
        return mesmoConjunto(linhasDe(lerArquivo(r.sistema, 'invalidos.txt')), invalidosEsperados(CONTATOS_DE_OUTRO_CLUBE))
          || mesmoConjunto(linhasDe(r.saida), invalidosEsperados(CONTATOS_DE_OUTRO_CLUBE));
      });
      const okTroca = ctx.executados.some(e => {
        if (!comandosDaLinha(e.linha).includes('sed')) return false;
        const r = refazer(e, variante);
        const alvo = (lerArquivo(r.sistema, 'contatos-arrumados.csv') ?? r.saida).trimEnd();
        return alvo === contatosArrumados(CONTATOS_DE_OUTRO_CLUBE).trimEnd();
      });
      return okFiltro && okTroca;
    },
    motivo: () => 'Nos contatos de outro clube, um dos dois comandos não dá o resultado certo.',
  },
];

/* ── O script ─────────────────────────────────────────────────────────────── */

/** O que a árvore do script tem: parâmetro, condição e laço são o requisito 4.3. */
export function estruturaDoScript(texto: string): { parametro: boolean; condicao: boolean; laco: boolean } {
  let condicao = false, laco = false;
  const andar = (l: Lista) => l.itens.forEach(i => i.ao.pipes.forEach(p => p.cmds.forEach(visitar)));
  const visitar = (c: Cmd) => {
    switch (c.k) {
      case 'if': condicao = true; c.ramos.forEach(r => { andar(r.cond); andar(r.corpo); }); if (c.senao) andar(c.senao); break;
      case 'case': condicao = true; c.itens.forEach(i => andar(i.corpo)); break;
      case 'for': case 'forArit': laco = true; andar(c.corpo); break;
      case 'while': laco = true; andar(c.cond); andar(c.corpo); break;
      case 'grupo': case 'sub': andar(c.corpo); break;
      case 'func': visitar(c.corpo); break;
    }
  };
  try { andar(analisarTudo(texto)); } catch { /* script que não lê não tem estrutura */ }
  const parametro = /\$(\{?[1-9#@*]|\{?#\})/.test(texto.replace(/^#.*$/gm, ''));
  return { parametro, condicao, laco };
}

/** Roda o script por baixo, com argumentos que a pessoa não escolheu. */
export function rodarScript(sis: Sistema, caminho: string, args: string, cwd = CASA): ResultadoDoBash {
  return bashC(sis, cwd, `bash ${caminho} ${args}`.trim(), { limiteDePassos: 100_000 });
}

/** Duas fichas de outro tamanho, para o número escrito à mão não passar. */
function comFichasDeOutroTamanho(sis: Sistema): Sistema {
  return comArquivos(sis, {
    'fichas/lince.csv': 'nome,idade\nOtto,12\nPaula,11\nRita,10\n',
    'fichas/coruja.csv': 'nome,idade\nQuim,13\nSol,12\nVini,10\nXande,13\nUlla,12\nTéo,11\n',
  });
}

const META_SCRIPT: MetaDoBash[] = [
  {
    id: 'ie5-conta',
    titulo: 'bin/resumo.sh diz quantos inscritos tem cada arquivo que receber',
    passos: [
      'Abra o script com editar bin/resumo.sh. O enunciado está no comentário do começo.',
      'Para cada arquivo recebido ("$@"), conte as linhas sem o cabeçalho: tail -n +2 "$f" | wc -l.',
      'Escreva no formato do enunciado — aguia.csv: 5 inscritos — e teste com bash bin/resumo.sh fichas/aguia.csv fichas/onca.csv.',
    ],
    feita: ctx => {
      const sis = comFichasDeOutroTamanho(ctx.sis);
      const r = rodarScript(sis, 'bin/resumo.sh', 'fichas/lince.csv fichas/coruja.csv');
      return r.codigo === 0 && mesmasLinhas(linhasDe(r.saida), ['lince.csv: 3 inscritos', 'coruja.csv: 6 inscritos']);
    },
    motivo: ctx => {
      const r = rodarScript(comFichasDeOutroTamanho(ctx.sis), 'bin/resumo.sh', 'fichas/lince.csv fichas/coruja.csv');
      if (r.erro) return `O script reclamou: ${r.erro.split('\n')[0]}`;
      return 'Com duas fichas de outro clube, o script não escreveu uma linha certa para cada uma.';
    },
  },
  {
    id: 'ie5-sem-nada',
    titulo: 'Sem nenhum arquivo, ele explica o uso no erro e sai com código diferente de zero',
    passos: [
      'No começo, teste quantos argumentos chegaram: if [ $# -eq 0 ]; then ... fi.',
      'Escreva o uso no erro, com >&2, e saia com exit 1.',
    ],
    feita: ctx => {
      const r = rodarScript(ctx.sis, 'bin/resumo.sh', '');
      return r.codigo !== 0 && r.erro.trim() !== '' && r.saida.trim() === '';
    },
    motivo: ctx => {
      const r = rodarScript(ctx.sis, 'bin/resumo.sh', '');
      if (r.codigo === 0) return 'Sem nenhum arquivo, o script sai com 0, que quer dizer "deu certo".';
      if (r.saida.trim()) return 'A explicação saiu na saída comum; ela vai no erro, com >&2.';
      return 'Sem nenhum arquivo, o script não explica o uso.';
    },
  },
  {
    id: 'ie5-falta',
    titulo: 'Um arquivo que não existe é avisado, e os outros continuam sendo contados',
    passos: ['Dentro do laço, teste o arquivo com [ -f "$f" ] antes de contar.', 'Se ele não existir, avise no erro e passe ao próximo com continue.'],
    feita: ctx => {
      const r = rodarScript(ctx.sis, 'bin/resumo.sh', 'fichas/nada.csv fichas/onca.csv');
      return r.erro.includes('nada.csv') && !/No such file/.test(r.erro) && linhasDe(r.saida).includes('onca.csv: 2 inscritos');
    },
    motivo: ctx => {
      const r = rodarScript(ctx.sis, 'bin/resumo.sh', 'fichas/nada.csv fichas/onca.csv');
      if (/No such file/.test(r.erro)) return 'Quem avisou foi o tail, e não o script: teste o arquivo antes de contar.';
      if (!linhasDe(r.saida).includes('onca.csv: 2 inscritos')) return 'Depois do arquivo que falta, o script parou de contar os outros.';
      return 'O arquivo que falta não foi avisado pelo nome.';
    },
  },
  {
    id: 'ie5-estrutura',
    titulo: 'O script usa parâmetro, condição e laço',
    passos: ['Parâmetro é $1, $@ ou $#; condição é um if (ou case); laço é um for ou while.'],
    feita: ctx => {
      const e = estruturaDoScript(lerArquivo(ctx.sis, 'bin/resumo.sh') ?? '');
      return e.parametro && e.condicao && e.laco;
    },
    motivo: ctx => {
      const e = estruturaDoScript(lerArquivo(ctx.sis, 'bin/resumo.sh') ?? '');
      const falta = [!e.parametro && 'parâmetro', !e.condicao && 'condição', !e.laco && 'laço'].filter(Boolean);
      return falta.length ? `Falta ${falta.join(' e ')}.` : undefined;
    },
  },
];

/* ── A permissão ──────────────────────────────────────────────────────────── */

const modoDe = (sis: Sistema, rel: string) => acharSh(sis.disco, `${CASA}/${rel}`)?.modo ?? 0;
const ehResumo = (linha: string) => /(^|\s|;|&&)(\.\/bin\/resumo\.sh|~\/bin\/resumo\.sh|\/home\/desbravador\/bin\/resumo\.sh|bin\/resumo\.sh)(\s|$)/.test(linha) && !/\bbash\s/.test(linha);

const META_PERMISSAO: MetaDoBash[] = [
  {
    id: 'ie6-negado',
    gesto: true,
    titulo: 'Ver o sistema recusar o script sem permissão de execução',
    passos: ['Rode ./bin/resumo.sh fichas/aguia.csv, e leia o que o bash responde.', 'Depois rode ls -l bin: o primeiro bloco de letras diz quem pode ler (r), escrever (w) e executar (x).'],
    feita: ctx => ctx.executados.some(e => ehResumo(e.linha) && /Permission denied/.test(e.erro)),
  },
  {
    id: 'ie6-executavel',
    titulo: 'Dar ao dono a permissão de executar o script, sem deixar qualquer um mudá-lo',
    passos: ['Rode chmod u+x bin/resumo.sh, ou chmod 755 bin/resumo.sh.', 'O 777 também roda, e deixa qualquer conta do computador escrever no seu script.'],
    feita: ctx => (modoDe(ctx.sis, 'bin/resumo.sh') & 0o100) !== 0 && (modoDe(ctx.sis, 'bin/resumo.sh') & 0o022) === 0,
    motivo: ctx => ((modoDe(ctx.sis, 'bin/resumo.sh') & 0o022) !== 0
      ? 'O script roda, mas qualquer pessoa do grupo ou de fora pode escrever nele: tire o w de g e de o.'
      : 'O script ainda não tem o x do dono.'),
  },
  {
    id: 'ie6-rodou',
    gesto: true,
    titulo: 'Rodar o script pelo caminho, sem escrever bash na frente',
    passos: ['Rode ./bin/resumo.sh fichas/*.csv. O ./ diz onde ele está; sem ele, o bash procura só nas pastas do PATH.'],
    feita: ctx => ctx.executados.some(e => ehResumo(e.linha) && e.codigo === 0 && /inscritos/.test(e.saida)),
  },
  {
    id: 'ie6-senhas',
    titulo: 'Deixar senhas.txt só para você ler',
    passos: ['ls -l senhas.txt mostra -rw-r--r--: o grupo e os outros podem ler.', 'Rode chmod 600 senhas.txt: leitura e escrita para o dono, nada para mais ninguém.'],
    feita: ctx => (modoDe(ctx.sis, 'senhas.txt') & 0o077) === 0 && (modoDe(ctx.sis, 'senhas.txt') & 0o400) !== 0,
    motivo: ctx => ((modoDe(ctx.sis, 'senhas.txt') & 0o400) === 0 ? 'Nem você consegue ler o arquivo agora: devolva o r do dono.' : 'O grupo ou os outros ainda podem ler senhas.txt.'),
  },
];

/* ── O cron ───────────────────────────────────────────────────────────────── */

/** A próxima segunda-feira depois de agora, às 7h. */
const SEGUNDA_SETE = horaDe(2026, 12, 21, 7, 0);

function linhasDoCrontab(sis: Sistema): string[][] {
  return (sis.crontab ?? '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && !/^[A-Za-z_]+\s*=/.test(l))
    .map(l => l.split(/\s+/)).filter(c => c.length >= 6 && !c[0].startsWith('@'));
}

const chamaResumo = (c: string[]) => c.slice(5).join(' ').includes('resumo.sh');

const META_CRON: MetaDoBash[] = [
  {
    id: 'ie7-instalado',
    titulo: 'Instalar um crontab com uma linha que roda o resumo',
    passos: [
      'Escreva a linha num arquivo: editar agenda.txt. Cinco campos de tempo — minuto, hora, dia, mês, dia da semana — e o comando.',
      'Instale com crontab agenda.txt e confira com crontab -l.',
    ],
    feita: ctx => linhasDoCrontab(ctx.sis).some(chamaResumo),
    motivo: ctx => (ctx.sis.crontab === null ? 'Ainda não há crontab instalado.' : 'O crontab instalado não tem linha que chame o resumo.sh.'),
  },
  {
    id: 'ie7-segunda',
    titulo: 'Marcado para toda segunda-feira às 7h, e só então',
    passos: ['Minuto 0, hora 7, qualquer dia, qualquer mês, dia da semana 1: 0 7 * * 1.', 'Domingo é 0 (e também 7), segunda é 1.'],
    feita: ctx => linhasDoCrontab(ctx.sis).some(c => chamaResumo(c)
      && minutoCasa(c.slice(0, 5), SEGUNDA_SETE) && minutoCasa(c.slice(0, 5), SEGUNDA_SETE + 7 * 86400)
      && !minutoCasa(c.slice(0, 5), SEGUNDA_SETE + 3600) && !minutoCasa(c.slice(0, 5), SEGUNDA_SETE + 86400)
      && !minutoCasa(c.slice(0, 5), SEGUNDA_SETE + 60)),
    motivo: () => 'A linha do resumo não roda exatamente às 7h00 de segunda, ou roda também em outra hora ou outro dia.',
  },
  {
    id: 'ie7-rodou',
    gesto: true,
    titulo: 'Passar o tempo e ver o cron rodar o resumo sem erro',
    passos: [
      'Use o botão Passar uma semana, em cima do terminal. O cron roda o que estiver marcado.',
      'O cron começa na sua casa, com o PATH curto: o script só é achado pelo caminho — /home/desbravador/bin/resumo.sh, ou bin/resumo.sh a partir da casa.',
      'Se nada aconteceu, olhe o Correio: a saída que ninguém redirecionou vai para lá.',
    ],
    feita: ctx => ctx.cron.some(e => e.comando.includes('resumo.sh') && e.codigo === 0 && e.erro === ''),
    motivo: ctx => {
      const ex = ctx.cron.filter(e => e.comando.includes('resumo.sh'));
      if (!ex.length) return 'O cron ainda não rodou o resumo: passe o tempo até depois de segunda às 7h.';
      return `O cron rodou, e reclamou: ${ex[ex.length - 1].erro.split('\n')[0] || `código ${ex[ex.length - 1].codigo}`}`;
    },
  },
  {
    id: 'ie7-arquivo',
    titulo: 'A saída do resumo foi para ~/resumos.txt, e não para o correio',
    passos: ['No fim da linha do crontab, acrescente >> /home/desbravador/resumos.txt 2>&1.', 'Sem isso, o que o script escreve vira correio, e ninguém lê.'],
    feita: ctx => /aguia\.csv: 5 inscritos/.test(lerArquivo(ctx.sis, 'resumos.txt') ?? '')
      && ctx.cron.some(e => e.comando.includes('resumo.sh') && e.codigo === 0 && e.saida === '' && e.erro === ''),
    motivo: ctx => (ctx.sis.correio.some(c => c.includes('resumo.sh'))
      ? 'A saída do resumo foi para o correio: redirecione para o arquivo.'
      : 'O resumos.txt ainda não tem o resumo das fichas.'),
  },
];

/* ── O backup ─────────────────────────────────────────────────────────────── */

export const DIA = 86400;

/** Roda o backup dez dias seguidos, às 2h, num computador separado: é como se confere a rotação. */
const DEZ_DIAS = new Map<string, { sis: Sistema; codigos: number[] }>();

export function dezDiasDeBackup(sis: Sistema): { sis: Sistema; codigos: number[] } {
  /* Três tarefas pedem os mesmos dez dias, e a tela confere a cada tecla: guarda-se pelo script e pelas fichas. */
  const script = acharSh(sis.disco, `${CASA}/bin/backup.sh`);
  const chave = JSON.stringify([script?.conteudo, script?.modo, acharSh(sis.disco, `${CASA}/fichas`), acharSh(sis.disco, `${CASA}/backups`)]);
  const guardado = DEZ_DIAS.get(chave);
  if (guardado) return guardado;
  const r = dezDiasSemGuardar(sis);
  if (DEZ_DIAS.size > 50) DEZ_DIAS.clear();
  DEZ_DIAS.set(chave, r);
  return r;
}

function dezDiasSemGuardar(sis: Sistema): { sis: Sistema; codigos: number[] } {
  let s = clonarSistema(sis);
  const codigos: number[] = [];
  for (let d = 1; d <= 10; d++) {
    s = { ...s, agora: horaDe(2026, 12, 20 + d, 2, 0) };
    const r = bashC(s, CASA, '/home/desbravador/bin/backup.sh', { limiteDePassos: 100_000 });
    codigos.push(r.codigo);
    s = r.sistema;
  }
  return { sis: s, codigos };
}

function backupsEm(sis: Sistema): string[] {
  return Object.keys(acharSh(sis.disco, `${CASA}/backups`)?.filhos ?? {}).filter(n => /^fichas-\d{4}-\d{2}-\d{2}$/.test(n)).sort();
}

const hojeDo = (sis: Sistema) => formatarData(sis.agora, '%Y-%m-%d');

function rodarBackup(sis: Sistema, args = ''): ResultadoDoBash {
  return bashC(sis, CASA, `/home/desbravador/bin/backup.sh ${args}`.trim(), { limiteDePassos: 100_000 });
}

const META_BACKUP: MetaDoBash[] = [
  {
    id: 'ie8-copia',
    titulo: 'bin/backup.sh copia as fichas para ~/backups/fichas-AAAA-MM-DD, com a data de hoje',
    passos: [
      'A data no formato do nome sai de date +%F. Guarde numa variável: hoje=$(date +%F).',
      'Crie a pasta com mkdir -p ~/backups e copie com cp -r ~/fichas ~/backups/fichas-$hoje.',
      'Lembre do chmod u+x, e teste com ./bin/backup.sh.',
    ],
    feita: ctx => {
      const r = rodarBackup(ctx.sis);
      const pasta = acharSh(r.sistema.disco, `${CASA}/backups/fichas-${hojeDo(ctx.sis)}`);
      return r.codigo === 0 && !!pasta?.filhos?.['aguia.csv'] && !!pasta.filhos['tucano.csv'];
    },
    motivo: ctx => {
      const r = rodarBackup(ctx.sis);
      if (r.codigo !== 0) return `O backup reclamou: ${r.erro.split('\n')[0] || `código ${r.codigo}`}`;
      return `Depois de rodar, não há ~/backups/fichas-${hojeDo(ctx.sis)} com as fichas dentro.`;
    },
  },
  {
    id: 'ie8-mesmo-dia',
    titulo: 'Rodar duas vezes no mesmo dia não deixa uma cópia dentro da outra',
    passos: [
      'Na segunda vez, a pasta do dia já existe, e o cp -r põe as fichas dentro dela: fica backups/fichas-…/fichas.',
      'Apague a cópia de hoje antes de copiar (rm -rf), ou copie o conteúdo: cp -r ~/fichas/. destino.',
    ],
    feita: ctx => {
      const r1 = rodarBackup(ctx.sis);
      const r2 = rodarBackup(r1.sistema);
      const pasta = acharSh(r2.sistema.disco, `${CASA}/backups/fichas-${hojeDo(ctx.sis)}`);
      return r2.codigo === 0 && !!pasta?.filhos?.['aguia.csv'] && !pasta.filhos.fichas;
    },
    motivo: () => 'Rodando duas vezes hoje, a segunda põe uma pasta fichas dentro da cópia de hoje.',
  },
  {
    id: 'ie8-sete',
    titulo: 'Depois de dez dias, ficam só as sete cópias mais novas',
    passos: [
      'Os nomes com a data em ano-mês-dia se ordenam sozinhos: ls -1 ~/backups | grep fichas- | sort.',
      'Tudo menos as sete últimas é head -n -7. Leia cada nome com while read, e apague com rm -r.',
      'A conferência roda o seu script dez dias seguidos, às 2h.',
    ],
    feita: ctx => {
      const { sis } = dezDiasDeBackup(ctx.sis);
      const esperadas = Array.from({ length: 7 }, (_x, k) => `fichas-2026-12-${String(24 + k).padStart(2, '0')}`);
      return mesmasLinhas(backupsEm(sis), esperadas);
    },
    motivo: ctx => {
      const n = backupsEm(dezDiasDeBackup(ctx.sis).sis).length;
      return `Depois de dez dias ficaram ${n} cópias, e não as sete mais novas.`;
    },
  },
  {
    id: 'ie8-log',
    titulo: 'Cada vez, uma linha com a data em ~/backups/backup.log',
    passos: ['No fim do script, acrescente uma linha: echo "$hoje cópia feita" >> ~/backups/backup.log.', 'Com >>, e não com >: o log guarda todas as noites.'],
    feita: ctx => {
      const { sis } = dezDiasDeBackup(ctx.sis);
      const log = linhasDe(lerArquivo(sis, 'backups/backup.log'));
      return log.length >= 10 && ['2026-12-21', '2026-12-30'].every(d => log.some(l => l.includes(d)));
    },
    motivo: () => 'Em dez dias de backup, o log não guardou uma linha com a data de cada dia.',
  },
  {
    id: 'ie8-ajuda',
    titulo: 'backup.sh --help explica o uso e não faz cópia nenhuma',
    passos: [
      'No começo, teste o primeiro argumento: if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then ... fi.',
      'Escreva o que o script faz e como se usa, começando por "Uso:", e saia com exit 0.',
    ],
    feita: ctx => {
      const r = rodarBackup(ctx.sis, '--help');
      return r.codigo === 0 && /Uso:/.test(r.saida) && backupsEm(r.sistema).length === backupsEm(ctx.sis).length;
    },
    motivo: ctx => {
      const r = rodarBackup(ctx.sis, '--help');
      if (backupsEm(r.sistema).length !== backupsEm(ctx.sis).length) return 'Com --help o script fez uma cópia: ele tem de explicar e sair.';
      return 'Com --help o script não escreve uma explicação começando por "Uso:".';
    },
  },
  {
    id: 'ie8-agendado',
    titulo: 'Agendado para toda noite, e rodando sozinho',
    passos: [
      'Instale no crontab uma linha diária com o caminho inteiro: 0 2 * * * /home/desbravador/bin/backup.sh.',
      'Passe uma semana e confira ls ~/backups e cat ~/backups/backup.log.',
    ],
    feita: ctx => linhasDoCrontab(ctx.sis).some(c => c.slice(5).join(' ').includes('backup.sh')
      && Array.from({ length: 7 }, (_x, k) => k).every(d => Array.from({ length: 24 * 60 }, (_y, m) => horaDe(2026, 12, 21 + d, 0, 0) + m * 60).some(t => minutoCasa(c.slice(0, 5), t))))
      && ctx.cron.filter(e => e.comando.includes('backup.sh') && e.codigo === 0).length >= 2,
    motivo: ctx => {
      if (!linhasDoCrontab(ctx.sis).some(c => c.slice(5).join(' ').includes('backup.sh'))) return 'O crontab não tem linha que chame o backup.sh.';
      const ex = ctx.cron.filter(e => e.comando.includes('backup.sh'));
      if (ex.length < 2) return 'O cron ainda não rodou o backup em duas noites: passe o tempo.';
      return `O cron rodou o backup, e reclamou: ${ex[ex.length - 1].erro.split('\n')[0] || `código ${ex[ex.length - 1].codigo}`}`;
    },
  },
];

/* ── Os estados de partida ────────────────────────────────────────────────── */

const scriptSh = (conteudo: string, modo = 0o644): NoSh => arquivoSh(conteudo, AGORA_DO_CLUBE - 3600, modo);

export const ENUNCIADO_DO_RESUMO = `#!/bin/bash
# resumo.sh — quantos inscritos tem cada ficha.
#
# Uso: resumo.sh arquivo.csv [mais arquivos...]
#
# Para cada arquivo, escreva uma linha assim:
#   aguia.csv: 5 inscritos
# (o nome sem a pasta, e as linhas sem contar o cabeçalho).
#
# Sem nenhum arquivo, explique o uso no erro e saia com 1.
# Um arquivo que não existe: avise no erro e continue com os outros.
`;

export const ENUNCIADO_DO_BACKUP = `#!/bin/bash
# backup.sh — a cópia de segurança das fichas, uma por dia.
#
# O que ele tem de fazer, toda noite:
#   - copiar ~/fichas para ~/backups/fichas-AAAA-MM-DD, com a data de hoje;
#   - guardar só as sete cópias mais novas, apagando as mais velhas;
#   - escrever uma linha com a data em ~/backups/backup.log.
#
# E com --help (ou -h), explicar o uso e não fazer cópia nenhuma.
`;

function comArquivosNaCasa(sis: Sistema, arquivos: Record<string, NoSh>): Sistema {
  for (const [rel, no] of Object.entries(arquivos)) porNo(sis, `${CASA}/${rel}`, no);
  return sis;
}

export const LICOES_DA_CC_IE001: Record<LicaoDaCcIe001, DefinicaoDaLicaoBash> = {
  redirecionar: { inicial: () => computadorDoClube(), relogio: false, metas: META_REDIRECIONAR },
  cano: { inicial: () => computadorDoClube(), relogio: false, metas: META_CANO },
  grep: { inicial: () => computadorDoClube(), relogio: false, metas: META_GREP },
  regex: { inicial: () => computadorDoClube(), relogio: false, metas: META_REGEX },
  script: { inicial: () => comArquivosNaCasa(computadorDoClube(), { 'bin/resumo.sh': scriptSh(ENUNCIADO_DO_RESUMO) }), relogio: false, metas: META_SCRIPT },
  /* O módulo 6 recebe o script do 5 pronto e sem o x: é a lição dele. */
  permissao: { inicial: () => comArquivosNaCasa(computadorDoClube(), { 'bin/resumo.sh': scriptSh(RESUMO_DE_REFERENCIA) }), relogio: false, metas: META_PERMISSAO },
  cron: { inicial: () => comArquivosNaCasa(computadorDoClube(), { 'bin/resumo.sh': scriptSh(RESUMO_DE_REFERENCIA, 0o755) }), relogio: true, metas: META_CRON },
  backup: {
    inicial: () => comArquivosNaCasa(computadorDoClube(), { 'bin/resumo.sh': scriptSh(RESUMO_DE_REFERENCIA, 0o755), 'bin/backup.sh': scriptSh(ENUNCIADO_DO_BACKUP) }),
    relogio: true,
    metas: META_BACKUP,
  },
};

export function metasDaLicaoBash(licao: LicaoDaCcIe001, ids?: string[]): MetaDoBash[] {
  const todas = LICOES_DA_CC_IE001[licao].metas;
  return ids ? todas.filter(m => ids.includes(m.id)) : todas;
}

export { passarTempo };
