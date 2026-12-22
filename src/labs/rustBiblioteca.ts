/**
 * A biblioteca do simulador de Rust da CC-SI004, escrita em Rust.
 *
 * São as assinaturas, sem corpo: o analisador lê este texto pelo mesmo
 * leitor que lê o programa de quem estuda, e é por isso que `Option::map`
 * recebe um fecho com o tipo certo e `v.push("a")` num `Vec<i32>` sai com a
 * mesma mensagem do rustc. Os corpos são do executor (`rustNativos.ts`), pelo
 * nome `Tipo::metodo`.
 *
 * Os iteradores do std são vários tipos (`std::slice::Iter`, `Map`,
 * `Filter`, `Chars`...); aqui são um só, `Iter<T>`, porque nenhuma lição
 * escreve o nome de um deles e todos têm os mesmos métodos. `sum`, `collect`,
 * `cloned` e `copied` têm regra própria no analisador: o tipo do resultado
 * deles sai do que se espera, e não da assinatura.
 */


/** Os métodos dos números e das letras: um `impl` por tipo, montados aqui para não escrever doze vezes a mesma lista. */
function metodosDosPrimitivos(): string {
  const inteiros = ['i8', 'i16', 'i32', 'i64', 'i128', 'isize', 'u8', 'u16', 'u32', 'u64', 'u128', 'usize'];
  let s = '';
  for (const t of inteiros) {
    const comSinal = t.startsWith('i');
    s += `impl ${t} {
    fn pow(self, e: u32) -> ${t};
    fn checked_add(self, o: ${t}) -> Option<${t}>;
    fn checked_sub(self, o: ${t}) -> Option<${t}>;
    fn checked_mul(self, o: ${t}) -> Option<${t}>;
    fn checked_div(self, o: ${t}) -> Option<${t}>;
    fn saturating_add(self, o: ${t}) -> ${t};
    fn saturating_sub(self, o: ${t}) -> ${t};
    fn wrapping_add(self, o: ${t}) -> ${t};
    fn wrapping_sub(self, o: ${t}) -> ${t};
    fn wrapping_mul(self, o: ${t}) -> ${t};
    fn rem_euclid(self, o: ${t}) -> ${t};
    fn min(self, o: ${t}) -> ${t};
    fn max(self, o: ${t}) -> ${t};
    fn clamp(self, a: ${t}, b: ${t}) -> ${t};
${comSinal ? `    fn abs(self) -> ${t};\n    fn signum(self) -> ${t};\n    fn is_positive(self) -> bool;\n    fn is_negative(self) -> bool;\n` : ''}}
`;
  }
  for (const t of ['f32', 'f64']) {
    s += `impl ${t} {
    fn sqrt(self) -> ${t};
    fn abs(self) -> ${t};
    fn powi(self, n: i32) -> ${t};
    fn powf(self, n: ${t}) -> ${t};
    fn round(self) -> ${t};
    fn floor(self) -> ${t};
    fn ceil(self) -> ${t};
    fn trunc(self) -> ${t};
    fn max(self, o: ${t}) -> ${t};
    fn min(self, o: ${t}) -> ${t};
    fn clamp(self, a: ${t}, b: ${t}) -> ${t};
    fn is_nan(self) -> bool;
    fn sin(self) -> ${t};
    fn cos(self) -> ${t};
    fn ln(self) -> ${t};
    fn log10(self) -> ${t};
    fn exp(self) -> ${t};
}
`;
  }
  s += `impl char {
    fn is_alphabetic(self) -> bool;
    fn is_numeric(self) -> bool;
    fn is_alphanumeric(self) -> bool;
    fn is_ascii_digit(&self) -> bool;
    fn is_ascii_alphabetic(&self) -> bool;
    fn is_whitespace(self) -> bool;
    fn is_uppercase(self) -> bool;
    fn is_lowercase(self) -> bool;
    fn to_ascii_uppercase(&self) -> char;
    fn to_ascii_lowercase(&self) -> char;
    fn to_digit(self, base: u32) -> Option<u32>;
    fn len_utf8(self) -> usize;
    fn to_uppercase(self) -> Iter<char>;
    fn to_lowercase(self) -> Iter<char>;
}
`;
  return s;
}

export const BIBLIOTECA_RUST = String.raw`
struct String;
struct Vec<T>;
enum Option<T> { None, Some(T) }
enum Result<T, E> { Ok(T), Err(E) }
struct Box<T>;
struct Iter<T>;
struct Range<T>;
struct HashMap<K, V>;
struct BTreeMap<K, V>;
struct HashSet<T>;
struct Entry<K, V>;
struct Stdin;
struct StdinLock;
struct Stdout;
struct Formatter;
struct FmtError;
struct IoError;
struct ParseIntError;
struct ParseFloatError;
enum Ordering { Less, Equal, Greater }
struct Reverse<T>(T);
#[derive(Clone, Copy, Debug, PartialEq, PartialOrd)]
struct Instant;
#[derive(Clone, Copy, Debug, PartialEq, PartialOrd)]
struct Duration;

trait Display { fn fmt(&self, f: &mut Formatter) -> Result<(), FmtError>; }
trait Debug { fn fmt(&self, f: &mut Formatter) -> Result<(), FmtError>; }
trait Clone { fn clone(&self) -> Self; }
trait Copy {}
trait PartialEq { fn eq(&self, outro: &Self) -> bool; }
trait Eq {}
trait PartialOrd {}
trait Ord { fn cmp(&self, outro: &Self) -> Ordering; }
trait Hash {}
trait Default { fn default() -> Self; }
trait Drop { fn drop(&mut self); }
trait ToString { fn to_string(&self) -> String; }
trait Write {}
trait BufRead {}
trait Pattern {}
impl Pattern for char {}
impl Pattern for str {}
impl Pattern for String {}

impl String {
    fn leak(self) -> &'static mut str;
    fn new() -> String;
    fn from(s: &str) -> String;
    fn with_capacity(n: usize) -> String;
    fn push_str(&mut self, s: &str);
    fn push(&mut self, c: char);
    fn pop(&mut self) -> Option<char>;
    fn as_str(&self) -> &str;
    fn clear(&mut self);
    fn insert(&mut self, i: usize, c: char);
    fn insert_str(&mut self, i: usize, s: &str);
    fn remove(&mut self, i: usize) -> char;
    fn truncate(&mut self, n: usize);
    fn capacity(&self) -> usize;
}

impl str {
    fn len(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn trim(&self) -> &str;
    fn trim_start(&self) -> &str;
    fn trim_end(&self) -> &str;
    fn to_uppercase(&self) -> String;
    fn to_lowercase(&self) -> String;
    fn to_owned(&self) -> String;
    fn contains<P: Pattern>(&self, p: P) -> bool;
    fn starts_with<P: Pattern>(&self, p: P) -> bool;
    fn ends_with<P: Pattern>(&self, p: P) -> bool;
    fn find<P: Pattern>(&self, p: P) -> Option<usize>;
    fn replace<P: Pattern>(&self, de: P, para: &str) -> String;
    fn split<P: Pattern>(&self, p: P) -> Iter<&str>;
    fn trim_matches<P: Pattern>(&self, p: P) -> &str;
    fn strip_prefix<P: Pattern>(&self, p: P) -> Option<&str>;
    fn strip_suffix<P: Pattern>(&self, p: P) -> Option<&str>;
    fn splitn<P: Pattern>(&self, n: usize, p: P) -> Iter<&str>;
    fn split_whitespace(&self) -> Iter<&str>;
    fn lines(&self) -> Iter<&str>;
    fn chars(&self) -> Iter<char>;
    fn bytes(&self) -> Iter<u8>;
    fn repeat(&self, n: usize) -> String;
    fn parse<F>(&self) -> Result<F, ParseIntError>;
    fn eq_ignore_ascii_case(&self, outro: &str) -> bool;
    fn split_once<P: Pattern>(&self, p: P) -> Option<(&str, &str)>;
    fn split_at(&self, meio: usize) -> (&str, &str);
    fn char_indices(&self) -> Iter<(usize, char)>;
}

impl<T> Vec<T> {
    fn new() -> Vec<T>;
    fn with_capacity(n: usize) -> Vec<T>;
    fn push(&mut self, valor: T);
    fn pop(&mut self) -> Option<T>;
    fn insert(&mut self, i: usize, valor: T);
    fn remove(&mut self, i: usize) -> T;
    fn clear(&mut self);
    fn truncate(&mut self, n: usize);
    fn extend<I>(&mut self, outro: I);
    fn retain<F: FnMut(&T) -> bool>(&mut self, f: F);
    fn dedup(&mut self);
    fn capacity(&self) -> usize;
    fn into_iter(self) -> Iter<T>;
    fn drain<R>(&mut self, r: R) -> Iter<T>;
    fn append(&mut self, outro: &mut Vec<T>);
    fn as_slice(&self) -> &[T];
    fn as_mut_slice(&mut self) -> &mut [T];
}

impl<T> [T] {
    fn len(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn iter(&self) -> Iter<&T>;
    fn iter_mut(&mut self) -> Iter<&mut T>;
    fn get(&self, i: usize) -> Option<&T>;
    fn get_mut(&mut self, i: usize) -> Option<&mut T>;
    fn first(&self) -> Option<&T>;
    fn last(&self) -> Option<&T>;
    fn first_mut(&mut self) -> Option<&mut T>;
    fn last_mut(&mut self) -> Option<&mut T>;
    fn contains(&self, x: &T) -> bool;
    fn sort(&mut self);
    fn sort_unstable(&mut self);
    fn sort_by_key<K, F: FnMut(&T) -> K>(&mut self, f: F);
    fn sort_by<F: FnMut(&T, &T) -> Ordering>(&mut self, f: F);
    fn reverse(&mut self);
    fn swap(&mut self, a: usize, b: usize);
    fn to_vec(&self) -> Vec<T>;
    fn join(&self, sep: &str) -> String;
    fn concat(&self) -> String;
    fn binary_search(&self, x: &T) -> Result<usize, usize>;
    fn windows(&self, n: usize) -> Iter<&[T]>;
    fn chunks(&self, n: usize) -> Iter<&[T]>;
}

impl<T> Option<T> {
    fn is_some(&self) -> bool;
    fn is_none(&self) -> bool;
    fn unwrap(self) -> T;
    fn expect(self, msg: &str) -> T;
    fn unwrap_or(self, padrao: T) -> T;
    fn unwrap_or_else<F: FnOnce() -> T>(self, f: F) -> T;
    fn unwrap_or_default(self) -> T;
    fn map<U, F: FnOnce(T) -> U>(self, f: F) -> Option<U>;
    fn and_then<U, F: FnOnce(T) -> Option<U>>(self, f: F) -> Option<U>;
    fn filter<P: FnOnce(&T) -> bool>(self, p: P) -> Option<T>;
    fn ok_or<E>(self, erro: E) -> Result<T, E>;
    fn ok_or_else<E, F: FnOnce() -> E>(self, f: F) -> Result<T, E>;
    fn as_ref(&self) -> Option<&T>;
    fn as_mut(&mut self) -> Option<&mut T>;
    fn take(&mut self) -> Option<T>;
    fn replace(&mut self, valor: T) -> Option<T>;
    fn or(self, outra: Option<T>) -> Option<T>;
    fn is_some_and<F: FnOnce(T) -> bool>(self, f: F) -> bool;
    fn get_or_insert(&mut self, valor: T) -> &mut T;
    fn iter(&self) -> Iter<&T>;
    fn as_deref(&self) -> Option<&T>;
    fn cloned(self) -> Option<T>;
    fn copied(self) -> Option<T>;
}

impl Ordering {
    fn then(self, outra: Ordering) -> Ordering;
    fn then_with<F: FnOnce() -> Ordering>(self, f: F) -> Ordering;
    fn reverse(self) -> Ordering;
    fn is_lt(self) -> bool;
    fn is_gt(self) -> bool;
    fn is_eq(self) -> bool;
}

impl<T, E> Result<T, E> {
    fn is_ok(&self) -> bool;
    fn is_err(&self) -> bool;
    fn unwrap(self) -> T;
    fn expect(self, msg: &str) -> T;
    fn unwrap_err(self) -> E;
    fn expect_err(self, msg: &str) -> E;
    fn unwrap_or(self, padrao: T) -> T;
    fn unwrap_or_else<F: FnOnce(E) -> T>(self, f: F) -> T;
    fn unwrap_or_default(self) -> T;
    fn map<U, F: FnOnce(T) -> U>(self, f: F) -> Result<U, E>;
    fn map_err<G, F: FnOnce(E) -> G>(self, f: F) -> Result<T, G>;
    fn and_then<U, F: FnOnce(T) -> Result<U, E>>(self, f: F) -> Result<U, E>;
    fn ok(self) -> Option<T>;
    fn err(self) -> Option<E>;
    fn as_ref(&self) -> Result<&T, &E>;
}

impl<T> Box<T> {
    fn new(valor: T) -> Box<T>;
    fn leak(b: Box<T>) -> &'static mut T;
}

impl<T> Iter<T> {
    fn next(&mut self) -> Option<T>;
    fn map<B, F: FnMut(T) -> B>(self, f: F) -> Iter<B>;
    fn filter<P: FnMut(&T) -> bool>(self, p: P) -> Iter<T>;
    fn filter_map<B, F: FnMut(T) -> Option<B>>(self, f: F) -> Iter<B>;
    fn enumerate(self) -> Iter<(usize, T)>;
    fn count(self) -> usize;
    fn rev(self) -> Iter<T>;
    fn max(self) -> Option<T>;
    fn min(self) -> Option<T>;
    fn max_by_key<B, F: FnMut(&T) -> B>(self, f: F) -> Option<T>;
    fn min_by_key<B, F: FnMut(&T) -> B>(self, f: F) -> Option<T>;
    fn last(self) -> Option<T>;
    fn nth(&mut self, n: usize) -> Option<T>;
    fn take(self, n: usize) -> Iter<T>;
    fn skip(self, n: usize) -> Iter<T>;
    fn step_by(self, n: usize) -> Iter<T>;
    fn chain(self, outro: Iter<T>) -> Iter<T>;
    fn zip<U>(self, outro: Iter<U>) -> Iter<(T, U)>;
    fn any<P: FnMut(T) -> bool>(&mut self, p: P) -> bool;
    fn all<P: FnMut(T) -> bool>(&mut self, p: P) -> bool;
    fn find<P: FnMut(&T) -> bool>(&mut self, p: P) -> Option<T>;
    fn position<P: FnMut(T) -> bool>(&mut self, p: P) -> Option<usize>;
    fn fold<B, F: FnMut(B, T) -> B>(self, inicio: B, f: F) -> B;
    fn for_each<F: FnMut(T)>(self, f: F);
    fn peekable(self) -> Iter<T>;
    fn sum<S>(self) -> S;
    fn product<S>(self) -> S;
    fn collect<C>(self) -> C;
    fn partition<C, F: FnMut(&T) -> bool>(self, f: F) -> (C, C);
}

impl<K, V> HashMap<K, V> {
    fn new() -> HashMap<K, V>;
    fn insert(&mut self, k: K, v: V) -> Option<V>;
    fn get<Q>(&self, k: &Q) -> Option<&V>;
    fn get_mut<Q>(&mut self, k: &Q) -> Option<&mut V>;
    fn contains_key<Q>(&self, k: &Q) -> bool;
    fn remove<Q>(&mut self, k: &Q) -> Option<V>;
    fn len(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn entry(&mut self, k: K) -> Entry<K, V>;
    fn keys(&self) -> Iter<&K>;
    fn values(&self) -> Iter<&V>;
    fn values_mut(&mut self) -> Iter<&mut V>;
    fn iter(&self) -> Iter<(&K, &V)>;
    fn iter_mut(&mut self) -> Iter<(&K, &mut V)>;
    fn into_iter(self) -> Iter<(K, V)>;
    fn clear(&mut self);
}

impl<K, V> BTreeMap<K, V> {
    fn new() -> BTreeMap<K, V>;
    fn insert(&mut self, k: K, v: V) -> Option<V>;
    fn get<Q>(&self, k: &Q) -> Option<&V>;
    fn get_mut<Q>(&mut self, k: &Q) -> Option<&mut V>;
    fn contains_key<Q>(&self, k: &Q) -> bool;
    fn remove<Q>(&mut self, k: &Q) -> Option<V>;
    fn len(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn entry(&mut self, k: K) -> Entry<K, V>;
    fn keys(&self) -> Iter<&K>;
    fn values(&self) -> Iter<&V>;
    fn values_mut(&mut self) -> Iter<&mut V>;
    fn iter(&self) -> Iter<(&K, &V)>;
    fn iter_mut(&mut self) -> Iter<(&K, &mut V)>;
    fn into_iter(self) -> Iter<(K, V)>;
    fn clear(&mut self);
}

impl<T> HashSet<T> {
    fn new() -> HashSet<T>;
    fn insert(&mut self, v: T) -> bool;
    fn contains<Q>(&self, v: &Q) -> bool;
    fn remove<Q>(&mut self, v: &Q) -> bool;
    fn len(&self) -> usize;
    fn is_empty(&self) -> bool;
    fn iter(&self) -> Iter<&T>;
}

impl<K, V> Entry<K, V> {
    fn or_insert(self, v: V) -> &mut V;
    fn or_default(self) -> &mut V;
    fn or_insert_with<F: FnOnce() -> V>(self, f: F) -> &mut V;
}

impl Stdin {
    fn read_line(&self, buf: &mut String) -> Result<usize, IoError>;
    fn lines(self) -> Iter<Result<String, IoError>>;
    fn lock(&self) -> StdinLock;
}

impl StdinLock {
    fn read_line(&mut self, buf: &mut String) -> Result<usize, IoError>;
    fn lines(self) -> Iter<Result<String, IoError>>;
}

impl Stdout {
    fn flush(&mut self) -> Result<(), IoError>;
}

impl Formatter {
    fn write_str(&mut self, s: &str) -> Result<(), FmtError>;
}

impl Instant {
    fn now() -> Instant;
    fn elapsed(&self) -> Duration;
    fn duration_since(&self, antes: Instant) -> Duration;
}

impl Duration {
    fn from_secs(s: u64) -> Duration;
    fn from_millis(ms: u64) -> Duration;
    fn from_micros(us: u64) -> Duration;
    fn from_nanos(ns: u64) -> Duration;
    fn as_secs(&self) -> u64;
    fn as_millis(&self) -> u128;
    fn as_micros(&self) -> u128;
    fn as_nanos(&self) -> u128;
    fn as_secs_f64(&self) -> f64;
    fn subsec_millis(&self) -> u32;
    fn subsec_micros(&self) -> u32;
    fn subsec_nanos(&self) -> u32;
}

impl IoError {
    fn kind(&self) -> ErrorKind;
}
enum ErrorKind { NotFound, PermissionDenied, Other }

fn drop<T>(x: T);
fn forget<T>(x: T);
fn stdin() -> Stdin;
fn stdout() -> Stdout;
fn exit(codigo: i32) -> !;
fn read_to_string(caminho: &str) -> Result<String, IoError>;
fn write(caminho: &str, conteudo: &str) -> Result<(), IoError>;
fn args() -> Iter<String>;
fn max<T: Ord>(a: T, b: T) -> T;
fn min<T: Ord>(a: T, b: T) -> T;
fn swap<T>(a: &mut T, b: &mut T);
fn replace<T>(destino: &mut T, valor: T) -> T;
fn take<T: Default>(destino: &mut T) -> T;
` + metodosDosPrimitivos();

/**
 * De onde cada nome da biblioteca vem, pelo caminho que se escreve no `use`
 * e no código. `std::fs::read_to_string` e `fs::read_to_string` (com `use
 * std::fs;`) levam ao mesmo lugar.
 */
export const CAMINHOS_DO_STD: Record<string, string> = {
  'std::collections::HashMap': 'HashMap',
  'std::collections::BTreeMap': 'BTreeMap',
  'std::collections::HashSet': 'HashSet',
  'std::fmt::Display': 'Display',
  'std::fmt::Debug': 'Debug',
  'std::fmt::Formatter': 'Formatter',
  'std::fmt::Result': 'fmt::Result',
  'std::fmt::Error': 'FmtError',
  'std::io::stdin': 'stdin',
  'std::io::stdout': 'stdout',
  'std::io::Write': 'Write',
  'std::io::BufRead': 'BufRead',
  'std::io::StdinLock': 'StdinLock',
  'std::io::Read': 'Write',
  'std::io::Error': 'IoError',
  'std::io::ErrorKind': 'ErrorKind',
  'std::io::Result': 'io::Result',
  'std::fs::read_to_string': 'read_to_string',
  'std::fs::write': 'write',
  'std::env::args': 'args',
  'std::time::Instant': 'Instant',
  'std::time::Duration': 'Duration',
  'std::process::exit': 'exit',
  'std::cmp::max': 'max',
  'std::cmp::min': 'min',
  'std::cmp::Ordering': 'Ordering',
  'std::cmp::Reverse': 'Reverse',
  'std::mem::swap': 'swap',
  'std::mem::replace': 'replace',
  'std::mem::take': 'take',
  'std::mem::drop': 'drop',
  'std::mem::forget': 'forget',
  'std::num::ParseIntError': 'ParseIntError',
  'std::num::ParseFloatError': 'ParseFloatError',
  'std::string::String': 'String',
  'std::vec::Vec': 'Vec',
  'std::boxed::Box': 'Box',
  'std::option::Option': 'Option',
  'std::result::Result': 'Result',
};

/** Os módulos que um `use std::x;` traz como nome. */
export const MODULOS_DO_STD = new Set(['std::fmt', 'std::io', 'std::fs', 'std::env', 'std::process', 'std::cmp', 'std::mem', 'std::collections', 'std::num', 'std::time']);

/** O que está à mão sem `use` nenhum (o prelúdio). */
export const PRELUDIO = new Set(['String', 'Vec', 'Option', 'Result', 'Box', 'Some', 'None', 'Ok', 'Err', 'drop', 'Clone', 'Copy', 'PartialEq', 'Eq', 'PartialOrd', 'Ord', 'Default', 'Drop', 'ToString', 'Iterator']);
