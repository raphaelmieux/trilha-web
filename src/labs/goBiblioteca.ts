/**
 * A biblioteca do simulador de Go, escrita em Go.
 *
 * As funções sem corpo são as que o Go escreve em assembly ou dentro do
 * runtime: o executor as atende pelo nome (`goNativos.ts`). O resto — os
 * tipos, as assinaturas, as constantes — é lido pelo mesmo analisador que lê
 * o programa de quem estuda, e é por isso que `fmt.Println` devolve dois
 * valores na mensagem do compilador, e `time.Duration` sai "int64 type
 * time.Duration": são as declarações de verdade, e não uma tabela ao lado.
 *
 * Só o pedaço da biblioteca que a vereda usa está aqui. O que faltar sai
 * como "undefined: pacote.Nome", que é o que o compilador diria de um nome
 * que não existe — e o terminal avisa, em português, que o simulador não o
 * tem.
 */

import { FONTES_DA_WEB, ORDEM_DA_WEB } from './goBibliotecaWeb';

export const FONTES_DA_BIBLIOTECA: Record<string, string> = {
  ...FONTES_DA_WEB,
  errors: `package errors

type errorString struct {
	s string
}

func (e *errorString) Error() string

func New(text string) error
func Is(err, target error) bool
func As(err error, target any) bool
func Unwrap(err error) error
func Join(errs ...error) error
`,
  io: `package io

type Writer interface {
	Write(p []byte) (n int, err error)
}

type Reader interface {
	Read(p []byte) (n int, err error)
}

type Closer interface {
	Close() error
}

type ReadCloser interface {
	Reader
	Closer
}

type StringWriter interface {
	WriteString(s string) (n int, err error)
}

var EOF error
var ErrUnexpectedEOF error

func WriteString(w Writer, s string) (n int, err error) {
	if sw, ok := w.(StringWriter); ok {
		return sw.WriteString(s)
	}
	return w.Write([]byte(s))
}

func ReadAll(r Reader) ([]byte, error) {
	b := make([]byte, 0, 512)
	for {
		n, err := r.Read(b[len(b):cap(b)])
		b = b[:len(b)+n]
		if err != nil {
			if err == EOF {
				err = nil
			}
			return b, err
		}
		if len(b) == cap(b) {
			b = append(b, 0)[:len(b)]
		}
	}
}
`,
  fmt: `package fmt

import "io"

type wrapError struct {
	msg string
	err error
}

func (e *wrapError) Error() string
func (e *wrapError) Unwrap() error

type Stringer interface {
	String() string
}

func Println(a ...any) (n int, err error)
func Printf(format string, a ...any) (n int, err error)
func Print(a ...any) (n int, err error)
func Sprintf(format string, a ...any) string
func Sprint(a ...any) string
func Sprintln(a ...any) string
func Errorf(format string, a ...any) error
func Fprintln(w io.Writer, a ...any) (n int, err error)
func Fprintf(w io.Writer, format string, a ...any) (n int, err error)
func Fprint(w io.Writer, a ...any) (n int, err error)
func Scan(a ...any) (n int, err error)
func Scanln(a ...any) (n int, err error)
func Sscanf(str string, format string, a ...any) (n int, err error)
func Sscan(str string, a ...any) (n int, err error)
`,
  'io/fs': `package fs

type FileMode uint32

type PathError struct {
	Op   string
	Path string
	Err  error
}

func (e *PathError) Error() string

var ErrNotExist error
`,
  os: `package os

import "io/fs"

type FileMode = fs.FileMode
type PathError = fs.PathError

var ErrNotExist error

type File struct {
	nome string
}

func (f *File) Write(b []byte) (n int, err error)
func (f *File) WriteString(s string) (n int, err error)
func (f *File) Read(b []byte) (n int, err error)
func (f *File) Close() error
func (f *File) Name() string

var Args []string
var Stdin *File
var Stdout *File
var Stderr *File

func Exit(code int)
func Getenv(key string) string
func Setenv(key, value string) error
func ReadFile(name string) ([]byte, error)
func WriteFile(name string, data []byte, perm FileMode) error
func Open(name string) (*File, error)
func Create(name string) (*File, error)
func Remove(name string) error
`,
  strings: `package strings

type Builder struct {
	s string
}

func (b *Builder) WriteString(s string) (int, error)
func (b *Builder) Write(p []byte) (int, error)
func (b *Builder) WriteByte(c byte) error
func (b *Builder) WriteRune(r rune) (int, error)
func (b *Builder) String() string
func (b *Builder) Len() int
func (b *Builder) Reset()

type Reader struct {
	s string
}

func (r *Reader) Read(b []byte) (n int, err error)

func NewReader(s string) *Reader
func Contains(s, substr string) bool
func ContainsRune(s string, r rune) bool
func HasPrefix(s, prefix string) bool
func HasSuffix(s, suffix string) bool
func Index(s, substr string) int
func LastIndex(s, substr string) int
func Split(s, sep string) []string
func SplitN(s, sep string, n int) []string
func Join(elems []string, sep string) string
func Fields(s string) []string
func ToUpper(s string) string
func ToLower(s string) string
func TrimSpace(s string) string
func Trim(s, cutset string) string
func TrimLeft(s, cutset string) string
func TrimRight(s, cutset string) string
func TrimPrefix(s, prefix string) string
func TrimSuffix(s, suffix string) string
func Repeat(s string, count int) string
func Replace(s, old, new string, n int) string
func ReplaceAll(s, old, new string) string
func Count(s, substr string) int
func EqualFold(s, t string) bool
func Title(s string) string
func Cut(s, sep string) (before, after string, found bool)
`,
  strconv: `package strconv

type NumError struct {
	Func string
	Num  string
	Err  error
}

func (e *NumError) Error() string

var ErrSyntax error
var ErrRange error

func Atoi(s string) (int, error)
func Itoa(i int) string
func ParseInt(s string, base int, bitSize int) (int64, error)
func ParseFloat(s string, bitSize int) (float64, error)
func ParseBool(str string) (bool, error)
func FormatInt(i int64, base int) string
func FormatFloat(f float64, fmt byte, prec, bitSize int) string
func Quote(s string) string
`,
  time: `package time

type Duration int64

const (
	Nanosecond  Duration = 1
	Microsecond          = 1000 * Nanosecond
	Millisecond          = 1000 * Microsecond
	Second               = 1000 * Millisecond
	Minute               = 60 * Second
	Hour                 = 60 * Minute
)

func (d Duration) String() string
func (d Duration) Seconds() float64
func (d Duration) Milliseconds() int64
func (d Duration) Microseconds() int64
func (d Duration) Nanoseconds() int64
func (d Duration) Minutes() float64
func (d Duration) Round(m Duration) Duration
func (d Duration) Truncate(m Duration) Duration

type Time struct {
	ns int64
}

func (t Time) Sub(u Time) Duration
func (t Time) Unix() int64
func (t Time) UnixNano() int64
func (t Time) Year() int
func (t Time) Format(layout string) string
func (t Time) Add(d Duration) Time
func (t Time) Before(u Time) bool
func (t Time) After(u Time) bool

func Now() Time
func Since(t Time) Duration
func Sleep(d Duration)
func After(d Duration) <-chan Time
func Tick(d Duration) <-chan Time
`,
  sync: `package sync

type WaitGroup struct {
	n int
}

func (wg *WaitGroup) Add(delta int)
func (wg *WaitGroup) Done()
func (wg *WaitGroup) Wait()

type Mutex struct {
	trancado bool
}

func (m *Mutex) Lock()
func (m *Mutex) Unlock()
func (m *Mutex) TryLock() bool

type RWMutex struct {
	trancado bool
}

func (m *RWMutex) Lock()
func (m *RWMutex) Unlock()
func (m *RWMutex) RLock()
func (m *RWMutex) RUnlock()

type Once struct {
	feito bool
}

func (o *Once) Do(f func())
`,
  'sync/atomic': `package atomic

func AddInt64(addr *int64, delta int64) (new int64)
func AddInt32(addr *int32, delta int32) (new int32)
func LoadInt64(addr *int64) (val int64)
func StoreInt64(addr *int64, val int64)

type Int64 struct {
	v int64
}

func (x *Int64) Add(delta int64) (new int64)
func (x *Int64) Load() int64
func (x *Int64) Store(val int64)

type Int32 struct {
	v int32
}

func (x *Int32) Add(delta int32) (new int32)
func (x *Int32) Load() int32
`,
  math: `package math

const Pi = 3.14159265358979323846264338327950288419716939937510582097494459
const E = 2.71828182845904523536028747135266249775724709369995957496696763
const MaxInt = 1<<63 - 1
const MinInt = -1 << 63
const MaxInt64 = 1<<63 - 1
const MaxInt32 = 1<<31 - 1
const MaxFloat64 = 1.79769313486231570814527423731704356798070e+308

func Sqrt(x float64) float64
func Pow(x, y float64) float64
func Abs(x float64) float64
func Floor(x float64) float64
func Ceil(x float64) float64
func Round(x float64) float64
func Trunc(x float64) float64
func Max(x, y float64) float64
func Min(x, y float64) float64
func Mod(x, y float64) float64
func Inf(sign int) float64
func IsNaN(f float64) bool
func IsInf(f float64, sign int) bool
func NaN() float64
func Log(x float64) float64
func Log10(x float64) float64
func Exp(x float64) float64
func Sin(x float64) float64
func Cos(x float64) float64
`,
  sort: `package sort

func Ints(x []int)
func Strings(x []string)
func Float64s(x []float64)
func Slice(x any, less func(i, j int) bool)
func SliceStable(x any, less func(i, j int) bool)
func SearchInts(a []int, x int) int
func IntsAreSorted(x []int) bool
`,
  bufio: `package bufio

import "io"

type Scanner struct {
	r io.Reader
}

func (s *Scanner) Scan() bool
func (s *Scanner) Text() string
func (s *Scanner) Err() error

type Reader struct {
	r io.Reader
}

func (b *Reader) ReadString(delim byte) (string, error)

type Writer struct {
	w io.Writer
}

func (b *Writer) WriteString(s string) (int, error)
func (b *Writer) Flush() error

func NewScanner(r io.Reader) *Scanner
func NewReader(rd io.Reader) *Reader
func NewWriter(w io.Writer) *Writer
`,
  flag: `package flag

func Int(name string, value int, usage string) *int
func String(name string, value string, usage string) *string
func Bool(name string, value bool, usage string) *bool
func Float64(name string, value float64, usage string) *float64
func Duration(name string, value int64, usage string) *int64
func Parse()
func Args() []string
func NArg() int
func Arg(i int) string
func Parsed() bool
func PrintDefaults()
`,
  unicode: `package unicode

func IsUpper(r rune) bool
func IsLower(r rune) bool
func IsLetter(r rune) bool
func IsDigit(r rune) bool
func IsSpace(r rune) bool
func ToUpper(r rune) rune
func ToLower(r rune) rune
`,
  'math/rand': `package rand

func Intn(n int) int
func Float64() float64
func Shuffle(n int, swap func(i, j int))
`,
  runtime: `package runtime

func NumCPU() int
func GOMAXPROCS(n int) int
func NumGoroutine() int
func Gosched()
func GC()
func KeepAlive(x any)
func ReadMemStats(m *MemStats)

type MemStats struct {
	Alloc         uint64
	TotalAlloc    uint64
	Sys           uint64
	Lookups       uint64
	Mallocs       uint64
	Frees         uint64
	HeapAlloc     uint64
	HeapSys       uint64
	HeapIdle      uint64
	HeapInuse     uint64
	HeapReleased  uint64
	HeapObjects   uint64
	StackInuse    uint64
	StackSys      uint64
	MSpanInuse    uint64
	MSpanSys      uint64
	MCacheInuse   uint64
	MCacheSys     uint64
	BuckHashSys   uint64
	GCSys         uint64
	OtherSys      uint64
	NextGC        uint64
	LastGC        uint64
	PauseTotalNs  uint64
	PauseNs       [256]uint64
	PauseEnd      [256]uint64
	NumGC         uint32
	NumForcedGC   uint32
	GCCPUFraction float64
	EnableGC      bool
	DebugGC       bool
}
`,
};

/** Em que ordem os pacotes se leem: quem importa vem depois de quem é importado. */
export const ORDEM_DA_BIBLIOTECA = [
  'errors', 'io', 'fmt', 'io/fs', 'os', 'strings', 'strconv', 'time', 'sync', 'sync/atomic', 'math', 'sort', 'bufio',
  'flag', 'unicode', 'math/rand', 'runtime', ...ORDEM_DA_WEB,
];
