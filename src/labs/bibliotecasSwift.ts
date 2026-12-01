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
protocol Codable {}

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
};
