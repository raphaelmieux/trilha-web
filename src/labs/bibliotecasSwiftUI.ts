/**
 * O SwiftUI da plataforma, escrito como interface Swift.
 *
 * Pela razão da biblioteca do Swift (`bibliotecasSwift.ts`): o analisador lê
 * estas assinaturas como lê o programa, e o erro de quem escreve
 * `Toggle("Presente", isOn: presente)` sem o `$` sai pela mesma conta que
 * confere tudo — "cannot convert value of type 'Bool' to expected argument
 * type 'Binding<Bool>'". O que cada tela faz quando roda está no host
 * (`appIos.ts`), pela assinatura.
 *
 * Os nomes dos parâmetros e os rótulos são os do SwiftUI de verdade, porque
 * é o rótulo que se escreve na chamada. O tipo genérico das telas
 * (`VStack<Content>`) ficou de fora: ele só aparece em mensagem que a vereda
 * não provoca, e o job macOS do CI compila cada exemplo e cada solução de
 * referência com o SwiftUI de verdade, para a biblioteca escrita à mão não
 * aceitar o que ele recusa.
 */
export const BIBLIOTECA_SWIFTUI = `
protocol View {
    var body: some View { get }
}
protocol App {
    var body: some Scene { get }
}
protocol Scene {}
protocol ShapeStyle {}
protocol PrimitiveButtonStyle {}
protocol ListStyle {}

struct KeyPath<Root, Value> {}

struct Binding<Value> {
    var wrappedValue: Value { get }
    static func constant(_ valor: Value) -> Binding<Value>
}

struct Font {
    static var largeTitle: Font { get }
    static var title: Font { get }
    static var title2: Font { get }
    static var title3: Font { get }
    static var headline: Font { get }
    static var subheadline: Font { get }
    static var body: Font { get }
    static var callout: Font { get }
    static var footnote: Font { get }
    static var caption: Font { get }
    static func system(size: Double) -> Font
}

struct Color: View, ShapeStyle {
    init(red: Double, green: Double, blue: Double)
    var body: some View { get }
    static var red: Color { get }
    static var orange: Color { get }
    static var yellow: Color { get }
    static var green: Color { get }
    static var mint: Color { get }
    static var teal: Color { get }
    static var cyan: Color { get }
    static var blue: Color { get }
    static var indigo: Color { get }
    static var purple: Color { get }
    static var pink: Color { get }
    static var brown: Color { get }
    static var white: Color { get }
    static var gray: Color { get }
    static var black: Color { get }
    static var clear: Color { get }
    static var primary: Color { get }
    static var secondary: Color { get }
    static var accentColor: Color { get }
}

struct TintShapeStyle: ShapeStyle {}
extension ShapeStyle {
    static var red: Color { get }
    static var orange: Color { get }
    static var yellow: Color { get }
    static var green: Color { get }
    static var mint: Color { get }
    static var teal: Color { get }
    static var cyan: Color { get }
    static var blue: Color { get }
    static var indigo: Color { get }
    static var purple: Color { get }
    static var pink: Color { get }
    static var brown: Color { get }
    static var white: Color { get }
    static var gray: Color { get }
    static var black: Color { get }
    static var clear: Color { get }
    static var primary: Color { get }
    static var secondary: Color { get }
    static var tint: TintShapeStyle { get }
}

/** A classe de tamanho: \`.compact\` no iPhone em pé, \`.regular\` no iPad. É por ela que a tela muda de arranjo. */
enum UserInterfaceSizeClass {
    case compact
    case regular
}

struct HorizontalAlignment {
    static var leading: HorizontalAlignment { get }
    static var center: HorizontalAlignment { get }
    static var trailing: HorizontalAlignment { get }
}

struct VerticalAlignment {
    static var top: VerticalAlignment { get }
    static var center: VerticalAlignment { get }
    static var bottom: VerticalAlignment { get }
}

struct Alignment {
    static var leading: Alignment { get }
    static var center: Alignment { get }
    static var trailing: Alignment { get }
    static var top: Alignment { get }
    static var bottom: Alignment { get }
}

struct TextAlignment {
    static var leading: TextAlignment { get }
    static var center: TextAlignment { get }
    static var trailing: TextAlignment { get }
}

struct Edge {
    struct Set {
        static var all: Edge.Set { get }
        static var top: Edge.Set { get }
        static var bottom: Edge.Set { get }
        static var leading: Edge.Set { get }
        static var trailing: Edge.Set { get }
        static var horizontal: Edge.Set { get }
        static var vertical: Edge.Set { get }
    }
}

struct BorderedButtonStyle: PrimitiveButtonStyle {}
struct BorderedProminentButtonStyle: PrimitiveButtonStyle {}
struct PlainButtonStyle: PrimitiveButtonStyle {}
extension PrimitiveButtonStyle {
    static var bordered: BorderedButtonStyle { get }
    static var borderedProminent: BorderedProminentButtonStyle { get }
    static var plain: PlainButtonStyle { get }
}

struct InsetGroupedListStyle: ListStyle {}
struct PlainListStyle: ListStyle {}
extension ListStyle {
    static var insetGrouped: InsetGroupedListStyle { get }
    static var plain: PlainListStyle { get }
}

struct Text: View {
    init(_ conteudo: String)
    var body: some View { get }
}

struct Image: View {
    init(systemName: String)
    var body: some View { get }
    struct Scale {
        static var small: Image.Scale { get }
        static var medium: Image.Scale { get }
        static var large: Image.Scale { get }
    }
}

struct Label: View {
    init(_ titulo: String, systemImage: String)
    var body: some View { get }
}

struct Spacer: View {
    init()
    var body: some View { get }
}

struct Divider: View {
    init()
    var body: some View { get }
}

struct EmptyView: View {
    init()
    var body: some View { get }
}

struct ProgressView: View {
    init()
    init(_ titulo: String)
    var body: some View { get }
}

struct VStack: View {
    init(alignment: HorizontalAlignment = .center, spacing: Double? = nil, @ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct HStack: View {
    init(alignment: VerticalAlignment = .center, spacing: Double? = nil, @ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct ZStack: View {
    init(alignment: Alignment = .center, @ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct ScrollView: View {
    init(@ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct Group: View {
    init(@ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct Button: View {
    init(_ titulo: String, action: @escaping () -> Void)
    init(action: @escaping () -> Void, @ViewBuilder label: () -> some View)
    var body: some View { get }
}

struct Toggle: View {
    init(_ titulo: String, isOn: Binding<Bool>)
    var body: some View { get }
}

struct TextField: View {
    init(_ placeholder: String, text: Binding<String>)
    var body: some View { get }
}

struct Stepper: View {
    init(_ titulo: String, value: Binding<Int>, in faixa: ClosedRange<Int>)
    var body: some View { get }
}

struct List: View {
    init(@ViewBuilder content: () -> some View)
    init<Data: Identifiable>(_ dados: [Data], @ViewBuilder rowContent: (Data) -> some View)
    init<Data>(_ dados: [Data], id: KeyPath<Data, Data>, @ViewBuilder rowContent: (Data) -> some View)
    var body: some View { get }
}

struct Form: View {
    init(@ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct ForEach: View {
    init<Data: Identifiable>(_ dados: [Data], @ViewBuilder content: (Data) -> some View)
    init<Data>(_ dados: [Data], id: KeyPath<Data, Data>, @ViewBuilder content: (Data) -> some View)
    init(_ faixa: Range<Int>, @ViewBuilder content: (Int) -> some View)
    init(_ faixa: Range<Int>, id: KeyPath<Int, Int>, @ViewBuilder content: (Int) -> some View)
    var body: some View { get }
}

struct Section: View {
    init(_ titulo: String, @ViewBuilder content: () -> some View)
    init(@ViewBuilder content: () -> some View)
    var body: some View { get }
}

struct NavigationStack: View {
    init(@ViewBuilder root: () -> some View)
    var body: some View { get }
}

struct NavigationLink: View {
    init(@ViewBuilder destination: () -> some View, @ViewBuilder label: () -> some View)
    init(_ titulo: String, @ViewBuilder destination: () -> some View)
    init(destination: some View, @ViewBuilder label: () -> some View)
    var body: some View { get }
}

struct WindowGroup: Scene {
    init(@ViewBuilder content: () -> some View)
}

extension View {
    func padding() -> some View
    func padding(_ comprimento: Double) -> some View
    func padding(_ bordas: Edge.Set, _ comprimento: Double? = nil) -> some View
    func font(_ fonte: Font?) -> some View
    func bold() -> some View
    func italic() -> some View
    func foregroundStyle(_ estilo: some ShapeStyle) -> some View
    func foregroundColor(_ cor: Color?) -> some View
    func background(_ estilo: some ShapeStyle) -> some View
    func tint(_ cor: Color?) -> some View
    func frame(width: Double? = nil, height: Double? = nil, alignment: Alignment = .center) -> some View
    func frame(maxWidth: Double? = nil, maxHeight: Double? = nil, alignment: Alignment = .center) -> some View
    func opacity(_ opacidade: Double) -> some View
    func cornerRadius(_ raio: Double) -> some View
    func multilineTextAlignment(_ alinhamento: TextAlignment) -> some View
    func navigationTitle(_ titulo: String) -> some View
    func onAppear(perform acao: (() -> Void)? = nil) -> some View
    func onDisappear(perform acao: (() -> Void)? = nil) -> some View
    func task(_ acao: @escaping () async -> Void) -> some View
    func id<ID: Hashable>(_ id: ID) -> some View
    func onTapGesture(perform acao: @escaping () -> Void) -> some View
    func disabled(_ desligado: Bool) -> some View
    func buttonStyle(_ estilo: some PrimitiveButtonStyle) -> some View
    func listStyle(_ estilo: some ListStyle) -> some View
    func monospacedDigit() -> some View
    func imageScale(_ escala: Image.Scale) -> some View
    func alert(_ titulo: String, isPresented: Binding<Bool>, @ViewBuilder actions: () -> some View) -> some View
}
`;
