import { describe, it, expect } from 'vitest';
import { compilarKotlin, problemaNoTerminal, ordenarProblemas, executarProgramaKotlin } from './kotlinSimulado';
import { readFileSync } from 'node:fs';
import { kotlinDisponivel, rodarNoKotlin } from './kotlinDeVerdade';

/*
  O simulador de Kotlin, conferido duas vezes — pela razão do de Dart.

  Cada caso diz o que o `kotlinc` 2.0.21 escreve: a primeira linha do erro de
  compilação, ou a saída inteira, ou a primeira linha da exceção. O simulador
  tem de escrever o mesmo — e o Kotlin de verdade também, rodando o mesmo
  programa. Se discordam, a lição ensina a reconhecer uma mensagem que o
  computador do clube não vai mostrar.
*/

export interface CasoKotlin {
  nome: string;
  fonte: string;
  entrada?: string[];
  saida?: string;
  erro?: string;
  excecao?: string;
}

const main = (corpo: string) => `fun main() {\n${corpo}\n}\n`;

export const CASOS_DE_COMPILACAO: CasoKotlin[] = [
  { nome: 'Int não vira Double sozinho', fonte: main('    val d: Double = 1'), erro: "clube.kt:2:21: error: initializer type mismatch: expected 'kotlin.Double', actual 'kotlin.Int'." },
  { nome: 'Double não cabe em Int', fonte: main('    val i: Int = 2.5'), erro: "clube.kt:2:18: error: initializer type mismatch: expected 'kotlin.Int', actual 'kotlin.Double'." },
  { nome: 'texto num Int', fonte: main('    val vagas: Int = "trinta"'), erro: "clube.kt:2:22: error: initializer type mismatch: expected 'kotlin.Int', actual 'kotlin.String'." },
  { nome: 'val não se reatribui', fonte: main('    val x = 1\n    x = 2'), erro: "clube.kt:3:5: error: 'val' cannot be reassigned." },
  { nome: 'nome que não existe', fonte: main('    println(nome)'), erro: "clube.kt:2:13: error: unresolved reference 'nome'." },
  { nome: 'null em tipo sem ?', fonte: main('    var x: Int = null'), erro: "clube.kt:2:18: error: null cannot be a value of a non-null type 'kotlin.Int'." },
  { nome: 'membro de anulável', fonte: main('    val s: String? = "a"\n    println(s.length)'), erro: "clube.kt:3:14: error: only safe (?.) or non-null asserted (!!.) calls are allowed on a nullable receiver of type 'kotlin.String?'." },
  { nome: 'conta com anulável', fonte: main('    val x: Int? = 3\n    println(x + 1)'), erro: "clube.kt:3:15: error: operator call is prohibited on a nullable receiver of type 'kotlin.Int?'. Use '?.'-qualified call instead." },
  { nome: 'anulável onde não cabe', fonte: main('    val n: Int? = null\n    val m: Int = n'), erro: "clube.kt:3:18: error: initializer type mismatch: expected 'kotlin.Int', actual 'kotlin.Int?'." },
  { nome: 'argumento de outro tipo', fonte: `fun dobro(x: Int) = x * 2\n${main('    println(dobro("3"))')}`, erro: "clube.kt:3:19: error: argument type mismatch: actual type is 'kotlin.String', but 'kotlin.Int' was expected." },
  { nome: 'argumento que falta', fonte: `fun dobro(x: Int) = x * 2\n${main('    println(dobro())')}`, erro: "clube.kt:3:18: error: no value passed for parameter 'x'." },
  { nome: 'argumento a mais', fonte: `fun dobro(x: Int) = x * 2\n${main('    println(dobro(1, 2))')}`, erro: "clube.kt:3:22: error: too many arguments for 'fun dobro(x: Int): Int'." },
  { nome: 'lista somente leitura', fonte: main('    val l = listOf(1, 2)\n    l.add(3)'), erro: "clube.kt:3:7: error: unresolved reference 'add'." },
  { nome: 'membro que não existe', fonte: main('    val s = "a"\n    println(s.tamanho)'), erro: "clube.kt:3:15: error: unresolved reference 'tamanho'." },
  { nome: 'propriedade val de classe', fonte: `class A(val x: Int)\n${main('    val a = A(1)\n    a.x = 2')}`, erro: "clube.kt:4:7: error: 'val' cannot be reassigned." },
  { nome: 'retorno de outro tipo', fonte: `fun f(): Int {\n    return "a"\n}\n${main('')}`, erro: "clube.kt:2:12: error: return type mismatch: expected 'kotlin.Int', actual 'kotlin.String'." },
  { nome: 'atribuição de outro tipo', fonte: main('    var x = 1\n    x = "a"'), erro: "clube.kt:3:9: error: assignment type mismatch: actual type is 'kotlin.String', but 'kotlin.Int' was expected." },
  { nome: 'condição que não é Boolean', fonte: main('    val x = 1\n    if (x) println(1)'), erro: "clube.kt:3:9: error: condition type mismatch: inferred type is 'kotlin.Int' but 'Boolean' was expected." },
  { nome: 'variável sem valor', fonte: main('    val x: Int\n    println(x)'), erro: "clube.kt:3:13: error: variable 'x' must be initialized." },
  { nome: 'membro privado', fonte: `class A { private val s = 1 }\n${main('    println(A().s)')}`, erro: "clube.kt:3:17: error: cannot access 'val s: Int': it is private in '/A'." },
  { nome: 'anulável no argumento', fonte: `fun f(s: String) = s\n${main('    val n: String? = null\n    f(n)')}`, erro: "clube.kt:4:7: error: argument type mismatch: actual type is 'kotlin.String?', but 'kotlin.String' was expected." },
  { nome: 'falta o return', fonte: `fun f(x: Int): String {\n    if (x > 0) return "a"\n}\n${main('')}`, erro: 'clube.kt:3:1: error: missing return statement.' },
  { nome: 'when sem else', fonte: main('    val x = 3\n    val r = when (x) {\n        1 -> "um"\n    }'), erro: "clube.kt:3:13: error: 'when' expression must be exhaustive. Add an 'else' branch." },
  { nome: 'when de enum sem um valor', fonte: `enum class U { A, B }\n${main('    val u = U.A\n    val r: String = when (u) {\n        U.A -> "a"\n    }')}`, erro: "clube.kt:4:21: error: 'when' expression must be exhaustive. Add the 'B' branch or an 'else' branch." },
  { nome: 'interface sem implementar', fonte: `interface Forma { fun area(): Double }\nclass Q : Forma\n${main('')}`, erro: "clube.kt:2:1: error: class 'Q' is not abstract and does not implement abstract member 'area'." },
  { nome: 'classe abstrata', fonte: `abstract class F\nfun main() { F() }\n`, erro: 'clube.kt:2:14: error: cannot create an instance of an abstract class.' },
  { nome: 'laço com val', fonte: main('    for (i in 1..3) {\n        i = 2\n    }'), erro: "clube.kt:3:9: error: 'val' cannot be reassigned." },
  { nome: 'sqrt sem importar', fonte: main('    println(sqrt(2.0))'), erro: "clube.kt:2:13: error: unresolved reference 'sqrt'." },
  { nome: 'parêntese esquecido', fonte: main('    println("oi"'), erro: "clube.kt:2:17: error: syntax error: Expecting ')'." },
  { nome: 'duas expressões na mesma linha', fonte: main('    val x = 1 2'), erro: "clube.kt:2:15: error: syntax error: Unexpected tokens (use ';' to separate expressions on the same line)." },
  { nome: 'texto sem fechar', fonte: main('    val s = "abc'), erro: "clube.kt:2:17: error: syntax error: Expecting '\"'." },
  { nome: 'lista de outro tipo', fonte: main('    val l: List<Int> = listOf("a")'), erro: "clube.kt:2:24: error: initializer type mismatch: expected 'kotlin.collections.List<kotlin.Int>', actual 'kotlin.collections.List<kotlin.String>'." },
  { nome: 'classe do pacote no tipo', fonte: `class Membro\n${main('    val m: Membro = 3')}`, erro: "clube.kt:3:21: error: initializer type mismatch: expected 'Membro', actual 'kotlin.Int'." },
  { nome: 'lambda com argumento errado', fonte: main('    val f = { x: Int -> x * 2 }\n    println(f("a"))'), erro: "clube.kt:3:15: error: argument type mismatch: actual type is 'kotlin.String', but 'kotlin.Int' was expected." },
  { nome: 'corpo de expressão do tipo errado', fonte: `fun f(): Int = "a"\n${main('')}`, erro: "clube.kt:1:16: error: return type mismatch: expected 'kotlin.Int', actual 'kotlin.String'." },
  { nome: 'função suspensa fora de corrotina', fonte: `suspend fun ler(): Int = 1\n${main('    println(ler())')}`, erro: "clube.kt:3:13: error: suspend function 'suspend fun ler(): Int' should be called only from a coroutine or another suspend function." },
];

/* Os programas inteiros que conferem o executor contra a JVM. */
const PROGRAMA_DO_CLUBE = readFileSync(new URL('./kotlinSimulado.clube.kt.txt', import.meta.url), 'utf8');
const PROGRAMA_DE_FORMAS = readFileSync(new URL('./kotlinSimulado.formas.kt.txt', import.meta.url), 'utf8');

export const CASOS_DE_EXECUCAO: CasoKotlin[] = [
  /* ── O que sai no terminal ── */
  { nome: 'números como a JVM os escreve', fonte: main("    println(2147483647 + 1)\n    println(7 / 2)\n    println(7 / 2.0)\n    println(-7 % 3)\n    println(1.0f / 3)\n    println(10L * 3)\n    println('a' + 1)\n    println(0.1 + 0.2)\n    println(1e10)\n    println(100.0)\n    println(1e-5)\n    println(123456789.0)\n    println(1234567.0f)\n    println(3.0f)\n    println(1.0 / 0)"), saida: '-2147483648\n3\n3.5\n-1\n0.33333334\n30\nb\n0.30000000000000004\n1.0E10\n100.0\n1.0E-5\n1.23456789E8\n1234567.0\n3.0\nInfinity\n' },
  { nome: 'coleções como a JVM as escreve', fonte: main('    println(listOf(1.5, 2.0))\n    println(Pair(1, "a"))\n    println(1 to 2.0)\n    println(setOf(1, 2, 2))\n    println(mapOf("a" to 1, "b" to 2))\n    println(listOf<Int>())\n    println(Unit)\n    println("a".repeat(2) + null)\n    println(1..4)\n    println(10 downTo 1 step 3)'), saida: '[1.5, 2.0]\n(1, a)\n(1, 2.0)\n[1, 2]\n{a=1, b=2}\n[]\nkotlin.Unit\naanull\n1..4\n10 downTo 1 step 3\n' },
  { nome: 'texto', fonte: main('    val s = "Águia"\n    println(s.length)\n    println(s.uppercase())\n    println(s.substring(1, 3))\n    println("a,b,c".split(","))\n    println("7".padStart(3, \'0\'))\n    println(s.contains("gu"))\n    println(s[0])\n    println(s.reversed())\n    println("%.2f e %d".format(3.14159, 42))\n    println("  x  ".trim() + "|")'), saida: '5\nÁGUIA\ngu\n[a, b, c]\n007\ntrue\nÁ\naiugÁ\n3.14 e 42\nx|\n' },
  { nome: 'data class', fonte: 'data class Membro(val nome: String, val idade: Int)\nclass Ficha(val nome: String)\n' + main('    val a = Membro("Ana", 12)\n    println(a)\n    println(a == Membro("Ana", 12))\n    println(Ficha("Ana") == Ficha("Ana"))\n    println(a.copy(idade = 13))\n    val (n, i) = a\n    println("$n tem $i")'), saida: 'Membro(nome=Ana, idade=12)\ntrue\nfalse\nMembro(nome=Ana, idade=13)\nAna tem 12\n' },
  { nome: 'enum', fonte: 'enum class Classe(val idade: Int) { AMIGO(10), COMPANHEIRO(11) }\n' + main('    println(Classe.AMIGO)\n    println(Classe.COMPANHEIRO.ordinal)\n    println(Classe.COMPANHEIRO.idade)\n    println(Classe.entries)\n    println(Classe.valueOf("AMIGO").name)'), saida: 'AMIGO\n1\n11\n[AMIGO, COMPANHEIRO]\nAMIGO\n' },
  { nome: 'laços e intervalos', fonte: main('    for (i in 1..3) print(i)\n    println()\n    for (i in 0 until 6 step 2) print(i)\n    println()\n    for (c in \'a\'..\'d\') print(c)\n    println()\n    var n = 0\n    while (n < 3) n++\n    println(n)\n    for ((i, v) in listOf("x", "y").withIndex()) print("$i$v ")\n    println()'), saida: '123\n024\nabcd\n3\n0x 1y \n' },
  { nome: 'arredondar', fonte: 'import kotlin.math.*\n' + main('    println(2.5.roundToInt())\n    println((-2.5).roundToInt())\n    println(round(2.5))\n    println(round(3.5))\n    println(sqrt(2.0))\n    println(abs(-3))\n    println(2.0.pow(10))\n    println(7.9.toInt())'), saida: '3\n-2\n2.0\n4.0\n1.4142135623730951\n3\n1024.0\n7\n' },
  { nome: 'try e catch', fonte: main('    val n = try {\n        "12a".toInt()\n    } catch (e: NumberFormatException) {\n        println(e.message)\n        -1\n    } finally {\n        println("fim")\n    }\n    println(n)\n    try {\n        error("acabou")\n    } catch (e: IllegalStateException) {\n        println(e)\n    }'), saida: 'For input string: "12a"\nfim\n-1\njava.lang.IllegalStateException: acabou\n' },
  { nome: 'leitura até acabar', fonte: main('    var total = 0\n    while (true) {\n        val linha = readlnOrNull() ?: break\n        total += linha.toInt()\n    }\n    println("Total: $total")'), entrada: ['12', '30', '8'], saida: 'Total: 50\n' },
  { nome: 'o programa do clube', fonte: PROGRAMA_DO_CLUBE, entrada: ['Bia'], saida: '[Ana, Bia, Caio]\nCaio (13), Ana (12)\nÁguia: 2\nTucano: 1\nMédia: 12.0\nAna\n16.5\n3\na=1\nb=2\nBIA\nPESQUISADOR 12 3\nBia Tucano false\n012\n10 5 0 \nfalse\n8\n{Ana=12, Bia=11, Caio=13}\n' },
  { nome: 'formas, objetos e extensões', fonte: PROGRAMA_DE_FORMAS, saida: 'retângulo com área 6.0\nquadrado com área 4.0\nlado 2.0\n1\n10 true 100\nOI!\ntrue\n4\n-1\n4\na1\n4\n1um\n[a, b]\n10\n2.0\n4.0\n3\nb\n7\n' },

  /* ── O que estoura ao rodar ── */
  { nome: 'divisão por zero', fonte: main('    val zero = 0\n    println(1 / zero)'), excecao: 'Exception in thread "main" java.lang.ArithmeticException: / by zero' },
  { nome: 'o !! que acha null', fonte: main('    val s: String? = null\n    println(s!!.length)'), excecao: 'Exception in thread "main" java.lang.NullPointerException' },
  { nome: 'texto que não é número', fonte: main('    println("12a".toInt())'), excecao: 'Exception in thread "main" java.lang.NumberFormatException: For input string: "12a"' },
  { nome: 'índice fora da lista mutável', fonte: main('    val l = mutableListOf(1)\n    println(l[3])'), excecao: 'Exception in thread "main" java.lang.IndexOutOfBoundsException: Index 3 out of bounds for length 1' },
  { nome: 'índice fora do listOf', fonte: main('    val l = listOf(1, 2)\n    println(l[5])'), excecao: 'Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 5 out of bounds for length 2' },
  { nome: 'first da lista vazia', fonte: main('    val l = mutableListOf<Int>()\n    println(l.first())'), excecao: 'Exception in thread "main" java.util.NoSuchElementException: List is empty.' },
  { nome: 'require que falha', fonte: main('    val idade = -1\n    require(idade >= 0) { "idade negativa: $idade" }'), excecao: 'Exception in thread "main" java.lang.IllegalArgumentException: idade negativa: -1' },
  { nome: 'exceção do programa', fonte: 'class SemVaga(msg: String) : Exception(msg)\n' + main('    throw SemVaga("Tucano lotado")'), excecao: 'Exception in thread "main" SemVaga: Tucano lotado' },
  { nome: 'suspend fun main e funções suspensas', fonte: 'suspend fun dobro(x: Int): Int = x * 2\nsuspend fun somar(a: Int, b: Int): Int {\n    val x = dobro(a)\n    return x + dobro(b)\n}\nsuspend fun main() {\n    println(somar(1, 2))\n    val total = if (somar(1, 1) > 3) "muito" else "pouco"\n    println(total)\n    for (i in 1..2) println(dobro(i))\n    println(listOf(dobro(5), somar(2, 3)))\n}\n', saida: '6\nmuito\n2\n4\n[10, 10]\n' },
  { nome: 'exceção de função suspensa', fonte: 'suspend fun falha(): Int = throw IllegalStateException("sem vaga")\nsuspend fun main() {\n    try {\n        falha()\n    } catch (e: IllegalStateException) {\n        println("pegou: ${e.message}")\n    }\n    falha()\n}\n', excecao: 'Exception in thread "main" java.lang.IllegalStateException: sem vaga' },
];

describe('o simulador de Kotlin roda o que o kotlinc roda', () => {
  it.each(CASOS_DE_EXECUCAO.map(c => [c.nome, c] as const))('%s', (_n, c) => {
    const r = executarProgramaKotlin({ 'clube.kt': c.fonte }, 'clube.kt', c.entrada ?? []);
    if (c.saida !== undefined) {
      expect(r.erro).toBeNull();
      expect(r.saida).toBe(c.saida);
    } else {
      expect(r.erro?.split('\n')[0]).toBe(c.excecao);
    }
  });
});

describe('o simulador de Kotlin recusa o que o kotlinc recusa', () => {
  it.each(CASOS_DE_COMPILACAO.map(c => [c.nome, c] as const))('%s', (_n, c) => {
    const pasta = { 'clube.kt': c.fonte };
    const r = compilarKotlin(pasta);
    const primeiro = ordenarProblemas(r.problemas)[0];
    expect(primeiro ? problemaNoTerminal(primeiro, pasta) : '(compilou)').toBe(c.erro);
  });
});

/*
  No CI o `kotlinc` oficial está instalado, e cada caso compila nele também.
  As diferenças saem numa anotação só, que a API de Checks devolve.
*/
describe('o Kotlin de verdade concorda com o simulador', () => {
  it('em todos os casos', () => {
    if (!kotlinDisponivel()) return;
    const casos = [...CASOS_DE_COMPILACAO, ...CASOS_DE_EXECUCAO];
    const r = rodarNoKotlin(casos.map(c => ({ fonte: c.fonte, entrada: c.entrada })));
    const diferencas: string[] = [];
    casos.forEach((c, i) => {
      const obtido = c.erro !== undefined ? (r[i].erros[0] ?? '(compilou)') : c.saida !== undefined ? r[i].saida : r[i].excecao;
      const esperado = c.erro ?? c.saida ?? c.excecao;
      if (obtido !== esperado) diferencas.push(`${c.nome}: esperado ${JSON.stringify(esperado)}, o kotlinc deu ${JSON.stringify(obtido)}`);
    });
    if (diferencas.length) console.log(`::error title=Simulador de Kotlin::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 600000);
});
