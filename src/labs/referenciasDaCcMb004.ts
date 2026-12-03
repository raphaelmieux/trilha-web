import { LICOES_DA_CC_MB004, ATIVIDADES, MAIN, TELA, projetoDoAssistente, assinaturaDoProjeto, type ContextoDoXcode, type LicaoDaCcMb004 } from './metasDaCcMb004';

/**
 * As soluções de referência da CC-MB004: um programa certo para cada
 * laboratório.
 *
 * Moram fora do teste pela razão da CC-MB003: três travas as usam — a do
 * motor, a que clica e a do Swift de verdade —, e escritas três vezes elas
 * divergiriam no primeiro ajuste. E moram fora do currículo, porque gabarito
 * no currículo fica a um import de distância da tela.
 */

const OPCIONAL = `// Crachá do acampamento.

func cracha() -> String {
    guard let nome = readLine(), !nome.isEmpty else {
        return "Ficha sem nome"
    }
    let apelido = readLine() ?? ""
    let parteDoNome = apelido.isEmpty ? nome : "\\(nome) (\\(apelido))"
    if let idade = Int(readLine() ?? "") {
        return "\\(parteDoNome) — \\(idade) anos"
    }
    return "\\(parteDoNome) — idade a conferir"
}

print(cracha())
`;

const ESTRUTURA = `// Fichas e unidades.

struct Ficha {
    var nome: String
    var especialidades: [String]
}

class Unidade {
    var nome: String
    var conselheiro: String

    init(nome: String, conselheiro: String) {
        self.nome = nome
        self.conselheiro = conselheiro
    }
}

struct Membro {
    var ficha: Ficha
    var unidade: Unidade
}

let aguia = Unidade(nome: "Águia", conselheiro: "Tia Rute")
var ana = Membro(ficha: Ficha(nome: "Ana", especialidades: ["Nós e amarras"]), unidade: aguia)
let bia = Membro(ficha: Ficha(nome: "Bia", especialidades: []), unidade: aguia)

let antes = ana.ficha
ana.ficha.especialidades.append("Primeiros socorros")

print("Antes: \\(antes.especialidades.count) especialidade(s)")
print("Agora: \\(ana.ficha.especialidades.count) especialidade(s)")

ana.unidade.conselheiro = "Tio Davi"
print("Conselheiro da Ana: \\(ana.unidade.conselheiro)")
print("Conselheiro da Bia: \\(bia.unidade.conselheiro)")
`;

const ATIVIDADES_PRONTAS = `protocol Atividade {
    var nome: String { get }
    func pontos() -> Int
}

extension Atividade {
    func resumo() -> String {
        "\\(nome): \\(pontos()) pontos"
    }
}

struct Prova: Atividade {
    var nome: String
    var acertos: Int

    func pontos() -> Int {
        acertos * 10
    }
}

struct Corrida: Atividade {
    var nome: String
    var colocacao: Int

    func pontos() -> Int {
        switch colocacao {
        case 1: return 30
        case 2: return 20
        case 3: return 10
        default: return 0
        }
    }
}

struct Desafio: Atividade {
    var nome: String
    var completou: Bool

    func pontos() -> Int {
        completou ? 50 : 0
    }
}
`;

const SAUDACAO = `import SwiftUI

struct ContentView: View {
    var body: some View {
        VStack {
            Image(systemName: "globe")
                .imageScale(.large)
                .foregroundStyle(.tint)
            Text("Bem-vindo ao Clube Pioneiros")
        }
        .padding()
        .onAppear { print("O app abriu") }
    }
}

#Preview {
    ContentView()
}
`;

const INTERFACE = `import SwiftUI

struct Detalhe: View {
    let unidade: Unidade

    var body: some View {
        List(unidade.membros, id: \\.self) { membro in
            Text(membro)
        }
        .navigationTitle(unidade.nome)
    }
}

struct ContentView: View {
    var body: some View {
        NavigationStack {
            List {
                ForEach(unidades) { unidade in
                    NavigationLink {
                        Detalhe(unidade: unidade)
                    } label: {
                        HStack {
                            Label(unidade.nome, systemImage: unidade.simbolo)
                            Spacer()
                            Text("\\(unidade.membros.count) membros")
                                .foregroundStyle(.secondary)
                        }
                    }
                }
            }
            .navigationTitle("Unidades")
        }
    }
}

#Preview {
    ContentView()
}
`;

const ESTADO = `import SwiftUI

struct LinhaDaChamada: View {
    let nome: String
    @Binding var presente: Bool

    var body: some View {
        Toggle(nome, isOn: $presente)
    }
}

struct Resumo: View {
    let presentes: Int

    var body: some View {
        Text("\\(presentes) presentes")
            .font(.largeTitle)
            .navigationTitle("Resumo")
            .onAppear { print("Resumo apareceu") }
            .onDisappear { print("Resumo sumiu") }
    }
}

struct ContentView: View {
    @State private var presentes: [Bool] = Array(repeating: false, count: membros.count)

    var body: some View {
        NavigationStack {
            List {
                Section("Membros") {
                    ForEach(membros.indices, id: \\.self) { i in
                        LinhaDaChamada(nome: membros[i], presente: $presentes[i])
                    }
                }
                Section {
                    Text("Presentes: \\(presentes.filter { $0 }.count)")
                    Button("Limpar chamada") {
                        presentes = Array(repeating: false, count: membros.count)
                    }
                    NavigationLink("Ver resumo") {
                        Resumo(presentes: presentes.filter { $0 }.count)
                    }
                }
            }
            .navigationTitle("Chamada")
        }
    }
}
`;

const FINAL = `import SwiftUI

struct ContentView: View {
    @State private var pontos = Array(repeating: 0, count: unidadesDaGincana.count)
    @State private var confirmando = false

    var lider: String {
        if let i = pontos.indices.max(by: { pontos[$0] < pontos[$1] }), pontos[i] > 0 {
            return "Líder: \\(unidadesDaGincana[i])"
        }
        return "Líder: ninguém ainda"
    }

    var body: some View {
        NavigationStack {
            List {
                Text(lider)
                    .font(.headline)
                ForEach(unidadesDaGincana.indices, id: \\.self) { i in
                    HStack {
                        Text("\\(unidadesDaGincana[i]) — \\(pontos[i]) pontos")
                        Spacer()
                        Button("+10") {
                            pontos[i] += 10
                        }
                        .buttonStyle(.bordered)
                    }
                }
                Button("Zerar placar") {
                    confirmando = true
                }
            }
            .navigationTitle("Gincana")
            .alert("Zerar o placar?", isPresented: $confirmando) {
                Button("Zerar") {
                    pontos = Array(repeating: 0, count: unidadesDaGincana.count)
                }
                Button("Cancelar") { }
            }
        }
    }
}
`;

/** O contexto de quem fez a lição inteira: os arquivos de referência, e o que a lição pede de fora dos arquivos. */
export function contextoDaReferencia(licao: LicaoDaCcMb004): ContextoDoXcode {
  const def = LICOES_DA_CC_MB004[licao];
  switch (licao) {
    case 'opcional': return { arquivos: { [MAIN]: OPCIONAL }, rodadoNoSimulador: null, assistente: null };
    case 'estrutura': return { arquivos: { [MAIN]: ESTRUTURA }, rodadoNoSimulador: null, assistente: null };
    case 'protocolo': return { arquivos: { ...def.arquivos, [ATIVIDADES]: ATIVIDADES_PRONTAS }, rodadoNoSimulador: null, assistente: null };
    case 'projeto': {
      const assistente = { modelo: 'app', nome: 'Clube', organizacao: 'br.clube', interface: 'SwiftUI' };
      const arquivos = { ...projetoDoAssistente(assistente), 'Clube/ContentView.swift': SAUDACAO };
      return { arquivos, rodadoNoSimulador: assinaturaDoProjeto(arquivos), assistente };
    }
    case 'interface': return { arquivos: { ...def.arquivos, [TELA]: INTERFACE }, rodadoNoSimulador: null, assistente: null };
    case 'estado': return { arquivos: { ...def.arquivos, [TELA]: ESTADO }, rodadoNoSimulador: null, assistente: null };
    case 'final': return { arquivos: { ...def.arquivos, [TELA]: FINAL }, rodadoNoSimulador: null, assistente: null };
  }
}
