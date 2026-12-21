/**
 * O pedaço da biblioteca do Go que serve a rede: `net/url`, `net/http`,
 * `encoding/json` e `log`, para o projeto da CC-SI003 que escolhe ser um
 * serviço.
 *
 * Mora num arquivo à parte de `goBiblioteca.ts` só pelo tamanho; o simulador
 * lê os dois do mesmo jeito. O que é regra escrevível em Go está em Go — o
 * `HandlerFunc` que chama a si mesmo, o `Header` que é um mapa com métodos,
 * o `Encoder` que escreve no `io.Writer` que receber —, e o resto é nativo
 * (`goNativosWeb.ts`): o casamento de rotas do Go 1.22, a resposta que guarda
 * o que foi escrito, e o JSON, que no Go de verdade é feito com reflexão.
 *
 * As funções escritas em Go aqui não aparecem na pilha de quem estuda (o
 * executor as tira), como as do Go de verdade também saem da pilha que as
 * travas comparam: o que importa é a linha do programa.
 */

export const FONTES_DA_WEB: Record<string, string> = {
  'net/url': `package url

type Values map[string][]string

func (v Values) Get(key string) string {
	vs := v[key]
	if len(vs) == 0 {
		return ""
	}
	return vs[0]
}

func (v Values) Has(key string) bool {
	_, ok := v[key]
	return ok
}

func (v Values) Set(key, value string) {
	v[key] = []string{value}
}

func (v Values) Add(key, value string) {
	v[key] = append(v[key], value)
}

func (v Values) Del(key string) {
	delete(v, key)
}

func (v Values) Encode() string

type URL struct {
	Scheme   string
	Host     string
	Path     string
	RawQuery string
}

func (u *URL) Query() Values {
	v, _ := ParseQuery(u.RawQuery)
	return v
}

func (u *URL) String() string

func ParseQuery(query string) (Values, error)
func QueryEscape(s string) string
func QueryUnescape(s string) (string, error)
func PathEscape(s string) string
`,
  log: `package log

func Println(v ...any)
func Printf(format string, v ...any)
func Print(v ...any)
func Fatal(v ...any)
func Fatalf(format string, v ...any)
func Fatalln(v ...any)
func Panic(v ...any)
func Panicf(format string, v ...any)
func SetFlags(flag int)
func SetPrefix(prefix string)
func Flags() int
func Prefix() string

const (
	Ldate         = 1
	Ltime         = 2
	Lmicroseconds = 4
	Llongfile     = 8
	Lshortfile    = 16
	LUTC          = 32
	Lmsgprefix    = 64
	LstdFlags     = Ldate | Ltime
)
`,
  'encoding/json': `package json

import "io"

type SyntaxError struct {
	msg    string
	Offset int64
}

func (e *SyntaxError) Error() string { return e.msg }

type UnmarshalTypeError struct {
	msg    string
	Value  string
	Offset int64
	Struct string
	Field  string
}

func (e *UnmarshalTypeError) Error() string { return e.msg }

type InvalidUnmarshalError struct {
	msg string
}

func (e *InvalidUnmarshalError) Error() string { return e.msg }

type UnsupportedTypeError struct {
	msg string
}

func (e *UnsupportedTypeError) Error() string { return e.msg }

type UnsupportedValueError struct {
	Str string
}

func (e *UnsupportedValueError) Error() string { return "json: unsupported value: " + e.Str }

func Marshal(v any) ([]byte, error)
func MarshalIndent(v any, prefix, indent string) ([]byte, error)
func Unmarshal(data []byte, v any) error
func Valid(data []byte) bool

func codificar(v any, escape bool, prefix, indent string) ([]byte, error)
func decodificar(data []byte, v any, estrito bool) (int, error)

type Encoder struct {
	w      io.Writer
	escape bool
	prefix string
	indent string
}

func NewEncoder(w io.Writer) *Encoder {
	return &Encoder{w: w, escape: true}
}

func (enc *Encoder) Encode(v any) error {
	b, err := codificar(v, enc.escape, enc.prefix, enc.indent)
	if err != nil {
		return err
	}
	b = append(b, '\\n')
	_, err = enc.w.Write(b)
	return err
}

func (enc *Encoder) SetIndent(prefix, indent string) {
	enc.prefix = prefix
	enc.indent = indent
}

func (enc *Encoder) SetEscapeHTML(on bool) {
	enc.escape = on
}

type Decoder struct {
	r       io.Reader
	buf     []byte
	lido    bool
	pos     int
	estrito bool
}

func NewDecoder(r io.Reader) *Decoder {
	return &Decoder{r: r}
}

func (dec *Decoder) DisallowUnknownFields() {
	dec.estrito = true
}

func (dec *Decoder) Decode(v any) error {
	if !dec.lido {
		b, err := io.ReadAll(dec.r)
		dec.lido = true
		dec.buf = b
		if err != nil {
			return err
		}
	}
	n, err := decodificar(dec.buf[dec.pos:], v, dec.estrito)
	dec.pos += n
	return err
}

func (dec *Decoder) More() bool
`,
  'net/http': `package http

import (
	"io"
	"net/url"
	"strings"
)

const (
	MethodGet     = "GET"
	MethodHead    = "HEAD"
	MethodPost    = "POST"
	MethodPut     = "PUT"
	MethodPatch   = "PATCH"
	MethodDelete  = "DELETE"
	MethodOptions = "OPTIONS"
)

const (
	StatusContinue            = 100
	StatusOK                  = 200
	StatusCreated             = 201
	StatusAccepted            = 202
	StatusNoContent           = 204
	StatusMovedPermanently    = 301
	StatusFound               = 302
	StatusSeeOther            = 303
	StatusNotModified         = 304
	StatusTemporaryRedirect   = 307
	StatusPermanentRedirect   = 308
	StatusBadRequest          = 400
	StatusUnauthorized        = 401
	StatusForbidden           = 403
	StatusNotFound            = 404
	StatusMethodNotAllowed    = 405
	StatusConflict            = 409
	StatusGone                = 410
	StatusUnsupportedMediaType = 415
	StatusTeapot              = 418
	StatusUnprocessableEntity = 422
	StatusTooManyRequests     = 429
	StatusInternalServerError = 500
	StatusNotImplemented      = 501
	StatusBadGateway          = 502
	StatusServiceUnavailable  = 503
)

type Header map[string][]string

func CanonicalHeaderKey(s string) string

func (h Header) Set(key, value string) {
	h[CanonicalHeaderKey(key)] = []string{value}
}

func (h Header) Add(key, value string) {
	k := CanonicalHeaderKey(key)
	h[k] = append(h[k], value)
}

func (h Header) Get(key string) string {
	v := h[CanonicalHeaderKey(key)]
	if len(v) == 0 {
		return ""
	}
	return v[0]
}

func (h Header) Values(key string) []string {
	return h[CanonicalHeaderKey(key)]
}

func (h Header) Del(key string) {
	delete(h, CanonicalHeaderKey(key))
}

type ResponseWriter interface {
	Header() Header
	Write([]byte) (int, error)
	WriteHeader(statusCode int)
}

type Handler interface {
	ServeHTTP(ResponseWriter, *Request)
}

type HandlerFunc func(ResponseWriter, *Request)

func (f HandlerFunc) ServeHTTP(w ResponseWriter, r *Request) {
	f(w, r)
}

type Request struct {
	Method        string
	URL           *url.URL
	Proto         string
	Header        Header
	Body          io.ReadCloser
	ContentLength int64
	Host          string
	RemoteAddr    string
	RequestURI    string
	Pattern       string
	valores       map[string]string
}

func (r *Request) PathValue(name string) string {
	return r.valores[name]
}

func (r *Request) SetPathValue(name, value string) {
	if r.valores == nil {
		r.valores = map[string]string{}
	}
	r.valores[name] = value
}

func (r *Request) FormValue(key string) string
func (r *Request) UserAgent() string {
	return r.Header.Get("User-Agent")
}

type corpo struct {
	r *strings.Reader
}

func (c *corpo) Read(p []byte) (int, error) {
	return c.r.Read(p)
}

func (c *corpo) Close() error {
	return nil
}

type response struct {
	cabecalho Header
}

func (w *response) Header() Header {
	return w.cabecalho
}

func (w *response) Write(b []byte) (int, error)
func (w *response) WriteHeader(code int)

type ServeMux struct {
	id int
}

func NewServeMux() *ServeMux

func (mux *ServeMux) Handle(pattern string, handler Handler)

func (mux *ServeMux) HandleFunc(pattern string, handler func(ResponseWriter, *Request)) {
	mux.Handle(pattern, HandlerFunc(handler))
}

func (mux *ServeMux) ServeHTTP(w ResponseWriter, r *Request)

var DefaultServeMux *ServeMux

func Handle(pattern string, handler Handler) {
	DefaultServeMux.Handle(pattern, handler)
}

func HandleFunc(pattern string, handler func(ResponseWriter, *Request)) {
	DefaultServeMux.Handle(pattern, HandlerFunc(handler))
}

func Error(w ResponseWriter, error string, code int) {
	h := w.Header()
	h.Del("Content-Length")
	h.Set("Content-Type", "text/plain; charset=utf-8")
	h.Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(code)
	io.WriteString(w, error+"\\n")
}

func NotFound(w ResponseWriter, r *Request) {
	Error(w, "404 page not found", StatusNotFound)
}

func NotFoundHandler() Handler {
	return HandlerFunc(NotFound)
}

func Redirect(w ResponseWriter, r *Request, url string, code int)

func StatusText(code int) string

func ListenAndServe(addr string, handler Handler) error

type Server struct {
	Addr    string
	Handler Handler
}

func (srv *Server) ListenAndServe() error {
	return ListenAndServe(srv.Addr, srv.Handler)
}

var ErrServerClosed error
`,
};

/** Os pacotes de rede entram na ordem da biblioteca depois dos que eles importam. */
export const ORDEM_DA_WEB = ['net/url', 'log', 'encoding/json', 'net/http'];
