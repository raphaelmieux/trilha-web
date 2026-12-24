import { describe, it, expect, beforeAll } from 'vitest';
import { createRequire } from 'node:module';
import { VEREDAS } from './veredas';
import { preparoDaAnalise, ANALISADOR, type SaidaDaAnalise } from '../labs/pythonAnalise';
import { validarPython } from '../lib/pythonValidator';
import { classificacaoInicial, type Classificacao } from '../labs/falhasDePython';
import { preambuloDoProjeto, PASTA_DO_PROJETO } from '../labs/projetoDePython';
import { programaQueCriaOArquivo, programaQueLeOArquivo, type EstadoDoBanco } from '../labs/sqlite';
import type { LicaoDeVereda } from './veredas';
import { LABORATORIOS_DE_PYTHON_DAS_TRILHAS } from '../labs/programaParaOClube';
import {
  BANCO_DO_CRUD, BANCO_DO_ESQUELETO, ENTRADA_VALIDADA, PRINCIPAL_DO_CRUD, PRINCIPAL_DO_ESQUELETO,
  PRINCIPAL_FINAL, PRINCIPAL_VALIDADO,
} from '../labs/almoxarifado';

/*
  Os laboratórios de Python, conferidos rodando.

  ── Por que a trava de sempre não basta aqui ─────────────────────────────
  `veredas.test.ts` confere que o modelo abre sem verificação verde, e o faz sem
  execução nenhuma — porque em HTML e em CSS não há execução: o validador lê o
  texto. Em Python metade das verificações só responde depois de rodar, então
  aquela trava aprova qualquer modelo, inclusive um que estivesse pronto.

  ── E a pergunta que ninguém tinha feito ─────────────────────────────────
  Um laboratório impossível é pior do que um que abre resolvido: a pessoa faz
  tudo certo, a lista continua vermelha, e não há nada na tela que explique.
  Uma saída esperada com um espaço a mais, um enunciado que pede o que a
  verificação não aceita — nada disso estoura em lugar nenhum.

  Por isso cada laboratório tem aqui a solução de referência, e ela precisa
  deixar a lista inteira verde. É a mesma ideia do jogo de verdade que passa nas
  dez verificações da CC001, do outro lado da estante.
*/

interface Py {
  runPython: (c: string) => unknown;
  setStdin: (o: { stdin: () => string }) => void;
  setStdout: (o: { batched: (t: string) => void }) => void;
  setStderr: (o: { batched: (t: string) => void }) => void;
}

let py: Py;

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  const dir = require.resolve('pyodide/package.json').replace(/package\.json$/, '');
  const { loadPyodide } = await import(`${dir}pyodide.mjs`);
  py = await loadPyodide({ indexURL: dir }) as Py;
}, 120000);

/**
 * O mesmo par que o laboratório faz: analisar primeiro, depois executar.
 *
 * `escritos` é o que a pessoa digitou nos outros arquivos-fonte — no programa
 * em partes do requisito 8, o segundo arquivo chega vazio e é ela quem o
 * escreve. Sem esse parâmetro a solução de referência seria conferida contra
 * um caixa.py em branco, e a trava reprovaria a resposta certa.
 */
function conferir(
  licao: Extract<LicaoDeVereda, { tipo: 'laboratorio' }>,
  codigo: string,
  classificacao: Classificacao,
  escritos: Record<string, string> = {},
) {
  /* O disco como a tela o monta: o dado da lição vem do modelo, e o que é
     editável vem do que a pessoa escreveu. */
  const naPasta = Object.fromEntries((licao.arquivosDoProjeto ?? []).map(a =>
    [a.nome, a.editavel ? escritos[a.nome] ?? a.modelo : a.modelo]));

  py.runPython(preparoDaAnalise(
    codigo,
    licao.arquivo,
    Object.fromEntries(Object.entries(naPasta).filter(([nome]) => nome.endsWith('.py'))),
  ));
  const analise = JSON.parse(py.runPython(ANALISADOR) as string) as SaidaDaAnalise;

  let saida = '';
  let erro: string | null = null;
  let banco: EstadoDoBanco | null | undefined;
  if (!analise.ok) {
    /* Sem árvore não há o que rodar: o Python recusaria com o mesmo erro. */
    erro = analise.erro.msg;
  } else {
    const entrada = licao.entradaPadrao ?? [];
    let i = 0;
    py.setStdin({ stdin: () => (i < entrada.length ? entrada[i++] : '') });
    py.setStdout({ batched: t => { saida += `${t}\n`; } });
    py.setStderr({ batched: t => { saida += `${t}\n`; } });
    try {
      /*
        A pasta do projeto, do mesmo jeito que o worker a prepara.

        Sem isto, o laboratório que lê um arquivo reprovaria aqui com
        FileNotFoundError e passaria no navegador — uma trava dizendo o
        contrário do que o desbravador vê é pior do que trava nenhuma. É
        também o que garante que o disco comece igual a cada solução
        conferida: uma instância só do Pyodide serve a todas.
      */
      if (Object.keys(naPasta).length || licao.banco) py.runPython(preambuloDoProjeto(naPasta));
      /* O banco do módulo 9 da CC005, gravado como o worker o grava e lido
         depois por uma conexão nova — é essa leitura que separa quem fez
         commit de quem não fez. */
      if (licao.banco) py.runPython(programaQueCriaOArquivo(`${PASTA_DO_PROJETO}/${licao.banco.arquivo}`, licao.banco.semente));
      py.runPython(codigo);
    } catch (e) {
      erro = String((e as Error)?.message ?? e);
    }
    if (licao.banco) {
      banco = JSON.parse(py.runPython(programaQueLeOArquivo(`${PASTA_DO_PROJETO}/${licao.banco.arquivo}`)) as string);
    }
  }

  return validarPython({
    codigo,
    achados: analise.ok ? analise.achados : {},
    erroDeAnalise: analise.ok ? null : analise.erro.msg,
    execucao: { saida, erro, semFim: false, banco },
    saidaEsperada: licao.saidaEsperada,
    falhas: licao.falhas,
    classificacao,
    registroEsperado: licao.registroEsperado,
    saidaContem: licao.saidaContem,
    bancoEsperado: licao.bancoEsperado,
  }, licao.verificacoes);
}

/*
  Toda vereda com laboratório de Python, e não uma lista escrita à mão.

  Estava fixa em CC002, que era a única que havia. A CC004 chegou e não entraria
  — e uma omissão dessas não reprova nada: a build segue verde conferindo os
  laboratórios velhos, que é a pior forma de falhar, porque é indistinguível de
  estar tudo certo. É a mesma correção que `index.test.ts` já fez quando a AP043
  abriu fora do `describe.each`.
*/
const laboratorios = () => [
  ...VEREDAS
    .flatMap(v => (v.modulos ?? []).flatMap(m => m.licoes).map(l => [v.code, l] as const))
    .filter((par): par is [string, Extract<LicaoDeVereda, { tipo: 'laboratorio' }>] =>
      par[1].tipo === 'laboratorio' && par[1].linguagem === 'python'),
  /* E os das trilhas, que usam a mesma tela: a AP052 é a primeira. Escritos
     num registro, e não tirados do currículo da trilha, porque a lição de
     trilha diz só o tipo — o que o laboratório cobra mora no laboratório. */
  ...Object.values(LABORATORIOS_DE_PYTHON_DAS_TRILHAS)
    .map(l => [l.id.split('.')[0], l] as const),
];

/*
  As soluções de referência: um programa por laboratório, escrito como quem
  acabou de ler a lição escreveria. Elas moram no teste, e não no currículo —
  gabarito no currículo é gabarito a um import de distância da tela.
*/
const SOLUCOES: Record<string, string> = {
  /* O placar da gincana da AP052: soma as provas, aguenta o "doze" e diz quem
     ganhou, com a campeã saindo de uma função que só devolve. */
  'AP052/AP052.6-L2': `placar = {}

def campea(placar):
    melhor = ""
    maior = -1
    for unidade in placar:
        if placar[unidade] > maior:
            melhor = unidade
            maior = placar[unidade]
    return melhor

while True:
    unidade = input("Unidade: ")
    if unidade == "":
        break
    try:
        pontos = int(input("Pontos: "))
    except ValueError:
        print("Pontos inválidos: digite um número.")
        continue
    placar[unidade] = placar.get(unidade, 0) + pontos

print("Placar da gincana")
for unidade in placar:
    print(unidade, placar[unidade])

vencedora = campea(placar)
print("Campeã:", vencedora, "com", placar[vencedora], "pontos")
`,

  'CC002/m2-lab': `nome = "Ana"
idade = 12
altura = 1.58
inscrito = True

print("Nome:", nome)
print("Idade:", idade)
print("Altura:", altura)
print("Inscrito:", inscrito)
`,

  'CC002/m3-lab': `nome = input("Seu nome: ")
idade = int(input("Sua idade: "))

print("Olá,", nome)
print("Ano que vem você faz", idade + 1)
`,

  'CC002/m4-lab': `arrecadado = 480
gasto = 375
desbravadores = 12

sobrou = arrecadado - gasto
por_desbravador = sobrou / desbravadores

print("Sobrou:", sobrou)
print("Por desbravador:", por_desbravador)
print("Fechou no azul?", sobrou > 0)
`,

  'CC002/m5-lab': `nota = 7

if nota >= 9:
    print("excelente")
elif nota >= 6:
    print("bom")
else:
    print("a recuperar")
`,

  'CC002/m6-lab': `for desbravador in range(4):
    print("Presente!")

total = 0
contribuicoes = 0

while total < 100:
    total = total + 25
    contribuicoes = contribuicoes + 1

print("Foram", contribuicoes, "contribuicoes")
`,

  'CC002/m7-lab': `notas = [8, 6, 10]
soma = 0

for n in notas:
    soma = soma + n

print("Soma:", soma)

media = soma / len(notas)
print("Media:", media)

if media >= 9:
    print("Conceito: excelente")
elif media >= 6:
    print("Conceito: bom")
else:
    print("Conceito: a recuperar")
`,

  /* Quarenta linhas de programa, com entrada e saída — como o requisito 7 pede.
     A entrada vem do campo ao lado, e por isso ela é declarada abaixo. */
  'CC002/m8-lab': `# Caixa do acampamento da unidade Falcão
nome_da_unidade = "Falcão"
valor_da_diaria = 45.0
dias = 3
caixa = 0.0
inscritos = 0
pendentes = 0

print("Caixa do acampamento -", nome_da_unidade)
print("Diária:", valor_da_diaria, "por", dias, "dias")

quantos = int(input("Quantos desbravadores? "))

for numero in range(quantos):
    pago = float(input("Quanto já foi pago? "))
    total_devido = valor_da_diaria * dias
    caixa = caixa + pago
    if pago >= total_devido:
        print("Desbravador", numero + 1, "- inscrito")
        inscritos = inscritos + 1
    elif pago > 0:
        print("Desbravador", numero + 1, "- falta", total_devido - pago)
        pendentes = pendentes + 1
    else:
        print("Desbravador", numero + 1, "- nao pagou nada")
        pendentes = pendentes + 1

esperado = valor_da_diaria * dias * quantos
falta = esperado - caixa

print("Arrecadado:", caixa)
print("Esperado:", esperado)
print("Inscritos:", inscritos)
print("Pendentes:", pendentes)

lembretes = 0
while lembretes < pendentes:
    lembretes = lembretes + 1
    print("Lembrete", lembretes, "enviado")

media_paga = caixa / quantos
print("Media paga por desbravador:", media_paga)

if falta <= 0:
    print("A unidade fechou o caixa")
elif falta < valor_da_diaria:
    print("Falta menos de uma diaria:", falta)
else:
    print("Ainda faltam", falta)

print("Fim do relatorio da unidade", nome_da_unidade)
`,

  /* Uma função só, com os três itens do requisito 4 dentro dela: recebe e
     devolve, tem um parâmetro com padrão, e é chamada de três pontos. */
  'CC004/m1-lab': `def ficha(nome, unidade, saudacao="Boa noite"):
    return saudacao + ", " + nome + " - unidade " + unidade

print(ficha("Ana", "Falcão"))
print(ficha("Tiago", "Pantera"))
print(ficha("Bia", "Águia", "Bom dia"))
`,

  /* Cada coleção no trabalho em que ela é a certa. Os dois primeiros números
     saem dos mesmos nomes: o que os separa é a coleção escolhida. */
  'CC004/m2-lab': `chamada = ["Ana", "Tiago", "Ana", "Bia", "Tiago"]
acampamento = ("Serra Azul", 2026)
ficha = {"nome": "Ana", "unidade": "Falcão"}
presentes = set(chamada)

print("Anotados:", len(chamada))
print("Pessoas diferentes:", len(presentes))
print("Acampamento: " + acampamento[0] + ", " + str(acampamento[1]))
print(ficha["nome"], "é da unidade", ficha["unidade"])
`,

  /* O csv lê o nome com vírgula dentro sem deslocar nada; o int() é o que faz
     a média ser média. As duas armadilhas do módulo 4 numa solução só. */
  'CC004/m4-lab': `import csv, json

inscritos = []
with open("inscritos.csv", encoding="utf-8", newline="") as arquivo:
    for linha in csv.DictReader(arquivo):
        inscritos.append(linha)

por_unidade = {}
soma = 0
for inscrito in inscritos:
    unidade = inscrito["unidade"]
    por_unidade[unidade] = por_unidade.get(unidade, 0) + 1
    soma = soma + int(inscrito["idade"])

resumo = {
    "total": len(inscritos),
    "por_unidade": por_unidade,
    "idade_media": soma / len(inscritos),
}

with open("resumo.json", "w", encoding="utf-8") as arquivo:
    json.dump(resumo, arquivo, ensure_ascii=False, indent=2)

with open("resumo.json", encoding="utf-8") as arquivo:
    lido = json.load(arquivo)

print("Total:", lido["total"])
for unidade in sorted(lido["por_unidade"]):
    print(unidade + ":", lido["por_unidade"][unidade])
print("Idade média:", lido["idade_media"])
`,

  /* O try apanha o que nem vira número; o if apanha o que vira e não vale. E o
     laço é o que transforma os dois em segunda chance, em vez de em fim. */
  'CC004/m5-lab': `def pedir_idade(quem):
    while True:
        try:
            idade = int(input(quem + ", quantos anos? "))
        except ValueError:
            print("Isso não é um número. Tente de novo.")
            continue
        if idade < 0:
            print("Idade não é negativa. Tente de novo.")
            continue
        return idade

primeira = pedir_idade("Ana")
segunda = pedir_idade("Tiago")
print("Soma das idades:", primeira + segunda)
`,

  /* O programa que se executa: importa do caixa e usa `situacao` num segundo
     ponto, para contar quem ainda não está inscrito. */
  'CC004/m7-lab': `from caixa import ler, resumir, situacao

inscritos = ler("inscritos.csv")

for linha in resumir(inscritos):
    print(linha)

faltando = 0
for inscrito in inscritos:
    if situacao(int(inscrito["pago"])) != "inscrito":
        faltando = faltando + 1

print("Ainda faltam:", faltando)
`,

  /* Ler o que chegou, gravar o resultado, e reler para conferir. O `if nome:`
     e o `.strip()` não são zelo: o unidades.txt vem com espaço sobrando numa
     linha e uma linha em branco no meio, como arquivo de verdade vem. */
  'CC004/m3-lab': `unidades = []
with open("unidades.txt", encoding="utf-8") as arquivo:
    for linha in arquivo:
        nome = linha.strip()
        if nome:
            unidades.append(nome)

with open("presenca.txt", "w", encoding="utf-8") as arquivo:
    for nome in unidades:
        arquivo.write("Unidade: " + nome + "\\n")

with open("presenca.txt", encoding="utf-8") as arquivo:
    for linha in arquivo:
        print(linha.strip())
`,

  /* O cadastro do Pedro: a consulta do Falcão, o INSERT com ? e o commit. O
     apóstrofo do nome é o que separa este programa do que cola o texto. */
  'CC005/m9-lab': `import sqlite3

conexao = sqlite3.connect("clube.db")

for (nome,) in conexao.execute("SELECT nome FROM membros WHERE unidade_id = ? ORDER BY nome", (1,)).fetchall():
    print(nome)

conexao.execute(
    "INSERT INTO membros (nome, idade, unidade_id) VALUES (?, ?, ?)",
    ("Pedro D'Ávila", 11, 6),
)
conexao.commit()
conexao.close()
`,
  /* A CC006 escreve um programa só, em quatro etapas, e a referência de uma
     é o modelo da seguinte: as versões moram em almoxarifado.ts. */
  'CC006/m2-lab': PRINCIPAL_DO_ESQUELETO,
  'CC006/m3-lab': PRINCIPAL_DO_CRUD,
  'CC006/m4-lab': PRINCIPAL_VALIDADO,
  'CC006/m5-lab': PRINCIPAL_FINAL,
};

/*
  O que a solução de referência escreve nos OUTROS arquivos-fonte.

  O programa em partes da CC004 e os quatro laboratórios do almoxarifado da
  CC006 têm: nos demais, o que vem ao lado é dado para ler, e o modelo dele
  já é o conteúdo final.
*/
const FONTES_DA_SOLUCAO: Record<string, Record<string, string>> = {
  'CC006/m2-lab': { 'banco.py': BANCO_DO_ESQUELETO },
  'CC006/m3-lab': { 'banco.py': BANCO_DO_CRUD },
  'CC006/m4-lab': { 'banco.py': BANCO_DO_CRUD, 'entrada.py': ENTRADA_VALIDADA },
  'CC006/m5-lab': { 'banco.py': BANCO_DO_CRUD, 'entrada.py': ENTRADA_VALIDADA },
  'CC004/m7-lab': {
    'caixa.py': `import csv

DIARIA = 45
DIAS = 3


def ler(caminho):
    with open(caminho, encoding="utf-8", newline="") as arquivo:
        return [linha for linha in csv.DictReader(arquivo)]


def situacao(pago):
    devido = DIARIA * DIAS
    if pago >= devido:
        return "inscrito"
    if pago > 0:
        return "falta " + str(devido - pago)
    return "não pagou"


def resumir(inscritos):
    linhas = []
    for inscrito in inscritos:
        linhas.append(inscrito["nome"] + ": " + situacao(int(inscrito["pago"])))
    return linhas
`,
  },
};

const ENTRADA_DA_SOLUCAO: Record<string, string[]> = {
  'CC002/m8-lab': ['2', '135', '50'],
};

const CLASSIFICACAO_CERTA: Record<string, Classificacao> = {
  'CC002/m7-lab': { f1: 'sintaxe', f2: 'execucao', f3: 'logica' },
};

describe('os laboratórios de Python das veredas e das trilhas', () => {
  it('há laboratórios para conferir', () => {
    expect(laboratorios().length).toBeGreaterThan(4);
  });

  /*
    Rodando o modelo, nada fica verde — com uma exceção nomeada.

    "O programa roda até o fim" é verdade num arquivo só de comentários, e por
    isso `roda` só é cobrado onde significa alguma coisa: no laboratório de
    consertar, cujo modelo não roda, e no programa livre, que não tem saída fixa
    para comparar. Ali ele pode abrir verde, e a lista continua tendo o que
    fazer — é o que a segunda asserção confere.
  */
  it('nenhum modelo abre com verificação verde, tirando o "roda" declarado', () => {
    const indevidas: string[] = [];
    for (const [code, l] of laboratorios()) {
      const verdes = conferir(l, l.modelo, classificacaoInicial(l.falhas ?? []))
        .filter(r => r.passed).map(r => r.id);
      for (const id of verdes.filter(id => id !== 'roda')) indevidas.push(`${code}/${l.id}: ${id}`);
      expect(verdes.length, `${code}/${l.id} abre com tudo verde`).toBeLessThan(l.verificacoes.length);
    }
    expect(indevidas).toEqual([]);
  });

  /*
    E a solução de referência deixa a lista inteira verde.

    É a pergunta que faltava: laboratório impossível não estoura em lugar nenhum,
    e quem faz tudo certo fica olhando uma lista vermelha sem explicação.
  */
  it('toda solução de referência passa em todas as verificações', () => {
    const reprovadas: string[] = [];
    for (const [code, l] of laboratorios()) {
      /* Pela vereda e pelo id: `m3-lab` existe na CC002 e na CC004, e uma
         chave só daria a solução de uma ao laboratório da outra — que
         reprovaria com uma mensagem falando de outro exercício. */
      const chave = `${code}/${l.id}`;
      const solucao = SOLUCOES[chave];
      expect(solucao, `${chave} não tem solução de referência`).toBeDefined();

      const licao = ENTRADA_DA_SOLUCAO[chave]
        ? { ...l, entradaPadrao: ENTRADA_DA_SOLUCAO[chave] }
        : l;
      const resultados = conferir(licao, solucao, CLASSIFICACAO_CERTA[chave] ?? {}, FONTES_DA_SOLUCAO[chave] ?? {});
      for (const r of resultados.filter(r => !r.passed)) {
        reprovadas.push(`${chave} · ${r.id}: ${r.detail ?? r.hint}`);
      }
    }
    expect(reprovadas).toEqual([]);
  });

  /* O enunciado mora no modelo, e um modelo sem enunciado é uma tela em branco
     com uma lista de tarefas ao lado. */
  it('todo modelo traz o enunciado escrito nele', () => {
    const mudos = laboratorios()
      .filter(([, l]) => !l.modelo.trimStart().startsWith('#') || l.modelo.length < 120)
      .map(([code, l]) => `${code}/${l.id}`);
    expect(mudos).toEqual([]);
  });
});

/*
  O módulo 9 da CC005, pelos dois caminhos errados que ele existe para pegar.

  Sem o commit, o programa vê o registro novo na própria consulta e o arquivo
  não tem nada — e a única trava que separa os dois é ler o arquivo por uma
  conexão nova. E o comando colado com f-string quebra no apóstrofo do nome:
  sem o ?, o cadastro do Pedro não acontece.
*/
describe('o cadastro do Pedro da CC005, pelo caminho errado', () => {
  const licao = laboratorios().find(([code, l]) => code === 'CC005' && l.id === 'm9-lab')![1];
  const verdes = (codigo: string) => conferir(licao, codigo, {}).filter(r => r.passed).map(r => r.id);

  it('sem commit, o registro não fica no arquivo', () => {
    const sem = SOLUCOES['CC005/m9-lab'].replace('conexao.commit()\n', '');
    expect(verdes(sem)).not.toContain('gravouNoBanco');
    expect(verdes(sem)).toContain('usaParametros');
  });

  it('o comando colado com f-string quebra no apóstrofo', () => {
    const colado = SOLUCOES['CC005/m9-lab'].replace(`conexao.execute(
    "INSERT INTO membros (nome, idade, unidade_id) VALUES (?, ?, ?)",
    ("Pedro D'Ávila", 11, 6),
)`, `nome = "Pedro D'Ávila"
conexao.execute(f"INSERT INTO membros (nome, idade, unidade_id) VALUES ('{nome}', 11, 6)")`);
    expect(colado).toContain('f"INSERT');
    const v = verdes(colado);
    expect(v).not.toContain('gravouNoBanco');
    expect(v).not.toContain('usaParametros');
  });

  it('o apóstrofo dobrado à mão grava, e mesmo assim não passa os valores separados', () => {
    const dobrado = SOLUCOES['CC005/m9-lab'].replace(`conexao.execute(
    "INSERT INTO membros (nome, idade, unidade_id) VALUES (?, ?, ?)",
    ("Pedro D'Ávila", 11, 6),
)`, `conexao.execute("INSERT INTO membros (nome, idade, unidade_id) VALUES ('Pedro D''Ávila', 11, 6)")`);
    const v = verdes(dobrado);
    expect(v).toContain('gravouNoBanco');
    expect(v).not.toContain('usaParametros');
  });

  it('cadastrar duas vezes não é um cadastro', () => {
    const duas = SOLUCOES['CC005/m9-lab'].replace('conexao.commit()', `conexao.execute(
    "INSERT INTO membros (nome, idade, unidade_id) VALUES (?, ?, ?)",
    ("Pedro D'Ávila", 11, 6),
)
conexao.commit()`);
    expect(verdes(duas)).not.toContain('gravouNoBanco');
  });
});

/*
  O almoxarifado da CC006, pelos caminhos errados que cada etapa existe para
  pegar: o comando colado, o except sem nome, o erro apanhado em silêncio e o
  aviso que não volta ao menu.
*/
describe('o almoxarifado da CC006, pelo caminho errado', () => {
  const licao = (id: string) => laboratorios().find(([code, l]) => code === 'CC006' && l.id === id)![1];
  const verdes = (id: string, principal: string, fontes: Record<string, string>) =>
    conferir(licao(id), principal, {}, fontes).filter(r => r.passed).map(r => r.id);

  it('o cadastro colado com f-string não passa os valores separados', () => {
    const colado = BANCO_DO_CRUD.replace(
      'conexao.execute("INSERT INTO materiais (nome, quantidade) VALUES (?, ?)", (nome, quantidade))',
      'conexao.execute(f"INSERT INTO materiais (nome, quantidade) VALUES (\'{nome}\', {quantidade})")');
    expect(colado).toContain('f"INSERT');
    const v = verdes('m3-lab', PRINCIPAL_DO_CRUD, { 'banco.py': colado });
    expect(v).not.toContain('usaParametros');
    expect(v).toContain('bancoComoEsperado');
  });

  it('remover que não remove deixa a Barraca no banco', () => {
    const peloNome = PRINCIPAL_DO_CRUD.replace(
      `        elif opcao == "4":
            id_material = int(input("Id: "))
            remover(conexao, id_material)`,
      `        elif opcao == "4":
            input("Id: ")`);
    expect(verdes('m3-lab', peloNome, { 'banco.py': BANCO_DO_CRUD })).not.toContain('bancoComoEsperado');
  });

  it('validar com except sem nome não cumpre a validação', () => {
    const pelado = ENTRADA_VALIDADA.replace('except ValueError:', 'except:');
    const v = verdes('m4-lab', PRINCIPAL_VALIDADO, { 'banco.py': BANCO_DO_CRUD, 'entrada.py': pelado });
    expect(v).not.toContain('tratouOErroCerto');
    expect(v).toContain('roda');
  });

  it('converter sem conferir o vazio deixa o material sem nome entrar', () => {
    const semTexto = PRINCIPAL_VALIDADO.replace('nome = ler_texto("Nome: ")', 'nome = input("Nome: ")');
    const v = verdes('m4-lab', semTexto, { 'banco.py': BANCO_DO_CRUD, 'entrada.py': ENTRADA_VALIDADA });
    expect(v).not.toContain('bancoComoEsperado');
  });

  it('apanhar o nome repetido em silêncio não avisa', () => {
    const calado = PRINCIPAL_FINAL.replace('print("Já existe um material com esse nome.")', 'pass');
    const v = verdes('m5-lab', calado, { 'banco.py': BANCO_DO_CRUD, 'entrada.py': ENTRADA_VALIDADA });
    expect(v).toContain('roda');
    expect(v).not.toContain('avisaOsErros');
  });

  it('não olhar o rowcount deixa o id 99 sem aviso', () => {
    const semRowcount = PRINCIPAL_FINAL.replace(
      `            if remover(conexao, id_material) == 0:
                print("Nenhum material com esse id.")`,
      '            remover(conexao, id_material)');
    expect(verdes('m5-lab', semRowcount, { 'banco.py': BANCO_DO_CRUD, 'entrada.py': ENTRADA_VALIDADA }))
      .not.toContain('avisaOsErros');
  });
});

/*
  O placar da gincana da AP052, pelos caminhos que quem nunca programou toma
  primeiro. Cada um conserta uma parte e deixa vermelha a tarefa da outra — e
  o erro de lógica, que é o que não estoura, tem de aparecer na saída.
*/
describe('o placar da AP052, pelo caminho errado', () => {
  const licao = () => laboratorios().find(([code, l]) => code === 'AP052' && l.id === 'AP052.6-L2')![1];
  const SOLUCAO = SOLUCOES['AP052/AP052.6-L2'];
  const verdes = (codigo: string) => conferir(licao(), codigo, {}).filter(r => r.passed).map(r => r.id);

  it('guardar a última prova em vez de somar dá um placar plausível e errado', () => {
    const semSomar = SOLUCAO.replace('placar[unidade] = placar.get(unidade, 0) + pontos', 'placar[unidade] = pontos');
    expect(semSomar).not.toBe(SOLUCAO);
    const v = verdes(semSomar);
    expect(v).not.toContain('saidaEsperada');
    expect(v).toContain('avisaOsErros');
  });

  it('o except sem nome não é tratar o erro certo', () => {
    const pelado = SOLUCAO.replace('except ValueError:', 'except:');
    const v = verdes(pelado);
    expect(v).not.toContain('tratouOErroCerto');
    expect(v).toContain('saidaEsperada');
  });

  /* Sem o continue o programa não cai: o pontos da prova anterior continua
     na variável, e o Falcão ganha os 30 da Águia. É o erro que não estoura, e
     é a saída que o acusa — o aviso apareceu e o programa foi até o fim. */
  it('o aviso sem o continue dá ao Falcão os pontos da prova anterior', () => {
    const semVoltar = SOLUCAO.replace('        continue\n', '');
    expect(semVoltar).not.toBe(SOLUCAO);
    const v = verdes(semVoltar);
    expect(v).toContain('avisaOsErros');
    expect(v).not.toContain('saidaEsperada');
  });

  it('a campeã escrita sem função não cumpre a função', () => {
    const semFuncao = SOLUCAO.replace('vencedora = campea(placar)', 'vencedora = max(placar, key=placar.get)')
      .replace(/def campea\(placar\):[\s\S]*?return melhor\n\n/, '');
    expect(semFuncao).not.toContain('def campea');
    const v = verdes(semFuncao);
    expect(v).not.toContain('funcaoComParametroERetorno');
    expect(v).toContain('saidaEsperada');
  });
});
