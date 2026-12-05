import { describe, it, expect } from 'vitest';
import { executarProgramaSwift } from './swiftSimulado';
import { swiftDisponivel, rodarNoSwift } from './swiftDeVerdade';

/*
  O simulador de Swift, conferido duas vezes — pela razão do de Dart e do de
  Kotlin.

  Cada caso diz o que o Swift 6.0.3 escreve: a primeira linha do erro de
  compilação, a saída inteira, ou a linha do erro fatal. O simulador tem de
  escrever o mesmo — e o Swift de verdade também, rodando o mesmo programa no
  CI. Se discordam, a lição ensina a reconhecer uma mensagem que o computador
  do clube não vai mostrar.

  O parêntese esquecido no fim do arquivo ficou de fora: o swiftc 6.0.3 o
  descreve só com a nota "to match this opening '('", sem linha de erro
  nenhuma que se compare — conferido no CI, que é onde ele roda.
*/

export interface CasoSwift {
  nome: string;
  fonte: string;
  entrada?: string[];
  saida?: string;
  erro?: string;
  fatal?: string;
}

export const CASOS_DE_COMPILACAO: CasoSwift[] = [
  { nome: 'texto num Int', fonte: 'let vagas: Int = "trinta"\n', erro: "main.swift:1:18: error: cannot convert value of type 'String' to specified type 'Int'" },
  { nome: 'opcional onde não cabe', fonte: 'let apelido: String? = "Nana"\nlet s: String = apelido\nprint(s)\n', erro: "main.swift:2:17: error: value of optional type 'String?' must be unwrapped to a value of type 'String'" },
  { nome: 'membro de opcional', fonte: 'let apelido: String? = "Nana"\nprint(apelido.count)\n', erro: "main.swift:2:7: error: value of optional type 'String?' must be unwrapped to refer to member 'count' of wrapped base type 'String'" },
  { nome: 'let não muda', fonte: 'let x = 1\nx = 2\n', erro: "main.swift:2:1: error: cannot assign to value: 'x' is a 'let' constant" },
  { nome: 'let não muda nem com +=', fonte: 'let x = 1\nx += 2\n', erro: "main.swift:2:3: error: left side of mutating operator isn't mutable: 'x' is a 'let' constant" },
  { nome: 'nome que não existe', fonte: 'print(nome)\n', erro: "main.swift:1:7: error: cannot find 'nome' in scope" },
  { nome: 'nil em tipo sem ?', fonte: 'var vagas: Int = nil\n', erro: "main.swift:1:18: error: 'nil' cannot initialize specified type 'Int'" },
  { nome: 'Int mais Double', fonte: 'let a = 1\nlet b = 2.5\nprint(a + b)\n', erro: "main.swift:3:9: error: binary operator '+' cannot be applied to operands of type 'Int' and 'Double'" },
  { nome: 'texto mais número', fonte: 'let n = 3\nprint("n = " + n)\n', erro: "main.swift:2:14: error: binary operator '+' cannot be applied to operands of type 'String' and 'Int'" },
  { nome: 'conta com opcional', fonte: 'let x: Int? = 3\nprint(x + 1)\n', erro: "main.swift:2:7: error: value of optional type 'Int?' must be unwrapped to a value of type 'Int'" },
  { nome: 'campo de estrutura em let', fonte: 'struct Ponto { var x = 0 }\nlet p = Ponto()\np.x = 3\n', erro: "main.swift:3:3: error: cannot assign to property: 'p' is a 'let' constant" },
  { nome: 'campo let da estrutura', fonte: 'struct Ponto { let x: Int }\nvar p = Ponto(x: 1)\np.x = 3\n', erro: "main.swift:3:3: error: cannot assign to property: 'x' is a 'let' constant" },
  { nome: 'método que muda sem mutating', fonte: 'struct Placar {\n    var pontos = 0\n    func marcar() {\n        pontos += 1\n    }\n}\n', erro: "main.swift:4:16: error: left side of mutating operator isn't mutable: 'self' is immutable" },
  { nome: 'mutating em let', fonte: 'struct Placar {\n    var pontos = 0\n    mutating func marcar() { pontos += 1 }\n}\nlet p = Placar()\np.marcar()\n', erro: "main.swift:6:3: error: cannot use mutating member on immutable value: 'p' is a 'let' constant" },
  { nome: 'lista let não recebe', fonte: 'let nomes = ["Ana"]\nnomes.append("Bia")\n', erro: "main.swift:2:7: error: cannot use mutating member on immutable value: 'nomes' is a 'let' constant" },
  { nome: 'classe sem inicializador', fonte: 'class Membro {\n    var nome: String\n}\n', erro: "main.swift:1:7: error: class 'Membro' has no initializers" },
  { nome: 'protocolo sem cumprir', fonte: 'protocol Animal {\n    func som() -> String\n}\nstruct Gato: Animal {}\n', erro: "main.swift:4:8: error: type 'Gato' does not conform to protocol 'Animal'" },
  { nome: 'propriedade do protocolo que falta', fonte: 'protocol Identificado {\n    var codigo: String { get }\n}\nstruct Membro: Identificado {\n    var nome: String\n}\n', erro: "main.swift:4:8: error: type 'Membro' does not conform to protocol 'Identificado'" },
  { nome: 'if let sem opcional', fonte: 'let s = "Ana"\nif let t = s {\n    print(t)\n}\n', erro: "main.swift:2:4: error: initializer for conditional binding must have Optional type, not 'String'" },
  { nome: 'guard que não sai', fonte: 'func saudar(_ nome: String?) {\n    guard let nome = nome else {\n        print("sem nome")\n    }\n    print(nome)\n}\n', erro: "main.swift:4:5: error: 'guard' body must not fall through, consider using a 'return' or 'throw' to exit the scope" },
  { nome: 'rótulo que falta', fonte: 'func saudar(nome: String) {\n    print(nome)\n}\nsaudar("Ana")\n', erro: "main.swift:4:8: error: missing argument label 'nome:' in call" },
  { nome: 'rótulo trocado', fonte: 'func saudar(nome: String) {\n    print(nome)\n}\nsaudar(pessoa: "Ana")\n', erro: "main.swift:4:7: error: incorrect argument label in call (have 'pessoa:', expected 'nome:')" },
  { nome: 'rótulo que sobra', fonte: 'func dobro(_ x: Int) -> Int {\n    x * 2\n}\nprint(dobro(x: 2))\n', erro: "main.swift:4:12: error: extraneous argument label 'x:' in call" },
  { nome: 'argumento que falta', fonte: 'struct Membro {\n    var nome: String\n    var idade: Int\n}\nlet m = Membro(nome: "Ana")\n', erro: "main.swift:5:27: error: missing argument for parameter 'idade' in call" },
  { nome: 'argumento a mais', fonte: 'func dobro(_ x: Int) -> Int {\n    x * 2\n}\nprint(dobro(1, 2))\n', erro: "main.swift:4:16: error: extra argument in call" },
  { nome: 'switch que não cobre tudo', fonte: 'enum Unidade { case aguia, falcao }\nlet u = Unidade.aguia\nswitch u {\ncase .aguia: print("águia")\n}\n', erro: 'main.swift:3:1: error: switch must be exhaustive' },
  { nome: '! em quem não é opcional', fonte: 'let s = "Ana"\nprint(s!)\n', erro: "main.swift:2:8: error: cannot force unwrap value of non-optional type 'String'" },
  { nome: 'classe sem ==', fonte: 'class Membro {}\nlet a = Membro()\nlet b = Membro()\nprint(a == b)\n', erro: "main.swift:4:9: error: binary operator '==' cannot be applied to two 'Membro' operands" },
  { nome: 'lista vazia sem tipo', fonte: 'let nomes = []\n', erro: 'main.swift:1:13: error: empty collection literal requires an explicit type' },
  { nome: 'falta o return', fonte: 'func faixa(_ idade: Int) -> String {\n    if idade < 10 {\n        return "Aventureiro"\n    }\n}\n', erro: "main.swift:5:1: error: missing return in global function expected to return 'String'" },
  { nome: 'membro que não existe', fonte: 'let s = "Ana"\nprint(s.tamanho)\n', erro: "main.swift:2:9: error: value of type 'String' has no member 'tamanho'" },
  { nome: 'retorno de outro tipo', fonte: 'func f() -> Int {\n    return "a"\n}\n', erro: "main.swift:2:12: error: cannot convert return expression of type 'String' to return type 'Int'" },
  { nome: 'atribuição de outro tipo', fonte: 'var x = 1\nx = "a"\nprint(x)\n', erro: "main.swift:2:5: error: cannot assign value of type 'String' to type 'Int'" },
  { nome: 'condição que não é Bool', fonte: 'let x = 1\nif x {\n    print(x)\n}\n', erro: "main.swift:2:4: error: type 'Int' cannot be used as a boolean; test for '!= 0' instead" },
  { nome: 'opcional como condição', fonte: 'let s: String? = nil\nif s {\n    print("tem")\n}\n', erro: "main.swift:2:4: error: optional type 'String?' cannot be used as a boolean; test for '!= nil' instead" },
  { nome: 'argumento de outro tipo', fonte: 'func dobro(_ x: Int) -> Int {\n    x * 2\n}\nprint(dobro("3"))\n', erro: "main.swift:4:13: error: cannot convert value of type 'String' to expected argument type 'Int'" },
  { nome: 'opcional no argumento', fonte: 'func saudar(_ nome: String) {\n    print(nome)\n}\nlet n: String? = "Ana"\nsaudar(n)\n', erro: "main.swift:5:8: error: value of optional type 'String?' must be unwrapped to a value of type 'String'" },
  { nome: 'elemento que não é do protocolo', fonte: 'protocol Atividade {\n    var nome: String { get }\n}\nstruct Corrida {\n    var nome: String\n}\nlet lista: [Atividade] = [Corrida(nome: "x")]\n', erro: "main.swift:7:27: error: cannot convert value of type 'Corrida' to expected element type 'any Atividade'" },
  { nome: 'atribuir na estrutura sem mutating', fonte: 'struct Placar {\n    var pontos = 0\n    func zerar() {\n        pontos = 0\n    }\n}\n', erro: "main.swift:4:9: error: cannot assign to property: 'self' is immutable" },
  { nome: 'texto sem fechar', fonte: 'let s = "abc\n', erro: 'main.swift:1:9: error: unterminated string literal' },
  { nome: 'chamada que lança sem try', fonte: 'func ler() throws -> Int { 1 }\nprint(ler())\n', erro: "main.swift:2:7: error: call can throw but is not marked with 'try'" },
  { nome: 'try sem quem pegue', fonte: 'func ler() throws -> Int { 1 }\nfunc usar() {\n    print(try ler())\n}\n', erro: 'main.swift:3:15: error: errors thrown from here are not handled' },
  { nome: 'throw fora de função que lança', fonte: 'enum E: Error { case x }\nfunc f() {\n    throw E.x\n}\n', erro: "main.swift:3:5: error: error is not handled because the enclosing function is not declared 'throws'" },
  { nome: 'lançar o que não é erro', fonte: 'func f() throws {\n    throw "x"\n}\n', erro: "main.swift:2:11: error: thrown expression type 'String' does not conform to 'Error'" },
  { nome: 'async sem await', fonte: 'func f() async -> Int { 1 }\nfunc g() async {\n    print(f())\n}\n', erro: "main.swift:3:11: error: expression is 'async' but is not marked with 'await'" },
  { nome: 'await fora de async', fonte: 'func f() async -> Int { 1 }\nfunc g() {\n    print(await f())\n}\n', erro: "main.swift:3:17: error: 'async' call in a function that does not support concurrency" },
];

export const CASOS_DE_SAIDA: CasoSwift[] = [
  { nome: 'olá', fonte: 'print("Olá, clube!")\n', saida: 'Olá, clube!\n' },
  { nome: 'Double com ponto', fonte: 'let preco: Double = 3\nprint(preco)\nprint(0.1 + 0.2)\nprint(7 / 2)\nprint(7.0 / 2)\n', saida: '3.0\n0.30000000000000004\n3\n3.5\n' },
  { nome: 'interpolação', fonte: 'let nome = "Ana"\nlet idade = 12\nprint("\\(nome) tem \\(idade) anos")\n', saida: 'Ana tem 12 anos\n' },
  { nome: 'opcional no print', fonte: 'let apelido: String? = "Nana"\nlet vazio: String? = nil\nprint(apelido ?? "sem")\nprint(vazio ?? "sem")\nprint(apelido as Any)\nprint(vazio as Any)\n', saida: 'Nana\nsem\nOptional("Nana")\nnil\n' },
  { nome: 'opcional na interpolação', fonte: 'let apelido: String? = "Nana"\nprint("Oi, \\(apelido)")\n', saida: 'Oi, Optional("Nana")\n' },
  { nome: 'if let e guard let', fonte: 'func saudar(_ nome: String?) {\n    guard let nome else {\n        print("Quem é você?")\n        return\n    }\n    print("Oi, \\(nome)")\n}\nsaudar("Bia")\nsaudar(nil)\nlet idade = Int("12")\nif let idade, idade >= 10 {\n    print("desbravador")\n}\n', saida: 'Oi, Bia\nQuem é você?\ndesbravador\n' },
  { nome: 'encadeamento opcional', fonte: 'struct Membro {\n    var apelido: String?\n}\nlet a = Membro(apelido: "Nana")\nlet b = Membro(apelido: nil)\nprint(a.apelido?.count ?? 0)\nprint(b.apelido?.count ?? 0)\n', saida: '4\n0\n' },
  { nome: 'estrutura copia', fonte: 'struct Ficha {\n    var pontos: Int\n}\nvar a = Ficha(pontos: 1)\nvar b = a\nb.pontos = 2\nprint(a.pontos, b.pontos)\n', saida: '1 2\n' },
  { nome: 'classe compartilha', fonte: 'class Ficha {\n    var pontos: Int\n    init(pontos: Int) {\n        self.pontos = pontos\n    }\n}\nlet a = Ficha(pontos: 1)\nlet b = a\nb.pontos = 2\nprint(a.pontos, b.pontos)\n', saida: '2 2\n' },
  { nome: 'lista é valor', fonte: 'var a = [1, 2]\nvar b = a\nb.append(3)\nprint(a, b)\n', saida: '[1, 2] [1, 2, 3]\n' },
  { nome: 'estrutura no print', fonte: 'struct Membro {\n    var nome: String\n    var idade: Int\n}\nlet m = Membro(nome: "Ana", idade: 12)\nprint(m)\nprint([m])\n', saida: 'Membro(nome: "Ana", idade: 12)\n[clube.Membro(nome: "Ana", idade: 12)]\n' },
  { nome: 'classe no print', fonte: 'class Membro {\n    var nome = "Ana"\n}\nprint(Membro())\n', saida: 'clube.Membro\n' },
  { nome: 'description', fonte: 'struct Membro: CustomStringConvertible {\n    var nome: String\n    var description: String { "Membro \\(nome)" }\n}\nprint(Membro(nome: "Ana"))\n', saida: 'Membro Ana\n' },
  { nome: 'enumeração', fonte: 'enum Unidade: String, CaseIterable {\n    case aguia = "Águia"\n    case falcao = "Falcão"\n}\nlet u = Unidade.falcao\nprint(u)\nprint(u.rawValue)\nprint(Unidade.allCases.count)\nswitch u {\ncase .aguia: print("voa alto")\ncase .falcao: print("voa rápido")\n}\n', saida: 'falcao\nFalcão\n2\nvoa rápido\n' },
  { nome: 'protocolo com extensão', fonte: 'protocol Apresentavel {\n    var nome: String { get }\n}\nextension Apresentavel {\n    func apresentar() -> String {\n        "Eu sou \\(nome)"\n    }\n}\nstruct Membro: Apresentavel {\n    var nome: String\n}\nprint(Membro(nome: "Ana").apresentar())\n', saida: 'Eu sou Ana\n' },
  { nome: 'mutating', fonte: 'struct Placar {\n    var pontos = 0\n    mutating func marcar(_ n: Int = 1) {\n        pontos += n\n    }\n}\nvar p = Placar()\np.marcar()\np.marcar(3)\nprint(p.pontos)\n', saida: '4\n' },
  { nome: 'funções anônimas', fonte: 'let notas = [7, 9, 4, 10]\nprint(notas.map { $0 * 2 })\nprint(notas.filter { $0 >= 7 })\nprint(notas.reduce(0, +))\nprint(notas.sorted())\nprint(notas.sorted { $0 > $1 })\n', saida: '[14, 18, 8, 20]\n[7, 9, 10]\n30\n[4, 7, 9, 10]\n[10, 9, 7, 4]\n' },
  { nome: 'dicionário', fonte: 'var pontos = ["Águia": 10]\npontos["Falcão"] = 7\nprint(pontos["Águia"] ?? 0)\nprint(pontos["Coruja"] ?? 0)\nprint(pontos.count)\n', saida: '10\n0\n2\n' },
  { nome: 'laços', fonte: 'for i in 1...3 {\n    print(i, terminator: " ")\n}\nprint()\nvar n = 3\nwhile n > 0 {\n    n -= 1\n}\nprint(n)\nfor (i, nome) in ["Ana", "Bia"].enumerated() {\n    print(i, nome)\n}\n', saida: '1 2 3 \n0\n0 Ana\n1 Bia\n' },
  { nome: 'herança', fonte: 'class Animal {\n    var nome: String\n    init(nome: String) {\n        self.nome = nome\n    }\n    func som() -> String { "..." }\n}\nclass Gato: Animal {\n    override func som() -> String { "miau" }\n}\nlet bichos: [Animal] = [Animal(nome: "x"), Gato(nome: "Mimi")]\nfor b in bichos {\n    print(b.nome, b.som())\n}\n', saida: 'x ...\nMimi miau\n' },
  { nome: 'readLine', fonte: 'if let nome = readLine() {\n    print("Oi, \\(nome)")\n}\nlet idade = Int(readLine() ?? "") ?? 0\nprint(idade + 1)\n', entrada: ['Ana', '11'], saida: 'Oi, Ana\n12\n' },
  { nome: 'Equatable sintetizado', fonte: 'struct Ponto: Equatable {\n    var x: Int\n    var y: Int\n}\nprint(Ponto(x: 1, y: 2) == Ponto(x: 1, y: 2))\n', saida: 'true\n' },
  { nome: 'do e catch', fonte: 'enum ErroDaFicha: Error {\n    case semNome\n    case idadeInvalida(String)\n}\nfunc ler(_ nome: String, _ idade: String) throws -> String {\n    guard !nome.isEmpty else { throw ErroDaFicha.semNome }\n    guard let n = Int(idade) else { throw ErroDaFicha.idadeInvalida(idade) }\n    return "\\(nome), \\(n)"\n}\ndo {\n    print(try ler("Ana", "12"))\n    print(try ler("Bia", "doze"))\n} catch ErroDaFicha.semNome {\n    print("sem nome")\n} catch {\n    print("erro: \\(error)")\n}\nlet x = try? ler("", "1")\nprint(x ?? "nada")\n', saida: 'Ana, 12\nerro: idadeInvalida("doze")\nnada\n' },
  { nome: 'async e await no topo', fonte: 'func dobro(_ x: Int) async -> Int {\n    x * 2\n}\nprint("antes")\nlet v = await dobro(21)\nprint(v)\n', saida: 'antes\n42\n' },
  { nome: 'Task.sleep espera', fonte: 'print("1")\ntry await Task.sleep(nanoseconds: 1_000_000)\nprint("2")\n', saida: '1\n2\n' },
  { nome: 'ternário e ??', fonte: 'let idade = 9\nprint(idade >= 10 ? "Desbravador" : "Aventureiro")\nlet lista: [Int] = []\nprint(lista.first ?? -1)\n', saida: 'Aventureiro\n-1\n' },
];

export const CASOS_DE_FALHA: CasoSwift[] = [
  { nome: '! no nil', fonte: 'let apelido: String? = nil\nprint(apelido!)\n', fatal: 'clube/main.swift:2: Fatal error: Unexpectedly found nil while unwrapping an Optional value' },
  { nome: 'índice fora', fonte: 'let nomes = ["Ana"]\nprint(nomes[3])\n', fatal: 'Fatal error: Index out of range' },
  { nome: 'try! que lança', fonte: 'enum E: Error { case x }\nfunc f() throws -> Int { throw E.x }\nprint(try! f())\n', fatal: "clube/main.swift:3: Fatal error: 'try!' expression unexpectedly raised an error: clube.E.x" },
  { nome: 'erro que chega ao topo', fonte: 'enum E: Error { case x }\nfunc f() throws { throw E.x }\ntry f()\n', fatal: 'Fatal error: Error raised at top level: clube.E.x' },
  { nome: 'fatalError', fonte: 'func dividir(_ a: Int, _ b: Int) -> Int {\n    if b == 0 {\n        fatalError("divisão por zero")\n    }\n    return a / b\n}\nprint(dividir(1, 0))\n', fatal: 'clube/main.swift:3: Fatal error: divisão por zero' },
];

const pasta = (fonte: string) => ({ 'main.swift': fonte });

describe('o simulador de Swift', () => {
  it.each(CASOS_DE_COMPILACAO)('compila como o swiftc: $nome', c => {
    const r = executarProgramaSwift(pasta(c.fonte));
    expect(r.erro?.split('\n')[0]).toBe(c.erro);
    expect(r.saida).toBe('');
  });

  it.each(CASOS_DE_SAIDA)('roda como o Swift: $nome', c => {
    const r = executarProgramaSwift(pasta(c.fonte), 'main.swift', c.entrada);
    expect(r.erro).toBeNull();
    expect(r.saida).toBe(c.saida);
  });

  it.each(CASOS_DE_FALHA)('cai como o Swift: $nome', c => {
    const r = executarProgramaSwift(pasta(c.fonte));
    expect(r.caiu).toBe(true);
    expect(r.erro).toContain(c.fatal);
  });

  it('nada roda quando não compila, nem as linhas de antes do erro', () => {
    const r = executarProgramaSwift(pasta('print("antes")\nlet x: Int = "a"\n'));
    expect(r.saida).toBe('');
    expect(r.erro).toMatch(/error:/);
  });
});

describe('o Swift de verdade', () => {
  it('escreve o mesmo que o simulador', () => {
    if (!swiftDisponivel()) return;
    const todos = [...CASOS_DE_COMPILACAO, ...CASOS_DE_SAIDA, ...CASOS_DE_FALHA];
    const r = rodarNoSwift(todos.map(c => ({ arquivos: pasta(c.fonte), entrada: c.entrada })));
    const diferencas: string[] = [];
    todos.forEach((c, i) => {
      const x = r[i];
      if (c.erro !== undefined && x.erros[0] !== c.erro) diferencas.push(`${c.nome}: esperado «${c.erro}», o swiftc escreveu «${x.erros[0] ?? '(compilou)'}»`);
      if (c.saida !== undefined && (x.erros.length || x.saida !== c.saida)) diferencas.push(`${c.nome}: esperado «${JSON.stringify(c.saida)}», o Swift escreveu «${x.erros[0] ?? JSON.stringify(x.saida)}»`);
      if (c.fatal !== undefined && !(x.fatal ?? '').includes(c.fatal)) diferencas.push(`${c.nome}: esperado «${c.fatal}», o Swift escreveu «${x.fatal ?? x.erros[0] ?? '(não caiu)'}»`);
    });
    if (diferencas.length) console.log(`::error title=Swift de verdade::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 1200000);
});
