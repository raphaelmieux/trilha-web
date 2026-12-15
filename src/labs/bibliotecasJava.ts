/**
 * A biblioteca do Java que o simulador conhece, escrita em Java.
 *
 * É lida pelo mesmo leitor e conferida pelo mesmo analisador do programa de
 * quem estuda — pela razão das bibliotecas do Dart, do Kotlin, do Swift e do
 * C#: escrita em TypeScript ela seria uma segunda fonte de tipos, e o
 * parâmetro a mais ou a sobrecarga esquecida sairiam com uma mensagem que o
 * `javac` não dá. O que não se escreve em Java (a saída, o texto, as
 * coleções) é `native`, e o corpo mora em `javaNativos.ts`.
 *
 * A ordem das sobrecargas é a do JDK: o `javac` lista os candidatos nessa
 * ordem quando nenhum serve, e a lista do `println` é a primeira que todo
 * mundo vê.
 *
 * Os genéricos são os do JDK, com os limites simplificados onde o limite
 * não muda nenhuma mensagem que a vereda mostra.
 */

export const BIBLIOTECAS_JAVA: Record<string, string> = {
  'java.lang': `package java.lang;

public class Object {
    public Object() {}
    public native boolean equals(Object obj);
    public native int hashCode();
    public native String toString();
    public final native Class<?> getClass();
}

public final class Class<T> {
    public native String getName();
    public native String getSimpleName();
    public static native Class<?> forName(String className) throws ClassNotFoundException;
}

public interface Comparable<T> {
    int compareTo(T o);
}

public interface Iterable<T> {
    java.util.Iterator<T> iterator();
    default void forEach(java.util.function.Consumer<? super T> action) {
        java.util.Iterator<T> it = iterator();
        while (it.hasNext()) action.accept(it.next());
    }
}

public interface CharSequence {
    int length();
    char charAt(int index);
    boolean isEmpty();
    String toString();
}

public interface Runnable {
    void run();
}

public interface AutoCloseable {
    void close() throws Exception;
}

public interface Appendable {}

public final class String implements CharSequence, Comparable<String> {
    public String() {}
    public String(String original) {}
    public String(char[] value) {}
    public native int length();
    public native boolean isEmpty();
    public native char charAt(int index);
    public native boolean equals(Object anObject);
    public native boolean equalsIgnoreCase(String anotherString);
    public native int compareTo(String anotherString);
    public native int compareToIgnoreCase(String str);
    public native boolean startsWith(String prefix);
    public native boolean endsWith(String suffix);
    public native int hashCode();
    public native int indexOf(int ch);
    public native int indexOf(String str);
    public native int indexOf(String str, int fromIndex);
    public native int lastIndexOf(int ch);
    public native int lastIndexOf(String str);
    public native String substring(int beginIndex);
    public native String substring(int beginIndex, int endIndex);
    public native String concat(String str);
    public native String replace(char oldChar, char newChar);
    public native boolean matches(String regex);
    public native boolean contains(CharSequence s);
    public native String replaceAll(String regex, String replacement);
    public native String replace(CharSequence target, CharSequence replacement);
    public native String[] split(String regex);
    public static native String join(CharSequence delimiter, CharSequence... elements);
    public static native String join(CharSequence delimiter, Iterable<? extends CharSequence> elements);
    public native String toLowerCase();
    public native String toUpperCase();
    public native String trim();
    public native String strip();
    public native boolean isBlank();
    public native String repeat(int count);
    public native String toString();
    public native char[] toCharArray();
    public static native String format(String format, Object... args);
    public native String formatted(Object... args);
    public static native String valueOf(Object obj);
    public static native String valueOf(char[] data);
    public static native String valueOf(boolean b);
    public static native String valueOf(char c);
    public static native String valueOf(int i);
    public static native String valueOf(long l);
    public static native String valueOf(float f);
    public static native String valueOf(double d);
    public native String intern();
}

public final class StringBuilder implements CharSequence, Comparable<StringBuilder> {
    public StringBuilder() {}
    public StringBuilder(int capacity) {}
    public StringBuilder(String str) {}
    public native int compareTo(StringBuilder another);
    public native StringBuilder append(Object obj);
    public native StringBuilder append(String str);
    public native StringBuilder append(CharSequence s);
    public native StringBuilder append(char[] str);
    public native StringBuilder append(boolean b);
    public native StringBuilder append(char c);
    public native StringBuilder append(int i);
    public native StringBuilder append(long lng);
    public native StringBuilder append(float f);
    public native StringBuilder append(double d);
    public native StringBuilder deleteCharAt(int index);
    public native StringBuilder insert(int offset, String str);
    public native StringBuilder insert(int offset, char c);
    public native StringBuilder insert(int offset, int i);
    public native StringBuilder reverse();
    public native void setLength(int newLength);
    public native int length();
    public native char charAt(int index);
    public native boolean isEmpty();
    public native int indexOf(String str);
    public native String toString();
}

public final class Math {
    public static final double E = 2.718281828459045;
    public static final double PI = 3.141592653589793;
    public static native double sqrt(double a);
    public static native double cbrt(double a);
    public static native double pow(double a, double b);
    public static native double floor(double a);
    public static native double ceil(double a);
    public static native double rint(double a);
    public static native int round(float a);
    public static native long round(double a);
    public static native double random();
    public static native int abs(int a);
    public static native long abs(long a);
    public static native float abs(float a);
    public static native double abs(double a);
    public static native int max(int a, int b);
    public static native long max(long a, long b);
    public static native float max(float a, float b);
    public static native double max(double a, double b);
    public static native int min(int a, int b);
    public static native long min(long a, long b);
    public static native float min(float a, float b);
    public static native double min(double a, double b);
    public static native int floorDiv(int x, int y);
    public static native int floorMod(int x, int y);
    public static native double hypot(double x, double y);
    public static native double log(double a);
    public static native double log10(double a);
    public static native double sin(double a);
    public static native double cos(double a);
    public static native double tan(double a);
    public static native int addExact(int x, int y);
    public static native int multiplyExact(int x, int y);
    public static native int toIntExact(long value);
}

public abstract class Number {
    public abstract int intValue();
    public abstract long longValue();
    public abstract float floatValue();
    public abstract double doubleValue();
}

public final class Integer extends Number implements Comparable<Integer> {
    public static final int MIN_VALUE = -2147483648;
    public static final int MAX_VALUE = 2147483647;
    public static native String toString(int i);
    public static native String toBinaryString(int i);
    public static native String toHexString(int i);
    public static native int parseInt(String s) throws NumberFormatException;
    public static native Integer valueOf(String s) throws NumberFormatException;
    public static native Integer valueOf(int i);
    public native int intValue();
    public native long longValue();
    public native float floatValue();
    public native double doubleValue();
    public native String toString();
    public native int hashCode();
    public native boolean equals(Object obj);
    public native int compareTo(Integer anotherInteger);
    public static native int compare(int x, int y);
    public static native int sum(int a, int b);
    public static native int max(int a, int b);
    public static native int min(int a, int b);
}

public final class Long extends Number implements Comparable<Long> {
    public static final long MIN_VALUE = -9223372036854775808L;
    public static final long MAX_VALUE = 9223372036854775807L;
    public static native String toString(long i);
    public static native long parseLong(String s) throws NumberFormatException;
    public static native Long valueOf(String s) throws NumberFormatException;
    public static native Long valueOf(long l);
    public native int intValue();
    public native long longValue();
    public native float floatValue();
    public native double doubleValue();
    public native String toString();
    public native int hashCode();
    public native boolean equals(Object obj);
    public native int compareTo(Long anotherLong);
    public static native int compare(long x, long y);
    public static native long sum(long a, long b);
}

public final class Double extends Number implements Comparable<Double> {
    public static final double POSITIVE_INFINITY = 1.0 / 0.0;
    public static final double NEGATIVE_INFINITY = -1.0 / 0.0;
    public static final double NaN = 0.0d / 0.0;
    public static final double MAX_VALUE = 1.7976931348623157E308;
    public static final double MIN_VALUE = 4.9E-324;
    public static native String toString(double d);
    public static native Double valueOf(String s) throws NumberFormatException;
    public static native Double valueOf(double d);
    public static native double parseDouble(String s) throws NumberFormatException;
    public static native boolean isNaN(double v);
    public static native boolean isInfinite(double v);
    public native boolean isNaN();
    public native int intValue();
    public native long longValue();
    public native float floatValue();
    public native double doubleValue();
    public native String toString();
    public native int hashCode();
    public native boolean equals(Object obj);
    public native int compareTo(Double anotherDouble);
    public static native int compare(double d1, double d2);
    public static native double sum(double a, double b);
    public static native double max(double a, double b);
    public static native double min(double a, double b);
}

public final class Float extends Number implements Comparable<Float> {
    public static native float parseFloat(String s) throws NumberFormatException;
    public static native Float valueOf(float f);
    public native int intValue();
    public native long longValue();
    public native float floatValue();
    public native double doubleValue();
    public native String toString();
    public native int hashCode();
    public native boolean equals(Object obj);
    public native int compareTo(Float anotherFloat);
}

public final class Short extends Number implements Comparable<Short> {
    public static native Short valueOf(short s);
    public native int intValue();
    public native long longValue();
    public native float floatValue();
    public native double doubleValue();
    public native int compareTo(Short anotherShort);
}

public final class Byte extends Number implements Comparable<Byte> {
    public static native Byte valueOf(byte b);
    public native int intValue();
    public native long longValue();
    public native float floatValue();
    public native double doubleValue();
    public native int compareTo(Byte anotherByte);
}

public final class Boolean implements Comparable<Boolean> {
    public static final Boolean TRUE = true;
    public static final Boolean FALSE = false;
    public static native boolean parseBoolean(String s);
    public native boolean booleanValue();
    public static native Boolean valueOf(boolean b);
    public static native Boolean valueOf(String s);
    public static native String toString(boolean b);
    public native String toString();
    public native int hashCode();
    public native boolean equals(Object obj);
    public native int compareTo(Boolean b);
}

public final class Character implements Comparable<Character> {
    public static native Character valueOf(char c);
    public native char charValue();
    public native int hashCode();
    public native boolean equals(Object obj);
    public native String toString();
    public static native String toString(char c);
    public native int compareTo(Character anotherCharacter);
    public static native boolean isLowerCase(char ch);
    public static native boolean isUpperCase(char ch);
    public static native boolean isDigit(char ch);
    public static native boolean isLetter(char ch);
    public static native boolean isLetterOrDigit(char ch);
    public static native boolean isAlphabetic(int codePoint);
    public static native boolean isWhitespace(char ch);
    public static native char toLowerCase(char ch);
    public static native char toUpperCase(char ch);
    public static native int getNumericValue(char ch);
}

public final class System {
    public static final java.io.InputStream in = null;
    public static final java.io.PrintStream out = null;
    public static final java.io.PrintStream err = null;
    public static native long currentTimeMillis();
    public static native long nanoTime();
    public static native void exit(int status);
    public static native String lineSeparator();
    public static native String getenv(String name);
}

public class Thread implements Runnable {
    public native void run();
    public static native void sleep(long millis) throws InterruptedException;
}

public abstract class Enum<E> implements Comparable<E> {
    public final native String name();
    public final native int ordinal();
    public native String toString();
    public final native int compareTo(E o);
    public final native boolean equals(Object other);
    public final native int hashCode();
}

public abstract class Record {
    public abstract boolean equals(Object obj);
    public abstract int hashCode();
    public abstract String toString();
}

public @interface Override {}
public @interface FunctionalInterface {}
public @interface Deprecated {}
public @interface SuppressWarnings {}
public @interface SafeVarargs {}

public class Throwable {
    private String detailMessage;
    private Throwable cause;
    public Throwable() {}
    public Throwable(String message) { detailMessage = message; }
    public Throwable(String message, Throwable cause) { detailMessage = message; this.cause = cause; }
    public Throwable(Throwable cause) { detailMessage = cause == null ? null : cause.toString(); this.cause = cause; }
    public String getMessage() { return detailMessage; }
    public String getLocalizedMessage() { return getMessage(); }
    public Throwable getCause() { return cause; }
    public Throwable initCause(Throwable cause) { this.cause = cause; return this; }
    public String toString() {
        String s = getClass().getName();
        String message = getLocalizedMessage();
        return (message != null) ? (s + ": " + message) : s;
    }
    public native void printStackTrace();
    public final native void addSuppressed(Throwable exception);
    public final native Throwable[] getSuppressed();
}

public class Exception extends Throwable {
    public Exception() { super(); }
    public Exception(String message) { super(message); }
    public Exception(String message, Throwable cause) { super(message, cause); }
    public Exception(Throwable cause) { super(cause); }
}

public class Error extends Throwable {
    public Error() { super(); }
    public Error(String message) { super(message); }
}

public class AssertionError extends Error {
    public AssertionError() { super(); }
    public AssertionError(String detailMessage) { super(detailMessage); }
}

public class StackOverflowError extends Error {
    public StackOverflowError() { super(); }
}

public class OutOfMemoryError extends Error {
    public OutOfMemoryError(String s) { super(s); }
}

public class RuntimeException extends Exception {
    public RuntimeException() { super(); }
    public RuntimeException(String message) { super(message); }
    public RuntimeException(String message, Throwable cause) { super(message, cause); }
    public RuntimeException(Throwable cause) { super(cause); }
}

public class IllegalArgumentException extends RuntimeException {
    public IllegalArgumentException() { super(); }
    public IllegalArgumentException(String s) { super(s); }
    public IllegalArgumentException(String message, Throwable cause) { super(message, cause); }
    public IllegalArgumentException(Throwable cause) { super(cause); }
}

public class IllegalStateException extends RuntimeException {
    public IllegalStateException() { super(); }
    public IllegalStateException(String s) { super(s); }
    public IllegalStateException(String message, Throwable cause) { super(message, cause); }
    public IllegalStateException(Throwable cause) { super(cause); }
}

public class NumberFormatException extends IllegalArgumentException {
    public NumberFormatException() { super(); }
    public NumberFormatException(String s) { super(s); }
}

public class ArithmeticException extends RuntimeException {
    public ArithmeticException() { super(); }
    public ArithmeticException(String s) { super(s); }
}

public class NullPointerException extends RuntimeException {
    public NullPointerException() { super(); }
    public NullPointerException(String s) { super(s); }
}

public class ClassCastException extends RuntimeException {
    public ClassCastException() { super(); }
    public ClassCastException(String s) { super(s); }
}

public class IndexOutOfBoundsException extends RuntimeException {
    public IndexOutOfBoundsException() { super(); }
    public IndexOutOfBoundsException(String s) { super(s); }
    public IndexOutOfBoundsException(int index) { super("Index out of range: " + index); }
}

public class ArrayIndexOutOfBoundsException extends IndexOutOfBoundsException {
    public ArrayIndexOutOfBoundsException() { super(); }
    public ArrayIndexOutOfBoundsException(String s) { super(s); }
}

public class StringIndexOutOfBoundsException extends IndexOutOfBoundsException {
    public StringIndexOutOfBoundsException() { super(); }
    public StringIndexOutOfBoundsException(String s) { super(s); }
}

public class NegativeArraySizeException extends RuntimeException {
    public NegativeArraySizeException() { super(); }
    public NegativeArraySizeException(String s) { super(s); }
}

public class UnsupportedOperationException extends RuntimeException {
    public UnsupportedOperationException() { super(); }
    public UnsupportedOperationException(String message) { super(message); }
}

public class CloneNotSupportedException extends Exception {
    public CloneNotSupportedException() { super(); }
}

public class InterruptedException extends Exception {
    public InterruptedException() { super(); }
    public InterruptedException(String s) { super(s); }
}

public class ReflectiveOperationException extends Exception {
    public ReflectiveOperationException() { super(); }
    public ReflectiveOperationException(String message) { super(message); }
}

public class ClassNotFoundException extends ReflectiveOperationException {
    public ClassNotFoundException() { super(); }
    public ClassNotFoundException(String s) { super(s); }
}
`,

  'java.io': `package java.io;

public interface Closeable extends AutoCloseable {
    void close() throws IOException;
}

public abstract class InputStream implements Closeable {
    public native void close() throws IOException;
}

public class PrintStream implements Closeable {
    public native void flush();
    public native void close();
    public native void print(boolean b);
    public native void print(char c);
    public native void print(int i);
    public native void print(long l);
    public native void print(float f);
    public native void print(double d);
    public native void print(char[] s);
    public native void print(String s);
    public native void print(Object obj);
    public native void println();
    public native void println(boolean x);
    public native void println(char x);
    public native void println(int x);
    public native void println(long x);
    public native void println(float x);
    public native void println(double x);
    public native void println(char[] x);
    public native void println(String x);
    public native void println(Object x);
    public native PrintStream printf(String format, Object... args);
    public native PrintStream format(String format, Object... args);
}

public class IOException extends Exception {
    public IOException() { super(); }
    public IOException(String message) { super(message); }
    public IOException(String message, Throwable cause) { super(message, cause); }
    public IOException(Throwable cause) { super(cause); }
}

public class FileNotFoundException extends IOException {
    public FileNotFoundException() { super(); }
    public FileNotFoundException(String s) { super(s); }
}

public abstract class Reader implements Closeable {
    public native int read() throws IOException;
    public native void close() throws IOException;
}

public class InputStreamReader extends Reader {
    InputStreamReader() {}
    public InputStreamReader(InputStream in) {}
}

public class FileReader extends InputStreamReader {
    public FileReader(String fileName) throws FileNotFoundException {}
}

public class BufferedReader extends Reader {
    public BufferedReader(Reader in) {}
    public native String readLine() throws IOException;
}

public abstract class Writer implements Closeable {
    public native void write(String str) throws IOException;
    public native void flush() throws IOException;
    public native void close() throws IOException;
}

public class OutputStreamWriter extends Writer {
}

public class FileWriter extends OutputStreamWriter {
    public FileWriter(String fileName) throws IOException {}
    public FileWriter(String fileName, boolean append) throws IOException {}
}

public class BufferedWriter extends Writer {
    public BufferedWriter(Writer out) {}
    public native void newLine() throws IOException;
}

public class PrintWriter extends Writer {
    public PrintWriter(Writer out) {}
    public PrintWriter(String fileName) throws FileNotFoundException {}
    public native void write(String s);
    public native void flush();
    public native void close();
    public native void print(String s);
    public native void print(Object obj);
    public native void println();
    public native void println(int x);
    public native void println(double x);
    public native void println(String x);
    public native void println(Object x);
    public native PrintWriter printf(String format, Object... args);
}

public class UncheckedIOException extends RuntimeException {
    public UncheckedIOException(String message, IOException cause) { super(message, cause); }
    public UncheckedIOException(IOException cause) { super(cause); }
}

public class File {
    public File(String pathname) {}
    public native boolean mkdirs();
    public native boolean mkdir();
    public native boolean exists();
    public native boolean isDirectory();
    public native String getPath();
    public native String getName();
    public native String toString();
}
`,

  'java.time': `package java.time;

public class DateTimeException extends RuntimeException {
    public DateTimeException(String message) { super(message); }
}

public final class LocalDate implements Comparable<LocalDate> {
    LocalDate() {}
    public static native LocalDate parse(CharSequence text);
    public static native LocalDate of(int year, int month, int dayOfMonth);
    public static native LocalDate now();
    public native int getYear();
    public native int getMonthValue();
    public native int getDayOfMonth();
    public native boolean isBefore(LocalDate other);
    public native boolean isAfter(LocalDate other);
    public native LocalDate plusDays(long daysToAdd);
    public native int compareTo(LocalDate other);
    public native boolean equals(Object obj);
    public native int hashCode();
    public native String toString();
}

public final class LocalDateTime implements Comparable<LocalDateTime> {
    LocalDateTime() {}
    public static native LocalDateTime now();
    public static native LocalDateTime of(int year, int month, int dayOfMonth, int hour, int minute, int second);
    public native LocalDateTime withNano(int nanoOfSecond);
    public native LocalDate toLocalDate();
    public native int compareTo(LocalDateTime other);
    public native boolean equals(Object obj);
    public native int hashCode();
    public native String toString();
}
`,

  'java.time.format': `package java.time.format;

public class DateTimeParseException extends java.time.DateTimeException {
    public DateTimeParseException(String message, CharSequence parsedData, int errorIndex) { super(message); }
    public native int getErrorIndex();
    public native String getParsedString();
}
`,

  'java.net': `package java.net;

public final class URI implements Comparable<URI> {
    URI() {}
    public static native URI create(String str);
    public native String getHost();
    public native String getPath();
    public native int compareTo(URI other);
    public native String toString();
}

public class SocketException extends java.io.IOException {
    public SocketException() { super(); }
    public SocketException(String msg) { super(msg); }
}

public class ConnectException extends SocketException {
    public ConnectException() { super(); }
    public ConnectException(String msg) { super(msg); }
}
`,

  'java.net.http': `package java.net.http;

import java.net.URI;

public class HttpClient {
    HttpClient() {}
    public static native HttpClient newHttpClient();
    public native <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> responseBodyHandler) throws java.io.IOException, InterruptedException;
}

public class HttpRequest {
    HttpRequest() {}
    public static native HttpRequest.Builder newBuilder();
    public static native HttpRequest.Builder newBuilder(URI uri);
    public native URI uri();
    public native String method();

    public interface Builder {
        Builder uri(URI uri);
        Builder GET();
        Builder header(String name, String value);
        HttpRequest build();
    }
}

class HttpRequestBuilderImpl implements HttpRequest.Builder {
    HttpRequestBuilderImpl() {}
    public native HttpRequest.Builder uri(URI uri);
    public native HttpRequest.Builder GET();
    public native HttpRequest.Builder header(String name, String value);
    public native HttpRequest build();
}

public interface HttpResponse<T> {
    int statusCode();
    T body();
    HttpRequest request();

    public interface BodyHandler<T> {}

    public static class BodyHandlers {
        BodyHandlers() {}
        public static native BodyHandler<String> ofString();
    }
}

class HttpResponseImpl<T> implements HttpResponse<T> {
    HttpResponseImpl() {}
    public native int statusCode();
    public native T body();
    public native HttpRequest request();
    public native String toString();
}

class BodyHandlerImpl<T> implements HttpResponse.BodyHandler<T> {
    BodyHandlerImpl() {}
}
`,

  'java.util.function': `package java.util.function;

@FunctionalInterface
public interface Function<T, R> {
    R apply(T t);
}

@FunctionalInterface
public interface BiFunction<T, U, R> {
    R apply(T t, U u);
}

@FunctionalInterface
public interface UnaryOperator<T> extends Function<T, T> {}

@FunctionalInterface
public interface BinaryOperator<T> extends BiFunction<T, T, T> {}

@FunctionalInterface
public interface Predicate<T> {
    boolean test(T t);
    default Predicate<T> negate() { return (t) -> !test(t); }
    default Predicate<T> and(Predicate<? super T> other) { return (t) -> test(t) && other.test(t); }
    default Predicate<T> or(Predicate<? super T> other) { return (t) -> test(t) || other.test(t); }
}

@FunctionalInterface
public interface Consumer<T> {
    void accept(T t);
}

@FunctionalInterface
public interface BiConsumer<T, U> {
    void accept(T t, U u);
}

@FunctionalInterface
public interface Supplier<T> {
    T get();
}

@FunctionalInterface
public interface ToIntFunction<T> {
    int applyAsInt(T value);
}

@FunctionalInterface
public interface ToDoubleFunction<T> {
    double applyAsDouble(T value);
}

@FunctionalInterface
public interface ToLongFunction<T> {
    long applyAsLong(T value);
}

@FunctionalInterface
public interface IntFunction<R> {
    R apply(int value);
}
`,

  'java.util': `package java.util;

import java.io.Closeable;
import java.util.function.*;

public interface Iterator<E> {
    boolean hasNext();
    E next();
    default void remove() { throw new UnsupportedOperationException("remove"); }
}

public interface Collection<E> extends Iterable<E> {
    int size();
    boolean isEmpty();
    boolean contains(Object o);
    Iterator<E> iterator();
    Object[] toArray();
    boolean add(E e);
    boolean remove(Object o);
    boolean containsAll(Collection<?> c);
    boolean addAll(Collection<? extends E> c);
    boolean removeAll(Collection<?> c);
    boolean removeIf(Predicate<? super E> filter);
    boolean retainAll(Collection<?> c);
    void clear();
    java.util.stream.Stream<E> stream();
}

public interface List<E> extends SequencedCollection<E> {
    int size();
    boolean isEmpty();
    boolean contains(Object o);
    Iterator<E> iterator();
    boolean add(E e);
    boolean remove(Object o);
    boolean addAll(Collection<? extends E> c);
    void clear();
    void sort(Comparator<? super E> c);
    E get(int index);
    E set(int index, E element);
    void add(int index, E element);
    E remove(int index);
    int indexOf(Object o);
    int lastIndexOf(Object o);
    List<E> subList(int fromIndex, int toIndex);
    E getFirst();
    E getLast();
    E removeFirst();
    E removeLast();
    List<E> reversed();
    static native <E> List<E> of(E... elements);
    static native <E> List<E> copyOf(Collection<? extends E> coll);
}

public interface SequencedCollection<E> extends Collection<E> {}

public interface Set<E> extends Collection<E> {
    static native <E> Set<E> of(E... elements);
    static native <E> Set<E> copyOf(Collection<? extends E> coll);
}

public interface SortedSet<E> extends Set<E> {
    E first();
    E last();
}

public interface Queue<E> extends Collection<E> {
    boolean offer(E e);
    E poll();
    E peek();
}

public interface Deque<E> extends Queue<E> {
    void push(E e);
    E pop();
    void addFirst(E e);
    void addLast(E e);
    E pollFirst();
    E pollLast();
    E peekFirst();
    E peekLast();
}

public abstract class AbstractCollection<E> implements Collection<E> {
    public native int size();
    public native boolean isEmpty();
    public native boolean contains(Object o);
    public native Iterator<E> iterator();
    public native Object[] toArray();
    public native boolean add(E e);
    public native boolean remove(Object o);
    public native boolean containsAll(Collection<?> c);
    public native boolean addAll(Collection<? extends E> c);
    public native boolean removeAll(Collection<?> c);
    public native boolean removeIf(Predicate<? super E> filter);
    public native boolean retainAll(Collection<?> c);
    public native void clear();
    public native java.util.stream.Stream<E> stream();
    public native String toString();
    public native boolean equals(Object o);
    public native int hashCode();
}

public abstract class AbstractList<E> extends AbstractCollection<E> implements List<E> {
    public native void sort(Comparator<? super E> c);
    public native E get(int index);
    public native E set(int index, E element);
    public native void add(int index, E element);
    public native E remove(int index);
    public native int indexOf(Object o);
    public native int lastIndexOf(Object o);
    public native List<E> subList(int fromIndex, int toIndex);
    public native E getFirst();
    public native E getLast();
    public native E removeFirst();
    public native E removeLast();
    public native List<E> reversed();
}

public class ArrayList<E> extends AbstractList<E> implements List<E> {
    public ArrayList(int initialCapacity) {}
    public ArrayList() {}
    public ArrayList(Collection<? extends E> c) {}
}

public class LinkedList<E> extends AbstractList<E> implements List<E>, Deque<E> {
    public LinkedList() {}
    public LinkedList(Collection<? extends E> c) {}
    public native boolean offer(E e);
    public native E poll();
    public native E peek();
    public native void push(E e);
    public native E pop();
    public native void addFirst(E e);
    public native void addLast(E e);
    public native E pollFirst();
    public native E pollLast();
    public native E peekFirst();
    public native E peekLast();
}

public class ArrayDeque<E> extends AbstractCollection<E> implements Deque<E> {
    public ArrayDeque() {}
    public native boolean offer(E e);
    public native E poll();
    public native E peek();
    public native void push(E e);
    public native E pop();
    public native void addFirst(E e);
    public native void addLast(E e);
    public native E pollFirst();
    public native E pollLast();
    public native E peekFirst();
    public native E peekLast();
}

public abstract class AbstractSet<E> extends AbstractCollection<E> implements Set<E> {}

public class HashSet<E> extends AbstractSet<E> implements Set<E> {
    public HashSet() {}
    public HashSet(Collection<? extends E> c) {}
    public HashSet(int initialCapacity) {}
}

public class LinkedHashSet<E> extends HashSet<E> implements Set<E> {
    public LinkedHashSet() {}
    public LinkedHashSet(Collection<? extends E> c) {}
}

public class TreeSet<E> extends AbstractSet<E> implements SortedSet<E> {
    public TreeSet() {}
    public TreeSet(Comparator<? super E> comparator) {}
    public TreeSet(Collection<? extends E> c) {}
    public native E first();
    public native E last();
}

public interface Map<K, V> {
    int size();
    boolean isEmpty();
    boolean containsKey(Object key);
    boolean containsValue(Object value);
    V get(Object key);
    V put(K key, V value);
    V remove(Object key);
    void putAll(Map<? extends K, ? extends V> m);
    void clear();
    Set<K> keySet();
    Collection<V> values();
    Set<Map.Entry<K, V>> entrySet();
    V getOrDefault(Object key, V defaultValue);
    void forEach(BiConsumer<? super K, ? super V> action);
    V putIfAbsent(K key, V value);
    V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction);
    V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction);

    interface Entry<K, V> {
        K getKey();
        V getValue();
        V setValue(V value);
    }

    static native <K, V> Map<K, V> of();
    static native <K, V> Map<K, V> of(K k1, V v1);
    static native <K, V> Map<K, V> of(K k1, V v1, K k2, V v2);
    static native <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3);
    static native <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4);
    static native <K, V> Map<K, V> of(K k1, V v1, K k2, V v2, K k3, V v3, K k4, V v4, K k5, V v5);
    static native <K, V> Map.Entry<K, V> entry(K k, V v);
    static native <K, V> Map<K, V> copyOf(Map<? extends K, ? extends V> map);
}

public interface SortedMap<K, V> extends Map<K, V> {
    K firstKey();
    K lastKey();
}

public abstract class AbstractMap<K, V> implements Map<K, V> {
    public native int size();
    public native boolean isEmpty();
    public native boolean containsKey(Object key);
    public native boolean containsValue(Object value);
    public native V get(Object key);
    public native V put(K key, V value);
    public native V remove(Object key);
    public native void putAll(Map<? extends K, ? extends V> m);
    public native void clear();
    public native Set<K> keySet();
    public native Collection<V> values();
    public native Set<Map.Entry<K, V>> entrySet();
    public native V getOrDefault(Object key, V defaultValue);
    public native void forEach(BiConsumer<? super K, ? super V> action);
    public native V putIfAbsent(K key, V value);
    public native V merge(K key, V value, BiFunction<? super V, ? super V, ? extends V> remappingFunction);
    public native V computeIfAbsent(K key, Function<? super K, ? extends V> mappingFunction);
    public native String toString();
    public native boolean equals(Object o);
    public native int hashCode();
}

public class HashMap<K, V> extends AbstractMap<K, V> implements Map<K, V> {
    public HashMap() {}
    public HashMap(int initialCapacity) {}
    public HashMap(Map<? extends K, ? extends V> m) {}
}

public class LinkedHashMap<K, V> extends HashMap<K, V> implements Map<K, V> {
    public LinkedHashMap() {}
    public LinkedHashMap(Map<? extends K, ? extends V> m) {}
}

public class TreeMap<K, V> extends AbstractMap<K, V> implements SortedMap<K, V> {
    public TreeMap() {}
    public TreeMap(Comparator<? super K> comparator) {}
    public TreeMap(Map<? extends K, ? extends V> m) {}
    public native K firstKey();
    public native K lastKey();
}

@FunctionalInterface
public interface Comparator<T> {
    int compare(T o1, T o2);
    default Comparator<T> reversed() { return (a, b) -> compare(b, a); }
    default Comparator<T> thenComparing(Comparator<? super T> other) {
        return (a, b) -> { int r = compare(a, b); return r != 0 ? r : other.compare(a, b); };
    }
    default <U extends Comparable<? super U>> Comparator<T> thenComparing(Function<? super T, ? extends U> keyExtractor) {
        return thenComparing(Comparator.comparing(keyExtractor));
    }
    default Comparator<T> thenComparingInt(ToIntFunction<? super T> keyExtractor) {
        return thenComparing(Comparator.comparingInt(keyExtractor));
    }
    public static <T extends Comparable<? super T>> Comparator<T> naturalOrder() { return (a, b) -> a.compareTo(b); }
    public static <T extends Comparable<? super T>> Comparator<T> reverseOrder() { return (a, b) -> b.compareTo(a); }
    public static <T, U extends Comparable<? super U>> Comparator<T> comparing(Function<? super T, ? extends U> keyExtractor) {
        return (a, b) -> keyExtractor.apply(a).compareTo(keyExtractor.apply(b));
    }
    public static <T> Comparator<T> comparingInt(ToIntFunction<? super T> keyExtractor) {
        return (a, b) -> Integer.compare(keyExtractor.applyAsInt(a), keyExtractor.applyAsInt(b));
    }
    public static <T> Comparator<T> comparingDouble(ToDoubleFunction<? super T> keyExtractor) {
        return (a, b) -> Double.compare(keyExtractor.applyAsDouble(a), keyExtractor.applyAsDouble(b));
    }
}

public class Collections {
    public static native <T extends Comparable<? super T>> void sort(List<T> list);
    public static native <T> void sort(List<T> list, Comparator<? super T> c);
    public static native void reverse(List<?> list);
    public static native void shuffle(List<?> list);
    public static native <T extends Comparable<? super T>> T max(Collection<? extends T> coll);
    public static native <T> T max(Collection<? extends T> coll, Comparator<? super T> comp);
    public static native <T extends Comparable<? super T>> T min(Collection<? extends T> coll);
    public static native <T> T min(Collection<? extends T> coll, Comparator<? super T> comp);
    public static native <T> List<T> unmodifiableList(List<? extends T> list);
    public static native <K, V> Map<K, V> unmodifiableMap(Map<? extends K, ? extends V> m);
    public static native <T> List<T> emptyList();
    public static native int frequency(Collection<?> c, Object o);
}

public class Arrays {
    public static native void sort(int[] a);
    public static native void sort(long[] a);
    public static native void sort(double[] a);
    public static native void sort(char[] a);
    public static native void sort(Object[] a);
    public static native <T> void sort(T[] a, Comparator<? super T> c);
    public static native void fill(int[] a, int val);
    public static native void fill(double[] a, double val);
    public static native void fill(boolean[] a, boolean val);
    public static native void fill(char[] a, char val);
    public static native void fill(Object[] a, Object val);
    public static native int[] copyOf(int[] original, int newLength);
    public static native <T> T[] copyOf(T[] original, int newLength);
    public static native boolean equals(int[] a, int[] a2);
    public static native <T> List<T> asList(T... a);
    public static native String toString(long[] a);
    public static native String toString(int[] a);
    public static native String toString(char[] a);
    public static native String toString(boolean[] a);
    public static native String toString(double[] a);
    public static native String toString(Object[] a);
    public static native java.util.stream.IntStream stream(int[] array);
    public static native <T> java.util.stream.Stream<T> stream(T[] array);
}

public final class Objects {
    public static boolean equals(Object a, Object b) { return (a == b) || (a != null && a.equals(b)); }
    public static native int hash(Object... values);
    public static int hashCode(Object o) { return o != null ? o.hashCode() : 0; }
    public static String toString(Object o) { return String.valueOf(o); }
    public static boolean isNull(Object obj) { return obj == null; }
    public static boolean nonNull(Object obj) { return obj != null; }
    public static <T> T requireNonNull(T obj) {
        if (obj == null) throw new NullPointerException();
        return obj;
    }
    public static <T> T requireNonNull(T obj, String message) {
        if (obj == null) throw new NullPointerException(message);
        return obj;
    }
    public static <T> T requireNonNullElse(T obj, T defaultObj) { return (obj != null) ? obj : defaultObj; }
}

public final class Optional<T> {
    public static native <T> Optional<T> empty();
    public static native <T> Optional<T> of(T value);
    public static native <T> Optional<T> ofNullable(T value);
    public native T get();
    public native boolean isPresent();
    public native boolean isEmpty();
    public native void ifPresent(Consumer<? super T> action);
    public native T orElse(T other);
    public native T orElseGet(Supplier<? extends T> supplier);
    public native T orElseThrow();
    public native <X extends Throwable> T orElseThrow(Supplier<? extends X> exceptionSupplier) throws X;
    public native <U> Optional<U> map(Function<? super T, ? extends U> mapper);
    public native Optional<T> filter(Predicate<? super T> predicate);
    public native String toString();
    public native boolean equals(Object obj);
}

public final class Scanner implements Iterator<String>, Closeable {
    public Scanner(java.io.InputStream source) {}
    public Scanner(String source) {}
    public native void close();
    public native boolean hasNext();
    public native String next();
    public native boolean hasNextInt();
    public native int nextInt();
    public native boolean hasNextLong();
    public native long nextLong();
    public native boolean hasNextDouble();
    public native double nextDouble();
    public native boolean nextBoolean();
    public native boolean hasNextLine();
    public native String nextLine();
}

public class Random {
    public Random() {}
    public Random(long seed) {}
    public native int nextInt();
    public native int nextInt(int bound);
    public native int nextInt(int origin, int bound);
    public native double nextDouble();
    public native boolean nextBoolean();
}

public class NoSuchElementException extends RuntimeException {
    public NoSuchElementException() { super(); }
    public NoSuchElementException(String s) { super(s); }
}

public class InputMismatchException extends NoSuchElementException {
    public InputMismatchException() { super(); }
    public InputMismatchException(String s) { super(s); }
}

public class ConcurrentModificationException extends RuntimeException {
    public ConcurrentModificationException() { super(); }
    public ConcurrentModificationException(String message) { super(message); }
}

public class StringJoiner {
    public StringJoiner(CharSequence delimiter) {}
    public StringJoiner(CharSequence delimiter, CharSequence prefix, CharSequence suffix) {}
    public native StringJoiner add(CharSequence newElement);
    public native String toString();
}
`,

  'java.util.stream': `package java.util.stream;

import java.util.*;
import java.util.function.*;

public interface Stream<T> {
    Stream<T> filter(Predicate<? super T> predicate);
    <R> Stream<R> map(Function<? super T, ? extends R> mapper);
    IntStream mapToInt(ToIntFunction<? super T> mapper);
    DoubleStream mapToDouble(ToDoubleFunction<? super T> mapper);
    Stream<T> sorted();
    Stream<T> sorted(Comparator<? super T> comparator);
    Stream<T> distinct();
    Stream<T> limit(long maxSize);
    Stream<T> skip(long n);
    void forEach(Consumer<? super T> action);
    List<T> toList();
    <R> R collect(Collector<? super T, ?, R> collector);
    long count();
    Optional<T> min(Comparator<? super T> comparator);
    Optional<T> max(Comparator<? super T> comparator);
    Optional<T> findFirst();
    boolean anyMatch(Predicate<? super T> predicate);
    boolean allMatch(Predicate<? super T> predicate);
    boolean noneMatch(Predicate<? super T> predicate);
    T reduce(T identity, BinaryOperator<T> accumulator);
    static native <T> Stream<T> of(T... values);
}

public interface IntStream {
    IntStream filter(java.util.function.IntPredicate predicate);
    int sum();
    OptionalDouble average();
    java.util.OptionalInt max();
    java.util.OptionalInt min();
    long count();
    Stream<Integer> boxed();
    static native IntStream range(int startInclusive, int endExclusive);
    static native IntStream rangeClosed(int startInclusive, int endInclusive);
}

public interface DoubleStream {
    double sum();
    OptionalDouble average();
    long count();
}

public interface Collector<T, A, R> {}

public final class Collectors {
    public static native <T> Collector<T, ?, List<T>> toList();
    public static native <T> Collector<T, ?, Set<T>> toSet();
    public static native Collector<CharSequence, ?, String> joining();
    public static native Collector<CharSequence, ?, String> joining(CharSequence delimiter);
    public static native <T, K> Collector<T, ?, Map<K, List<T>>> groupingBy(Function<? super T, ? extends K> classifier);
    public static native <T> Collector<T, ?, Long> counting();
}
`,

  'java.util.extra': `package java.util;

public final class OptionalDouble {
    public native boolean isPresent();
    public native double getAsDouble();
    public native double orElse(double other);
}

public final class OptionalInt {
    public native boolean isPresent();
    public native int getAsInt();
    public native int orElse(int other);
}
`,

  'java.sql': `package java.sql;

public class SQLException extends Exception {
    private String SQLState;
    private int vendorCode;
    public SQLException(String reason, String SQLState, int vendorCode) { super(reason); this.SQLState = SQLState; this.vendorCode = vendorCode; }
    public SQLException(String reason, String SQLState) { super(reason); this.SQLState = SQLState; }
    public SQLException(String reason) { super(reason); }
    public SQLException() { super(); }
    public SQLException(Throwable cause) { super(cause); }
    public SQLException(String reason, Throwable cause) { super(reason, cause); }
    public SQLException(String reason, String sqlState, Throwable cause) { super(reason, cause); this.SQLState = sqlState; }
    public SQLException(String reason, String sqlState, int vendorCode, Throwable cause) { super(reason, cause); this.SQLState = sqlState; this.vendorCode = vendorCode; }
    public String getSQLState() { return SQLState; }
    public int getErrorCode() { return vendorCode; }
}

public interface Wrapper {
}

public interface Connection extends Wrapper, AutoCloseable {
    Statement createStatement() throws SQLException;
    PreparedStatement prepareStatement(String sql) throws SQLException;
    PreparedStatement prepareStatement(String sql, int autoGeneratedKeys) throws SQLException;
    void setAutoCommit(boolean autoCommit) throws SQLException;
    boolean getAutoCommit() throws SQLException;
    void commit() throws SQLException;
    void rollback() throws SQLException;
    void close() throws SQLException;
    boolean isClosed() throws SQLException;
}

public interface Statement extends Wrapper, AutoCloseable {
    int RETURN_GENERATED_KEYS = 1;
    int NO_GENERATED_KEYS = 2;
    ResultSet executeQuery(String sql) throws SQLException;
    int executeUpdate(String sql) throws SQLException;
    void close() throws SQLException;
    boolean execute(String sql) throws SQLException;
    ResultSet getResultSet() throws SQLException;
    int getUpdateCount() throws SQLException;
    void addBatch(String sql) throws SQLException;
    void clearBatch() throws SQLException;
    int[] executeBatch() throws SQLException;
    Connection getConnection() throws SQLException;
    ResultSet getGeneratedKeys() throws SQLException;
    boolean isClosed() throws SQLException;
}

public interface PreparedStatement extends Statement {
    ResultSet executeQuery() throws SQLException;
    int executeUpdate() throws SQLException;
    void setNull(int parameterIndex, int sqlType) throws SQLException;
    void setBoolean(int parameterIndex, boolean x) throws SQLException;
    void setInt(int parameterIndex, int x) throws SQLException;
    void setLong(int parameterIndex, long x) throws SQLException;
    void setDouble(int parameterIndex, double x) throws SQLException;
    void setString(int parameterIndex, String x) throws SQLException;
    void clearParameters() throws SQLException;
    void setObject(int parameterIndex, Object x) throws SQLException;
    boolean execute() throws SQLException;
    void addBatch() throws SQLException;
}

public interface ResultSet extends Wrapper, AutoCloseable {
    boolean next() throws SQLException;
    void close() throws SQLException;
    boolean wasNull() throws SQLException;
    String getString(int columnIndex) throws SQLException;
    boolean getBoolean(int columnIndex) throws SQLException;
    int getInt(int columnIndex) throws SQLException;
    long getLong(int columnIndex) throws SQLException;
    double getDouble(int columnIndex) throws SQLException;
    String getString(String columnLabel) throws SQLException;
    boolean getBoolean(String columnLabel) throws SQLException;
    int getInt(String columnLabel) throws SQLException;
    long getLong(String columnLabel) throws SQLException;
    double getDouble(String columnLabel) throws SQLException;
    ResultSetMetaData getMetaData() throws SQLException;
    Object getObject(int columnIndex) throws SQLException;
    Object getObject(String columnLabel) throws SQLException;
    int findColumn(String columnLabel) throws SQLException;
    boolean isClosed() throws SQLException;
}

public interface ResultSetMetaData extends Wrapper {
    int getColumnCount() throws SQLException;
    String getColumnLabel(int column) throws SQLException;
    String getColumnName(int column) throws SQLException;
}

public class DriverManager {
    private DriverManager() {}
    public static native Connection getConnection(String url) throws SQLException;
    public static native Connection getConnection(String url, String user, String password) throws SQLException;
}

public class Types {
    private Types() {}
    public static final int BIT = -7;
    public static final int INTEGER = 4;
    public static final int BIGINT = -5;
    public static final int REAL = 7;
    public static final int DOUBLE = 8;
    public static final int VARCHAR = 12;
    public static final int BOOLEAN = 16;
    public static final int NULL = 0;
}
`,

  'java.util.function.int': `package java.util.function;

@FunctionalInterface
public interface IntPredicate {
    boolean test(int value);
}
`,
};

/**
 * O driver do SQLite, que só existe quando o `pom.xml` o declara: sem a
 * dependência, `import org.sqlite...` é pacote que não existe e o
 * `DriverManager` não acha driver nenhum para `jdbc:sqlite:` — que é a lição
 * do gerenciador de dependências inteira. Os nomes das classes são os do
 * sqlite-jdbc 3.47.1.0, porque `getClass().getName()` e o rastro os mostram.
 */
export const BIBLIOTECA_DO_SQLITE_JDBC: Record<string, string> = {
  'org.sqlite': `package org.sqlite;

public class SQLiteException extends java.sql.SQLException {
    public SQLiteException(String message, int vendorCode) { super(message, null, vendorCode); }
}

public class JDBC {
    public JDBC() {}
}
`,

  'org.sqlite.jdbc4': `package org.sqlite.jdbc4;

import java.sql.*;

public class JDBC4Connection implements Connection {
    JDBC4Connection() {}
    public native Statement createStatement() throws SQLException;
    public native PreparedStatement prepareStatement(String sql) throws SQLException;
    public native PreparedStatement prepareStatement(String sql, int autoGeneratedKeys) throws SQLException;
    public native void setAutoCommit(boolean autoCommit) throws SQLException;
    public native boolean getAutoCommit() throws SQLException;
    public native void commit() throws SQLException;
    public native void rollback() throws SQLException;
    public native void close() throws SQLException;
    public native boolean isClosed() throws SQLException;
}

public class JDBC4Statement implements Statement {
    JDBC4Statement() {}
    public native ResultSet executeQuery(String sql) throws SQLException;
    public native int executeUpdate(String sql) throws SQLException;
    public native void close() throws SQLException;
    public native boolean execute(String sql) throws SQLException;
    public native ResultSet getResultSet() throws SQLException;
    public native int getUpdateCount() throws SQLException;
    public native void addBatch(String sql) throws SQLException;
    public native void clearBatch() throws SQLException;
    public native int[] executeBatch() throws SQLException;
    public native Connection getConnection() throws SQLException;
    public native ResultSet getGeneratedKeys() throws SQLException;
    public native boolean isClosed() throws SQLException;
}

public class JDBC4PreparedStatement extends JDBC4Statement implements PreparedStatement {
    JDBC4PreparedStatement() {}
    public native ResultSet executeQuery() throws SQLException;
    public native int executeUpdate() throws SQLException;
    public native void setNull(int parameterIndex, int sqlType) throws SQLException;
    public native void setBoolean(int parameterIndex, boolean x) throws SQLException;
    public native void setInt(int parameterIndex, int x) throws SQLException;
    public native void setLong(int parameterIndex, long x) throws SQLException;
    public native void setDouble(int parameterIndex, double x) throws SQLException;
    public native void setString(int parameterIndex, String x) throws SQLException;
    public native void clearParameters() throws SQLException;
    public native void setObject(int parameterIndex, Object x) throws SQLException;
    public native boolean execute() throws SQLException;
    public native void addBatch() throws SQLException;
}

public class JDBC4ResultSet implements ResultSet, ResultSetMetaData {
    JDBC4ResultSet() {}
    public native boolean next() throws SQLException;
    public native void close() throws SQLException;
    public native boolean wasNull() throws SQLException;
    public native String getString(int columnIndex) throws SQLException;
    public native boolean getBoolean(int columnIndex) throws SQLException;
    public native int getInt(int columnIndex) throws SQLException;
    public native long getLong(int columnIndex) throws SQLException;
    public native double getDouble(int columnIndex) throws SQLException;
    public native String getString(String columnLabel) throws SQLException;
    public native boolean getBoolean(String columnLabel) throws SQLException;
    public native int getInt(String columnLabel) throws SQLException;
    public native long getLong(String columnLabel) throws SQLException;
    public native double getDouble(String columnLabel) throws SQLException;
    public native ResultSetMetaData getMetaData() throws SQLException;
    public native Object getObject(int columnIndex) throws SQLException;
    public native Object getObject(String columnLabel) throws SQLException;
    public native int findColumn(String columnLabel) throws SQLException;
    public native boolean isClosed() throws SQLException;
    public native int getColumnCount() throws SQLException;
    public native String getColumnLabel(int column) throws SQLException;
    public native String getColumnName(int column) throws SQLException;
}
`,
};
