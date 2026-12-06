/**
 * A biblioteca padrão do Kotlin da plataforma, escrita em Kotlin.
 *
 * É a decisão das bibliotecas do Dart, pelo mesmo motivo: as assinaturas
 * moram num lugar só, e o analisador as lê como lê o programa de quem
 * estuda. Uma segunda tabela em TypeScript discordaria da primeira no
 * primeiro parâmetro esquecido — `joinToString` com o `separator` nomeado
 * passaria num lado e não no outro.
 *
 * O corpo de cada função é `external`: a conta mora em TypeScript, em
 * `kotlinExecucao.ts`, e a anotação `@N("...")` diz qual. Só os arquivos
 * daqui podem escrever `external` (o leitor recusa no programa de quem
 * estuda).
 *
 * As **importações implícitas** são as do Kotlin: `kotlin`,
 * `kotlin.collections`, `kotlin.ranges`, `kotlin.text`, `kotlin.io` e
 * `kotlin.comparisons` valem sem `import`. `kotlin.math` não vale, e é
 * de propósito: `sqrt(2.0)` sem `import kotlin.math.sqrt` é "unresolved
 * reference" no `kotlinc`, e um simulador que aceitasse ensinaria um
 * programa que não compila no computador do clube.
 */

/* `java.lang` também vale sem `import` no Kotlin da JVM — é de lá que vem o `Void` do contrato da câmera. */
export const PACOTES_IMPLICITOS = ['kotlin', 'kotlin.collections', 'kotlin.ranges', 'kotlin.text', 'kotlin.io', 'kotlin.comparisons', 'java.lang'];

const KOTLIN = `package kotlin

open class Any {
  @N("any.equals") external open fun equals(other: Any?): Boolean
  @N("any.hashCode") external open fun hashCode(): Int
  @N("any.toString") external open fun toString(): String
}

class Nothing
object Unit

interface Comparable<in T> {
  fun compareTo(other: T): Int
}

interface CharSequence {
  @N("texto.tamanho") external val length: Int
}

abstract class Number {
  @N("num.toInt") external fun toInt(): Int
  @N("num.toLong") external fun toLong(): Long
  @N("num.toDouble") external fun toDouble(): Double
  @N("num.toFloat") external fun toFloat(): Float
}

class Int : Number, Comparable<Int> {
  @N("num.compareTo") external override fun compareTo(other: Int): Int
  @N("int.toChar") external fun toChar(): Char
  @N("num.toString") external override fun toString(): String
  @N("int.rem") external fun rem(other: Int): Int
  companion object {
    @N("int.max") external val MAX_VALUE: Int
    @N("int.min") external val MIN_VALUE: Int
  }
}

class Long : Number, Comparable<Long> {
  @N("num.compareTo") external override fun compareTo(other: Long): Int
  companion object {
    @N("long.max") external val MAX_VALUE: Long
  }
}

class Double : Number, Comparable<Double> {
  @N("num.compareTo") external override fun compareTo(other: Double): Int
  @N("double.isNaN") external fun isNaN(): Boolean
}

class Float : Number, Comparable<Float> {
  @N("num.compareTo") external override fun compareTo(other: Float): Int
}

class Boolean : Comparable<Boolean> {
  @N("bool.not") external fun not(): Boolean
  @N("num.compareTo") external override fun compareTo(other: Boolean): Int
}

class Char : Comparable<Char> {
  @N("char.code") external val code: Int
  @N("num.compareTo") external override fun compareTo(other: Char): Int
  @N("char.isDigit") external fun isDigit(): Boolean
  @N("char.isLetter") external fun isLetter(): Boolean
  @N("char.isLetterOrDigit") external fun isLetterOrDigit(): Boolean
  @N("char.isWhitespace") external fun isWhitespace(): Boolean
  @N("char.isUpperCase") external fun isUpperCase(): Boolean
  @N("char.isLowerCase") external fun isLowerCase(): Boolean
  @N("char.uppercase") external fun uppercase(): String
  @N("char.lowercase") external fun lowercase(): String
  @N("char.uppercaseChar") external fun uppercaseChar(): Char
  @N("char.lowercaseChar") external fun lowercaseChar(): Char
  @N("char.digitToInt") external fun digitToInt(): Int
}

class String : Comparable<String>, CharSequence {
  @N("texto.tamanho") external override val length: Int
  @N("texto.get") external operator fun get(index: Int): Char
  @N("texto.plus") external operator fun plus(other: Any?): String
  @N("texto.compareTo") external override fun compareTo(other: String): Int
}

class FloatArray {
  @N("lista.tamanho") external val size: Int
  @N("lista.get") external operator fun get(index: Int): Float
  @N("lista.set") external operator fun set(index: Int, value: Float): Unit
}

class Array<T> {
  @N("lista.tamanho") external val size: Int
  @N("lista.get") external operator fun get(index: Int): T
  @N("lista.set") external operator fun set(index: Int, value: T): Unit
}

data class Pair<out A, out B>(val first: A, val second: B) {
  @N("par.toString") external override fun toString(): String
}
data class Triple<out A, out B, out C>(val first: A, val second: B, val third: C) {
  @N("par.toString") external override fun toString(): String
}

abstract class Enum<E> : Comparable<E> {
  @N("enum.name") external val name: String
  @N("enum.ordinal") external val ordinal: Int
  @N("enum.compareTo") external override fun compareTo(other: E): Int
}

interface Lazy<out T> {
  @N("lazy.value") external val value: T
}

open class Throwable(open val message: String? = null) {
  @N("erro.toString") external override fun toString(): String
}
open class Exception(message: String? = null) : Throwable(message)
open class Error(message: String? = null) : Throwable(message)
open class RuntimeException(message: String? = null) : Exception(message)
open class IllegalArgumentException(message: String? = null) : RuntimeException(message)
open class IllegalStateException(message: String? = null) : RuntimeException(message)
open class SecurityException(message: String? = null) : RuntimeException(message)
open class NumberFormatException(message: String? = null) : IllegalArgumentException(message)
open class IndexOutOfBoundsException(message: String? = null) : RuntimeException(message)
open class ArithmeticException(message: String? = null) : RuntimeException(message)
open class NullPointerException(message: String? = null) : RuntimeException(message)
open class ClassCastException(message: String? = null) : RuntimeException(message)
open class UnsupportedOperationException(message: String? = null) : RuntimeException(message)
open class NoSuchElementException(message: String? = null) : RuntimeException(message)
open class ConcurrentModificationException(message: String? = null) : RuntimeException(message)
class NotImplementedError(message: String = "An operation is not implemented.") : Error(message)
class UninitializedPropertyAccessException(message: String? = null) : RuntimeException(message)
open class ArrayIndexOutOfBoundsException(message: String? = null) : IndexOutOfBoundsException(message)
open class StringIndexOutOfBoundsException(message: String? = null) : IndexOutOfBoundsException(message)
class StackOverflowError(message: String? = null) : Error(message)

@N("io.println") external fun println(message: Any?): Unit
@N("io.println0") external fun println(): Unit
@N("io.print") external fun print(message: Any?): Unit

@N("kt.error") external fun error(message: Any): Nothing
@N("kt.TODO") external fun TODO(): Nothing
@N("kt.TODO") external fun TODO(reason: String): Nothing
@N("kt.require") external fun require(value: Boolean): Unit
@N("kt.requireMsg") external fun require(value: Boolean, lazyMessage: () -> Any): Unit
@N("kt.check") external fun check(value: Boolean): Unit
@N("kt.checkMsg") external fun check(value: Boolean, lazyMessage: () -> Any): Unit
@N("kt.requireNotNull") external fun <T : Any> requireNotNull(value: T?): T
@N("kt.lazy") external fun <T> lazy(initializer: () -> T): Lazy<T>
@N("kt.repeat") external fun repeat(times: Int, action: (Int) -> Unit): Unit
@N("kt.to") external infix fun <A, B> A.to(that: B): Pair<A, B>

@N("kt.let") external fun <T, R> T.let(block: (T) -> R): R
@N("kt.also") external fun <T> T.also(block: (T) -> Unit): T
@N("kt.apply") external fun <T> T.apply(block: T.() -> Unit): T
@N("kt.run") external fun <T, R> T.run(block: T.() -> R): R
@N("kt.runSolto") external fun <R> run(block: () -> R): R
@N("kt.with") external fun <T, R> with(receiver: T, block: T.() -> R): R
@N("kt.takeIf") external fun <T> T.takeIf(predicate: (T) -> Boolean): T?
@N("kt.takeUnless") external fun <T> T.takeUnless(predicate: (T) -> Boolean): T?

@N("kt.toString") external fun Any?.toString(): String
@N("kt.arrayOf") external fun <T> arrayOf(vararg elements: T): Array<T>

`;

const COLECOES = `package kotlin.collections

interface Iterable<out T> {
  @N("iter.iterator") external operator fun iterator(): Iterator<T>
}
interface Iterator<out T> {
  @N("iter.next") external operator fun next(): T
  @N("iter.hasNext") external operator fun hasNext(): Boolean
}
interface Collection<out E> : Iterable<E> {
  @N("lista.tamanho") external val size: Int
  @N("lista.isEmpty") external fun isEmpty(): Boolean
  @N("lista.contains") external operator fun contains(element: @UnsafeVariance E): Boolean
}
interface List<out E> : Collection<E> {
  @N("lista.get") external operator fun get(index: Int): E
  @N("lista.indexOf") external fun indexOf(element: @UnsafeVariance E): Int
  @N("lista.subList") external fun subList(fromIndex: Int, toIndex: Int): List<E>
}
interface MutableIterable<out T> : Iterable<T>
interface MutableCollection<E> : Collection<E>, MutableIterable<E> {
  @N("lista.add") external fun add(element: E): Boolean
  @N("lista.remove") external fun remove(element: E): Boolean
  @N("lista.addAll") external fun addAll(elements: Collection<E>): Boolean
  @N("lista.clear") external fun clear(): Unit
}
interface MutableList<E> : List<E>, MutableCollection<E> {
  @N("lista.addEm") external fun add(index: Int, element: E): Unit
  @N("lista.removeAt") external fun removeAt(index: Int): E
  @N("lista.set") external operator fun set(index: Int, element: E): E
}
class ArrayList<E> : MutableList<E>
interface Set<out E> : Collection<E>
interface MutableSet<E> : Set<E>, MutableCollection<E>
interface Map<K, out V> {
  @N("mapa.tamanho") external val size: Int
  @N("mapa.keys") external val keys: Set<K>
  @N("mapa.values") external val values: Collection<V>
  @N("mapa.entries") external val entries: Set<Map.Entry<K, V>>
  @N("mapa.get") external operator fun get(key: K): V?
  @N("mapa.containsKey") external fun containsKey(key: K): Boolean
  @N("mapa.containsValue") external fun containsValue(value: @UnsafeVariance V): Boolean
  @N("mapa.isEmpty") external fun isEmpty(): Boolean
  @N("mapa.getOrDefault") external fun getOrDefault(key: K, defaultValue: @UnsafeVariance V): V
  interface Entry<out K, out V> {
    @N("entrada.key") external val key: K
    @N("entrada.value") external val value: V
  }
}
interface MutableMap<K, V> : Map<K, V> {
  @N("mapa.put") external fun put(key: K, value: V): V?
  @N("mapa.remove") external fun remove(key: K): V?
  @N("mapa.clear") external fun clear(): Unit
}
data class IndexedValue<out T>(val index: Int, val value: T)

@N("lista.de") external fun <T> listOf(vararg elements: T): List<T>
@N("lista.de") external fun <T> emptyList(): List<T>
@N("lista.deNaoNulos") external fun <T : Any> listOfNotNull(vararg elements: T?): List<T>
@N("lista.mutavel") external fun <T> mutableListOf(vararg elements: T): MutableList<T>
@N("lista.mutavel") external fun <T> arrayListOf(vararg elements: T): ArrayList<T>
@N("lista.gerada") external fun <T> List(size: Int, init: (Int) -> T): List<T>
@N("lista.geradaMutavel") external fun <T> MutableList(size: Int, init: (Int) -> T): MutableList<T>
@N("conjunto.de") external fun <T> setOf(vararg elements: T): Set<T>
@N("conjunto.de") external fun <T> emptySet(): Set<T>
@N("conjunto.mutavel") external fun <T> mutableSetOf(vararg elements: T): MutableSet<T>
@N("mapa.de") external fun <K, V> mapOf(vararg pairs: Pair<K, V>): Map<K, V>
@N("mapa.de") external fun <K, V> emptyMap(): Map<K, V>
@N("mapa.mutavel") external fun <K, V> mutableMapOf(vararg pairs: Pair<K, V>): MutableMap<K, V>

@N("col.indices") external val Collection<*>.indices: IntRange
@N("col.lastIndex") external val <T> List<T>.lastIndex: Int
@N("col.isNotEmpty") external fun <T> Collection<T>.isNotEmpty(): Boolean
@N("col.isNullOrEmpty") external fun <T> Collection<T>?.isNullOrEmpty(): Boolean
@N("col.orEmpty") external fun <T> List<T>?.orEmpty(): List<T>
@N("col.getOrNull") external fun <T> List<T>.getOrNull(index: Int): T?
@N("col.getOrElse") external fun <T> List<T>.getOrElse(index: Int, defaultValue: (Int) -> T): T
@N("col.first") external fun <T> List<T>.first(): T
@N("col.last") external fun <T> List<T>.last(): T
@N("col.firstOrNull") external fun <T> List<T>.firstOrNull(): T?
@N("col.lastOrNull") external fun <T> List<T>.lastOrNull(): T?
@N("col.firstPred") external fun <T> Iterable<T>.first(predicate: (T) -> Boolean): T
@N("col.firstOrNullPred") external fun <T> Iterable<T>.firstOrNull(predicate: (T) -> Boolean): T?
@N("col.lastPred") external fun <T> List<T>.last(predicate: (T) -> Boolean): T
@N("col.firstOrNullPred") external fun <T> Iterable<T>.find(predicate: (T) -> Boolean): T?
@N("col.forEach") external fun <T> Iterable<T>.forEach(action: (T) -> Unit): Unit
@N("col.forEachIndexed") external fun <T> Iterable<T>.forEachIndexed(action: (index: Int, T) -> Unit): Unit
@N("col.map") external fun <T, R> Iterable<T>.map(transform: (T) -> R): List<R>
@N("col.mapIndexed") external fun <T, R> Iterable<T>.mapIndexed(transform: (index: Int, T) -> R): List<R>
@N("col.mapNotNull") external fun <T, R : Any> Iterable<T>.mapNotNull(transform: (T) -> R?): List<R>
@N("col.flatMap") external fun <T, R> Iterable<T>.flatMap(transform: (T) -> Iterable<R>): List<R>
@N("col.filter") external fun <T> Iterable<T>.filter(predicate: (T) -> Boolean): List<T>
@N("col.filterNot") external fun <T> Iterable<T>.filterNot(predicate: (T) -> Boolean): List<T>
@N("col.filterIndexed") external fun <T> Iterable<T>.filterIndexed(predicate: (index: Int, T) -> Boolean): List<T>
@N("col.filterNotNull") external fun <T : Any> Iterable<T?>.filterNotNull(): List<T>
@N("col.any0") external fun <T> Iterable<T>.any(): Boolean
@N("col.any") external fun <T> Iterable<T>.any(predicate: (T) -> Boolean): Boolean
@N("col.all") external fun <T> Iterable<T>.all(predicate: (T) -> Boolean): Boolean
@N("col.none0") external fun <T> Iterable<T>.none(): Boolean
@N("col.none") external fun <T> Iterable<T>.none(predicate: (T) -> Boolean): Boolean
@N("col.count0") external fun <T> Collection<T>.count(): Int
@N("col.count") external fun <T> Iterable<T>.count(predicate: (T) -> Boolean): Int
@N("col.somaInt") external fun Iterable<Int>.sum(): Int
@N("col.somaDouble") external fun Iterable<Double>.sum(): Double
@N("col.somaDeInt") external fun <T> Iterable<T>.sumOf(selector: (T) -> Int): Int
@N("col.somaDeDouble") external fun <T> Iterable<T>.sumOf(selector: (T) -> Double): Double
@N("col.media") external fun Iterable<Int>.average(): Double
@N("col.media") external fun Iterable<Double>.average(): Double
@N("col.max") external fun <T : Comparable<T>> Iterable<T>.max(): T
@N("col.min") external fun <T : Comparable<T>> Iterable<T>.min(): T
@N("col.maxOrNull") external fun <T : Comparable<T>> Iterable<T>.maxOrNull(): T?
@N("col.minOrNull") external fun <T : Comparable<T>> Iterable<T>.minOrNull(): T?
@N("col.maxBy") external fun <T, R : Comparable<R>> Iterable<T>.maxBy(selector: (T) -> R): T
@N("col.minBy") external fun <T, R : Comparable<R>> Iterable<T>.minBy(selector: (T) -> R): T
@N("col.maxByOrNull") external fun <T, R : Comparable<R>> Iterable<T>.maxByOrNull(selector: (T) -> R): T?
@N("col.minByOrNull") external fun <T, R : Comparable<R>> Iterable<T>.minByOrNull(selector: (T) -> R): T?
@N("col.sorted") external fun <T : Comparable<T>> Iterable<T>.sorted(): List<T>
@N("col.sortedDescending") external fun <T : Comparable<T>> Iterable<T>.sortedDescending(): List<T>
@N("col.sortedBy") external fun <T, R : Comparable<R>> Iterable<T>.sortedBy(selector: (T) -> R?): List<T>
@N("col.sortedByDescending") external fun <T, R : Comparable<R>> Iterable<T>.sortedByDescending(selector: (T) -> R?): List<T>
@N("col.reversed") external fun <T> Iterable<T>.reversed(): List<T>
@N("col.distinct") external fun <T> Iterable<T>.distinct(): List<T>
@N("col.take") external fun <T> Iterable<T>.take(n: Int): List<T>
@N("col.drop") external fun <T> Iterable<T>.drop(n: Int): List<T>
@N("col.chunked") external fun <T> Iterable<T>.chunked(size: Int): List<List<T>>
@N("col.toList") external fun <T> Iterable<T>.toList(): List<T>
@N("col.toMutableList") external fun <T> Iterable<T>.toMutableList(): MutableList<T>
@N("col.toSet") external fun <T> Iterable<T>.toSet(): Set<T>
@N("col.toMutableSet") external fun <T> Iterable<T>.toMutableSet(): MutableSet<T>
@N("col.withIndex") external fun <T> Iterable<T>.withIndex(): Iterable<IndexedValue<T>>
@N("col.zip") external infix fun <T, R> Iterable<T>.zip(other: Iterable<R>): List<Pair<T, R>>
@N("col.groupBy") external fun <T, K> Iterable<T>.groupBy(keySelector: (T) -> K): Map<K, List<T>>
@N("col.associateBy") external fun <T, K> Iterable<T>.associateBy(keySelector: (T) -> K): Map<K, T>
@N("col.associate") external fun <T, K, V> Iterable<T>.associate(transform: (T) -> Pair<K, V>): Map<K, V>
@N("col.associateWith") external fun <K, V> Iterable<K>.associateWith(valueSelector: (K) -> V): Map<K, V>
@N("col.partition") external fun <T> Iterable<T>.partition(predicate: (T) -> Boolean): Pair<List<T>, List<T>>
@N("col.joinToString") external fun <T> Iterable<T>.joinToString(separator: CharSequence = ", ", prefix: CharSequence = "", postfix: CharSequence = "", transform: ((T) -> CharSequence)? = null): String
@N("col.plus") external operator fun <T> Collection<T>.plus(element: T): List<T>
@N("col.plusAll") external operator fun <T> Collection<T>.plus(elements: Iterable<T>): List<T>
@N("col.minus") external operator fun <T> Iterable<T>.minus(element: T): List<T>
@N("col.contains") external operator fun <T> Iterable<T>.contains(element: T): Boolean
@N("col.indexOfFirst") external fun <T> List<T>.indexOfFirst(predicate: (T) -> Boolean): Int
@N("col.removeAll") external fun <T> MutableList<T>.removeAll(predicate: (T) -> Boolean): Boolean
@N("col.removeLast") external fun <T> MutableList<T>.removeLast(): T
@N("col.sort") external fun <T : Comparable<T>> MutableList<T>.sort(): Unit
@N("col.sortBy") external fun <T, R : Comparable<R>> MutableList<T>.sortBy(selector: (T) -> R?): Unit
@N("col.toMap") external fun <K, V> Iterable<Pair<K, V>>.toMap(): Map<K, V>

@N("entrada.componente1") external operator fun <K, V> Map.Entry<K, V>.component1(): K
@N("entrada.componente2") external operator fun <K, V> Map.Entry<K, V>.component2(): V
@N("mapa.forEach") external fun <K, V> Map<K, V>.forEach(action: (Map.Entry<K, V>) -> Unit): Unit
@N("mapa.map") external fun <K, V, R> Map<K, V>.map(transform: (Map.Entry<K, V>) -> R): List<R>
@N("mapa.filter") external fun <K, V> Map<K, V>.filter(predicate: (Map.Entry<K, V>) -> Boolean): Map<K, V>
@N("mapa.getValue") external fun <K, V> Map<K, V>.getValue(key: K): V
@N("mapa.getOrElse") external fun <K, V> Map<K, V>.getOrElse(key: K, defaultValue: () -> V): V
@N("mapa.isNotEmpty") external fun <K, V> Map<K, V>.isNotEmpty(): Boolean
@N("mapa.toList") external fun <K, V> Map<K, V>.toList(): List<Pair<K, V>>
@N("mapa.set") external operator fun <K, V> MutableMap<K, V>.set(key: K, value: V): Unit
@N("mapa.getOrPut") external fun <K, V> MutableMap<K, V>.getOrPut(key: K, defaultValue: () -> V): V
@N("mapa.contains") external operator fun <K, V> Map<out K, V>.contains(key: K): Boolean
`;

const INTERVALOS = `package kotlin.ranges

open class IntProgression : Iterable<Int> {
  @N("intervalo.first") external val first: Int
  @N("intervalo.last") external val last: Int
  @N("intervalo.passo") external val step: Int
}
class IntRange : IntProgression {
  @N("intervalo.contains") external operator fun contains(value: Int): Boolean
}
class CharRange : Iterable<Char> {
  @N("intervalo.contains") external operator fun contains(value: Char): Boolean
}

@N("intervalo.ate") external operator fun Int.rangeTo(other: Int): IntRange
@N("intervalo.ateExclusivo") external operator fun Int.rangeUntil(other: Int): IntRange
@N("intervalo.charAte") external operator fun Char.rangeTo(other: Char): CharRange
@N("intervalo.until") external infix fun Int.until(to: Int): IntRange
@N("intervalo.downTo") external infix fun Int.downTo(to: Int): IntProgression
@N("intervalo.step") external infix fun IntProgression.step(step: Int): IntProgression
@N("intervalo.reversed") external fun IntProgression.reversed(): IntProgression
@N("num.coerceIn") external fun Int.coerceIn(minimumValue: Int, maximumValue: Int): Int
@N("num.coerceIn") external fun Double.coerceIn(minimumValue: Double, maximumValue: Double): Double
@N("num.coerceAtLeast") external fun Int.coerceAtLeast(minimumValue: Int): Int
@N("num.coerceAtMost") external fun Int.coerceAtMost(maximumValue: Int): Int
@N("num.coerceAtLeast") external fun Double.coerceAtLeast(minimumValue: Double): Double
@N("num.coerceAtMost") external fun Double.coerceAtMost(maximumValue: Double): Double
`;

const TEXTO = `package kotlin.text

class StringBuilder : CharSequence {
  @N("sb.append") external fun append(value: Any?): StringBuilder
  @N("sb.toString") external override fun toString(): String
}
@N("sb.novo") external fun buildString(builderAction: StringBuilder.() -> Unit): String

@N("texto.uppercase") external fun String.uppercase(): String
@N("texto.lowercase") external fun String.lowercase(): String
@N("texto.trim") external fun String.trim(): String
@N("texto.isEmpty") external fun CharSequence.isEmpty(): Boolean
@N("texto.isNotEmpty") external fun CharSequence.isNotEmpty(): Boolean
@N("texto.isBlank") external fun CharSequence.isBlank(): Boolean
@N("texto.isNotBlank") external fun CharSequence.isNotBlank(): Boolean
@N("texto.isNullOrEmpty") external fun CharSequence?.isNullOrEmpty(): Boolean
@N("texto.isNullOrBlank") external fun CharSequence?.isNullOrBlank(): Boolean
@N("texto.orEmpty") external fun String?.orEmpty(): String
@N("texto.contains") external operator fun CharSequence.contains(other: CharSequence, ignoreCase: Boolean = false): Boolean
@N("texto.containsChar") external operator fun CharSequence.contains(char: Char, ignoreCase: Boolean = false): Boolean
@N("texto.startsWith") external fun String.startsWith(prefix: String, ignoreCase: Boolean = false): Boolean
@N("texto.endsWith") external fun String.endsWith(suffix: String, ignoreCase: Boolean = false): Boolean
@N("texto.equals") external fun String?.equals(other: String?, ignoreCase: Boolean = false): Boolean
@N("texto.split") external fun CharSequence.split(vararg delimiters: String, ignoreCase: Boolean = false, limit: Int = 0): List<String>
@N("texto.lines") external fun CharSequence.lines(): List<String>
@N("texto.replace") external fun String.replace(oldValue: String, newValue: String, ignoreCase: Boolean = false): String
@N("texto.substring") external fun String.substring(startIndex: Int): String
@N("texto.substring2") external fun String.substring(startIndex: Int, endIndex: Int): String
@N("texto.take") external fun String.take(n: Int): String
@N("texto.drop") external fun String.drop(n: Int): String
@N("texto.repeat") external fun CharSequence.repeat(n: Int): String
@N("texto.reversed") external fun String.reversed(): String
@N("texto.padStart") external fun String.padStart(length: Int, padChar: Char = ' '): String
@N("texto.padEnd") external fun String.padEnd(length: Int, padChar: Char = ' '): String
@N("texto.indexOf") external fun CharSequence.indexOf(string: String, startIndex: Int = 0, ignoreCase: Boolean = false): Int
@N("texto.first") external fun CharSequence.first(): Char
@N("texto.last") external fun CharSequence.last(): Char
@N("texto.toInt") external fun String.toInt(): Int
@N("texto.toIntOrNull") external fun String.toIntOrNull(): Int?
@N("texto.toLong") external fun String.toLong(): Long
@N("texto.toDouble") external fun String.toDouble(): Double
@N("texto.toDoubleOrNull") external fun String.toDoubleOrNull(): Double?
@N("texto.toCharArray") external fun String.toList(): List<Char>
@N("texto.format") external fun String.format(vararg args: Any?): String
@N("texto.capitalizar") external fun String.replaceFirstChar(transform: (Char) -> CharSequence): String
@N("texto.count") external fun CharSequence.count(predicate: (Char) -> Boolean): Int
@N("texto.filter") external fun String.filter(predicate: (Char) -> Boolean): String
@N("texto.all") external fun CharSequence.all(predicate: (Char) -> Boolean): Boolean
@N("texto.any") external fun CharSequence.any(predicate: (Char) -> Boolean): Boolean
@N("texto.forEach") external fun CharSequence.forEach(action: (Char) -> Unit): Unit
@N("texto.indices") external val CharSequence.indices: IntRange
@N("texto.ultimoIndice") external val CharSequence.lastIndex: Int
@N("texto.iterator") external operator fun CharSequence.iterator(): Iterator<Char>
@N("texto.trimIndent") external fun String.trimIndent(): String
`;

const JAVA_LANG = `package java.lang

class Void
`;

const IO = `package kotlin.io

class ReadAfterEOFException(message: String? = null) : RuntimeException(message)

@N("io.readln") external fun readln(): String
@N("io.readlnOrNull") external fun readlnOrNull(): String?
`;

const COMPARACOES = `package kotlin.comparisons

@N("cmp.maxOf") external fun <T : Comparable<T>> maxOf(a: T, b: T): T
@N("cmp.minOf") external fun <T : Comparable<T>> minOf(a: T, b: T): T
@N("cmp.maxOf3") external fun <T : Comparable<T>> maxOf(a: T, b: T, c: T): T
@N("cmp.minOf3") external fun <T : Comparable<T>> minOf(a: T, b: T, c: T): T
`;

const MATEMATICA = `package kotlin.math

@N("mat.PI") external val PI: Double
@N("mat.E") external val E: Double
@N("mat.sqrt") external fun sqrt(x: Double): Double
@N("mat.abs") external fun abs(x: Int): Int
@N("mat.abs") external fun abs(x: Double): Double
@N("mat.round") external fun round(x: Double): Double
@N("mat.floor") external fun floor(x: Double): Double
@N("mat.ceil") external fun ceil(x: Double): Double
@N("mat.max") external fun max(a: Int, b: Int): Int
@N("mat.max") external fun max(a: Double, b: Double): Double
@N("mat.min") external fun min(a: Int, b: Int): Int
@N("mat.min") external fun min(a: Double, b: Double): Double
@N("mat.pow") external fun Double.pow(x: Double): Double
@N("mat.powInt") external fun Double.pow(n: Int): Double
@N("mat.roundToInt") external fun Double.roundToInt(): Int
@N("mat.roundToInt") external fun Float.roundToInt(): Int
@N("mat.absoluteValue") external val Int.absoluteValue: Int
@N("mat.absoluteValue") external val Double.absoluteValue: Double
`;

/** Os arquivos da biblioteca, pelo pacote que declaram. */
export const BIBLIOTECAS_KOTLIN: Record<string, string> = {
  'kotlin': KOTLIN,
  'kotlin.collections': COLECOES,
  'kotlin.ranges': INTERVALOS,
  'kotlin.text': TEXTO,
  'kotlin.io': IO,
  'java.lang': JAVA_LANG,
  'kotlin.comparisons': COMPARACOES,
  'kotlin.math': MATEMATICA,
};

/**
 * Onde cada exceção da biblioteca mora no Java, que é como a JVM a escreve
 * na primeira linha do erro: `java.lang.NumberFormatException`.
 */
export const PACOTE_JAVA_DA_EXCECAO: Record<string, string> = {
  Throwable: 'java.lang', Exception: 'java.lang', Error: 'java.lang', RuntimeException: 'java.lang',
  IllegalArgumentException: 'java.lang', IllegalStateException: 'java.lang', SecurityException: 'java.lang', NumberFormatException: 'java.lang',
  IndexOutOfBoundsException: 'java.lang', ArithmeticException: 'java.lang', NullPointerException: 'java.lang',
  ClassCastException: 'java.lang', UnsupportedOperationException: 'java.lang', NoSuchElementException: 'java.util',
  ConcurrentModificationException: 'java.util', NotImplementedError: 'kotlin', UninitializedPropertyAccessException: 'kotlin',
  ArrayIndexOutOfBoundsException: 'java.lang', StringIndexOutOfBoundsException: 'java.lang', StackOverflowError: 'java.lang',
  ReadAfterEOFException: 'kotlin.io',
  IOException: 'java.io', FileNotFoundException: 'java.io', UnknownHostException: 'java.net', NetworkOnMainThreadException: 'android.os', JSONException: 'org.json',
};
