/**
 * A biblioteca do Swift da plataforma, escrita como interface Swift.
 *
 * São só as assinaturas — o que um `.swiftinterface` mostra —, e o analisador
 * as lê como lê o programa de quem estuda. Escrevê-las em TypeScript seria
 * uma segunda fonte de tipos: um rótulo a mais num parâmetro, um opcional
 * esquecido no retorno de `first`, e a mensagem do compilador sairia
 * diferente da do `swiftc` sem nada avisar. O corpo de cada uma está no
 * executor (`swiftExecucao.ts`), pelo nome do tipo e do membro.
 *
 * É o pedaço que a CC-MB004 usa. O que falta é recusado pelo analisador
 * como membro que não existe — e, quando existe no Swift de verdade, como
 * limite do simulador (`MEMBROS_REAIS` no analisador).
 */
export const BIBLIOTECAS_SWIFT: Record<string, string> = {
  Swift: `
protocol Equatable {}
protocol Hashable: Equatable {}
protocol Comparable: Equatable {}
protocol CustomStringConvertible {
    var description: String { get }
}
protocol Identifiable {
    var id: ID { get }
}
protocol CaseIterable {}
protocol Sendable {}
protocol Error {}
protocol Decodable {}
protocol Encodable {}
protocol Codable: Decodable, Encodable {}
protocol ExpressibleByArrayLiteral {}

struct Int: Hashable, Comparable, CustomStringConvertible, Sendable {
    init(_ v: Int)
    init(_ v: Double)
    init?(_ texto: String)
    var description: String { get }
    func isMultiple(of outro: Int) -> Bool
    static var max: Int { get }
    static var min: Int { get }
    static func random(in intervalo: ClosedRange<Int>) -> Int
    static func random(in intervalo: Range<Int>) -> Int
}

struct Double: Hashable, Comparable, CustomStringConvertible, Sendable {
    init(_ v: Double)
    init(_ v: Int)
    init?(_ texto: String)
    var description: String { get }
    func rounded() -> Double
    static var pi: Double { get }
    static var infinity: Double { get }
    static func random(in intervalo: ClosedRange<Double>) -> Double
}

struct Bool: Hashable, CustomStringConvertible, Sendable {
    init(_ v: Bool)
    var description: String { get }
    mutating func toggle()
    static func random() -> Bool
}

struct Character: Hashable, Comparable, CustomStringConvertible, Sendable {
    init(_ texto: String)
    var description: String { get }
    var isLetter: Bool { get }
    var isNumber: Bool { get }
    var isUppercase: Bool { get }
    func uppercased() -> String
    func lowercased() -> String
}

struct String: Hashable, Comparable, CustomStringConvertible, Sendable {
    init()
    init(_ v: String)
    init(_ v: Int)
    init(_ v: Double)
    init(_ v: Character)
    init(_ v: Bool)
    init(describing v: Any)
    init(repeating texto: String, count: Int)
    var count: Int { get }
    var isEmpty: Bool { get }
    var description: String { get }
    var first: Character? { get }
    var last: Character? { get }
    func uppercased() -> String
    func lowercased() -> String
    func hasPrefix(_ prefixo: String) -> Bool
    func hasSuffix(_ sufixo: String) -> Bool
    func contains(_ outro: String) -> Bool
    func reversed() -> [Character]
    func split(separator: Character) -> [String]
    mutating func append(_ outro: String)
}

struct Array<Element>: CustomStringConvertible {
    init()
    init(repeating valor: Element, count: Int)
    var count: Int { get }
    var isEmpty: Bool { get }
    var first: Element? { get }
    var last: Element? { get }
    var indices: Range<Int> { get }
    var description: String { get }
    mutating func append(_ novo: Element)
    mutating func append(contentsOf outros: [Element])
    mutating func insert(_ novo: Element, at posicao: Int)
    mutating func remove(at posicao: Int) -> Element
    mutating func removeFirst() -> Element
    mutating func removeLast() -> Element
    mutating func removeAll()
    mutating func removeAll(where condicao: (Element) -> Bool)
    mutating func sort()
    mutating func sort(by antes: (Element, Element) -> Bool)
    func contains(_ procurado: Element) -> Bool
    func contains(where condicao: (Element) -> Bool) -> Bool
    func allSatisfy(_ condicao: (Element) -> Bool) -> Bool
    func first(where condicao: (Element) -> Bool) -> Element?
    func firstIndex(of procurado: Element) -> Int?
    func firstIndex(where condicao: (Element) -> Bool) -> Int?
    func map<T>(_ transformar: (Element) -> T) -> [T]
    func compactMap<T>(_ transformar: (Element) -> T?) -> [T]
    func filter(_ condicao: (Element) -> Bool) -> [Element]
    func reduce<R>(_ inicial: R, _ juntar: (R, Element) -> R) -> R
    func forEach(_ fazer: (Element) -> Void)
    func sorted() -> [Element]
    func sorted(by antes: (Element, Element) -> Bool) -> [Element]
    func reversed() -> [Element]
    func max() -> Element?
    func max(by antes: (Element, Element) -> Bool) -> Element?
    func min() -> Element?
    func min(by antes: (Element, Element) -> Bool) -> Element?
    func enumerated() -> [(offset: Int, element: Element)]
    func joined(separator: String) -> String
    func prefix(_ quantos: Int) -> [Element]
    func shuffled() -> [Element]
    func randomElement() -> Element?
}

struct Dictionary<Key, Value>: CustomStringConvertible {
    init()
    var count: Int { get }
    var isEmpty: Bool { get }
    var keys: [Key] { get }
    var values: [Value] { get }
    var description: String { get }
    mutating func removeValue(forKey chave: Key) -> Value?
    mutating func updateValue(_ valor: Value, forKey chave: Key) -> Value?
    mutating func removeAll()
    func sorted(by antes: ((key: Key, value: Value), (key: Key, value: Value)) -> Bool) -> [(key: Key, value: Value)]
    func mapValues<T>(_ transformar: (Value) -> T) -> [Key: T]
    func filter(_ condicao: ((key: Key, value: Value)) -> Bool) -> [Key: Value]
}

struct Set<Element>: CustomStringConvertible {
    init()
    init(_ itens: [Element])
    var count: Int { get }
    var isEmpty: Bool { get }
    var description: String { get }
    mutating func insert(_ novo: Element) -> (inserted: Bool, memberAfterInsert: Element)
    mutating func remove(_ velho: Element) -> Element?
    func contains(_ procurado: Element) -> Bool
    func sorted() -> [Element]
}

struct ClosedRange<Bound> {
    var lowerBound: Bound { get }
    var upperBound: Bound { get }
    var count: Int { get }
    func contains(_ valor: Bound) -> Bool
    func map<T>(_ transformar: (Bound) -> T) -> [T]
    func filter(_ condicao: (Bound) -> Bool) -> [Bound]
    func max(by antes: (Bound, Bound) -> Bool) -> Bound?
    func min(by antes: (Bound, Bound) -> Bool) -> Bound?
    func reversed() -> [Bound]
}

struct Range<Bound> {
    var lowerBound: Bound { get }
    var upperBound: Bound { get }
    var count: Int { get }
    func contains(_ valor: Bound) -> Bool
    func map<T>(_ transformar: (Bound) -> T) -> [T]
    func filter(_ condicao: (Bound) -> Bool) -> [Bound]
    func max(by antes: (Bound, Bound) -> Bool) -> Bound?
    func min(by antes: (Bound, Bound) -> Bool) -> Bound?
    func reversed() -> [Bound]
}

struct Never {}

/**
 * A tarefa: \`Task { }\` começa um trabalho \`async\` que roda depois, por
 * conta própria. Não é genérica aqui — o simulador não devolve o valor da
 * tarefa, e as lições não o pedem.
 */
struct Task {
    init(operation: @escaping () async throws -> Void)
    func cancel()
    static func sleep(nanoseconds duracao: UInt64) async throws
    static func sleep(for duracao: Duration) async throws
}

struct UInt64 {}
struct Duration {
    static func seconds(_ s: Int) -> Duration
    static func milliseconds(_ ms: Int) -> Duration
}
struct UUID: Hashable, CustomStringConvertible {
    init()
    var uuidString: String { get }
    var description: String { get }
}

func print(_ itens: Any..., separator: String = " ", terminator: String = "\\n")
func readLine() -> String?
func max<T>(_ a: T, _ b: T) -> T
func min<T>(_ a: T, _ b: T) -> T
func abs<T>(_ x: T) -> T
func fatalError(_ mensagem: String = "") -> Never
func precondition(_ condicao: Bool, _ mensagem: String = "")
func assert(_ condicao: Bool, _ mensagem: String = "")
`,
  Foundation: `
/** Os bytes que chegaram: da rede, do disco. O simulador guarda o texto. */
struct Data: CustomStringConvertible {
    var count: Int { get }
    var description: String { get }
    var isEmpty: Bool { get }
}

extension String {
    init?(data: Data, encoding: String.Encoding)
    func data(using encoding: String.Encoding) -> Data?
    enum Encoding {
        case utf8
    }
}

struct URL: Hashable, CustomStringConvertible {
    init?(string: String)
    var absoluteString: String { get }
    var description: String { get }
}

extension Error {
    var localizedDescription: String { get }
}

struct URLError: Error, CustomStringConvertible {
    enum Code {
        case notConnectedToInternet
        case timedOut
        case cannotFindHost
        case badServerResponse
    }
    var code: Code { get }
    var description: String { get }
}

class URLResponse {}

class HTTPURLResponse: URLResponse {
    var statusCode: Int { get }
}

class URLSession {
    static var shared: URLSession { get }
    func data(from url: URL) async throws -> (Data, URLResponse)
}

class JSONDecoder {
    init()
    func decode<T>(_ tipo: T.Type, from dados: Data) throws -> T
}

class JSONEncoder {
    init()
    func encode<T>(_ valor: T) throws -> Data
}

struct DecodingError: Error, CustomStringConvertible {
    var description: String { get }
}

class UserDefaults {
    static var standard: UserDefaults { get }
    func set(_ valor: Any?, forKey chave: String)
    func string(forKey chave: String) -> String?
    func integer(forKey chave: String) -> Int
    func bool(forKey chave: String) -> Bool
    func double(forKey chave: String) -> Double
    func stringArray(forKey chave: String) -> [String]?
    func data(forKey chave: String) -> Data?
    func removeObject(forKey chave: String)
}
`,
  UserNotifications: `
/** O que o app pede ao pedir licença para notificar: escreve-se como lista, \`[.alert, .sound]\`. */
struct UNAuthorizationOptions: ExpressibleByArrayLiteral {
    static var alert: UNAuthorizationOptions { get }
    static var sound: UNAuthorizationOptions { get }
    static var badge: UNAuthorizationOptions { get }
}

class UNUserNotificationCenter {
    static func current() -> UNUserNotificationCenter
    func requestAuthorization(options: UNAuthorizationOptions) async throws -> Bool
    func add(_ pedido: UNNotificationRequest) async throws
    func removeAllPendingNotificationRequests()
}

class UNNotificationContent {}

class UNMutableNotificationContent: UNNotificationContent {
    init()
    var title: String
    var body: String
}

class UNNotificationTrigger {}

class UNTimeIntervalNotificationTrigger: UNNotificationTrigger {
    init(timeInterval: Double, repeats: Bool)
}

class UNNotificationRequest {
    init(identifier: String, content: UNNotificationContent, trigger: UNNotificationTrigger?)
}
`,
};