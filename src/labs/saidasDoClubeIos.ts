/**
 * O aplicativo do projeto da CC-MB005, em Swift com SwiftUI: as Saídas do
 * clube, nas mesmas etapas do de Flutter (`saidasDoClubeFlutter.ts`).
 *
 * ── O que muda, e por quê ────────────────────────────────────────────────
 * A pilha de telas é a `NavigationStack`, e as telas se ligam por
 * `NavigationLink`. As anotações ficam no `UserDefaults`, uma chave por
 * feriado, pela data. A lista vem pelo `URLSession` e se lê com o
 * `JSONDecoder`, por um tipo com os nomes da API — `date`, `name`,
 * `weekday` — que vira o `Feriado` do app.
 *
 * ── As armadilhas são as do iPhone ───────────────────────────────────────
 * A busca sem `do`/`catch`, chamada com `try?`, engole o erro: sem internet
 * o indicador gira para sempre. A notificação não aparece com o app na
 * frente — chega quando ele vai para o fundo. E o painel do iPad, sem
 * `.id`, é a mesma tela com outro feriado: o `@State` de antes continua.
 */

import { feriadosDoAno } from './brasilApiGuardada';
import { ETAPAS_DO_APP, type EtapaDoApp } from './saidasDoClubeFlutter';
import { APP, TELA, DADOS, appDoProjeto } from './metasDaCcMb004';

const ate = (e: EtapaDoApp, x: EtapaDoApp) => ETAPAS_DO_APP.indexOf(e) >= ETAPAS_DO_APP.indexOf(x);
const se = (cond: boolean, texto: string) => (cond ? texto : '');

export const APP_IOS = APP;
export const TELA_IOS = TELA;
export const DADOS_IOS = DADOS;

const FERIADO = `struct Feriado: Identifiable {
    let data: String
    let nome: String
    let dia: String
    var id: String { data }
}
`;

/** Os feriados como o `Dados.swift` os traz enquanto o app não busca na rede. */
export const dadosEmSwift = (ano: number) => `${FERIADO}
let feriados = [
${feriadosDoAno(ano).map(f => `    Feriado(data: "${f.date}", nome: "${f.name}", dia: "${f.weekday}"),`).join('\n')}
]
`;

/** Do `api` em diante, o `Dados.swift` perde a lista escrita à mão e ganha a leitura do JSON. */
export const DADOS_DA_REDE_IOS = `import Foundation

${FERIADO}
/// O feriado com os nomes que a BrasilAPI usa.
struct FeriadoDaApi: Decodable {
    let date: String
    let name: String
    let weekday: String
}

func lerFeriados(_ dados: Data) throws -> [Feriado] {
    try JSONDecoder().decode([FeriadoDaApi].self, from: dados).map { Feriado(data: $0.date, nome: $0.name, dia: $0.weekday) }
}
`;

const ENDERECO = 'https://brasilapi.com.br/api/feriados/v1/2026';

function carregar(e: EtapaDoApp): string {
  if (!ate(e, 'offline')) {
    return `    func carregar() async throws {
        let url = URL(string: "${ENDERECO}")!
        let (dados, _) = try await URLSession.shared.data(from: url)
        feriados = try lerFeriados(dados)
        carregando = false
    }`;
  }
  return `    func carregar() async {
        carregando = true
        aviso = nil
        do {
            let url = URL(string: "${ENDERECO}")!
            let (dados, _) = try await URLSession.shared.data(from: url)
            UserDefaults.standard.set(dados, forKey: "feriados")
            feriados = try lerFeriados(dados)
        } catch {
            if let salvos = UserDefaults.standard.data(forKey: "feriados") {
                feriados = (try? lerFeriados(salvos)) ?? []
                aviso = "Sem conexão: mostrando a lista salva."
            } else {
                aviso = "Sem conexão. Ligue a internet e tente de novo."
            }
        }
        carregando = false
    }`;
}

const LINHA = `struct Linha: View {
    let feriado: Feriado

    var body: some View {
        VStack(alignment: .leading) {
            Text(feriado.nome)
            Text("\\(feriado.dia), \\(feriado.data)")
        }
    }
}
`;

function destino(e: EtapaDoApp) {
  return e === 'comeco' ? 'Detalhe()' : 'Detalhe(feriado: f)';
}

/** A lista, com as duas entradas do alto e o aviso de conexão. */
function lista(e: EtapaDoApp, recuo: string): string {
  const linhas = [
    'List {',
    ...(e === 'comeco' ? [] : [
      '    Section {',
      `        NavigationLink("Anotações") { Anotacoes(${ate(e, 'disco') ? 'feriados: feriados' : ''}) }`,
      '        NavigationLink("Sobre") { Sobre() }',
      '    }',
    ]),
    ...(ate(e, 'offline') ? [
      '    if let aviso = aviso {',
      '        Section {',
      '            Text(aviso)',
      `            Button("Tentar de novo") { Task { await carregar() } }`,
      '        }',
      '    }',
    ] : []),
    '    Section("Feriados") {',
    '        ForEach(feriados) { f in',
    ...(ate(e, 'adaptar') ? [
      '            if largo {',
      '                Button(action: { escolhido = f }) { Linha(feriado: f) }',
      '            } else {',
      `                NavigationLink(destination: ${destino(e)}) { Linha(feriado: f) }`,
      '            }',
    ] : [
      `            NavigationLink(destination: ${destino(e)}) { Linha(feriado: f) }`,
    ]),
    '        }',
    '    }',
    '}',
  ];
  return linhas.map(l => `${recuo}${l}`).join('\n');
}

function tela(e: EtapaDoApp): string {
  const estado = ate(e, 'api') ? `    @State private var feriados: [Feriado] = []
    @State private var carregando = true
${se(ate(e, 'offline'), '    @State private var aviso: String? = nil\n')}${se(ate(e, 'adaptar'), `    @State private var escolhido: Feriado? = nil
    @Environment(\\.horizontalSizeClass) private var largura
    @Environment(\\.verticalSizeClass) private var altura

    /// O iPad, e o iPhone deitado: largura regular, ou altura compacta.
    var largo: Bool { largura == .regular || altura == .compact }
`)}
` : '';
  let conteudo: string;
  if (ate(e, 'adaptar')) {
    conteudo = `            Group {
                if carregando {
                    ProgressView("Carregando…")
                } else if largo {
                    HStack {
${lista(e, '                        ')}
                        if let f = escolhido {
                            Painel(feriado: f).id(f.data)
                        } else {
                            Text("Escolha um feriado na lista.")
                        }
                    }
                } else {
${lista(e, '                    ')}
                }
            }`;
  } else if (ate(e, 'api')) {
    conteudo = `            Group {
                if carregando {
                    ProgressView("Carregando…")
                } else {
${lista(e, '                    ')}
                }
            }`;
  } else {
    conteudo = lista(e, '            ');
  }
  const tarefa = !ate(e, 'api') ? '' : ate(e, 'offline') ? '\n            .task { await carregar() }' : '\n            .task { try? await carregar() }';
  /* O `.task` vai na pilha, e não na lista: a lista some quando outra tela entra por cima e volta quando ela sai, e o `.task` dela buscaria tudo de novo a cada volta. */
  return `struct ContentView: View {
${estado}    var body: some View {
        NavigationStack {
${conteudo}
            .navigationTitle("Feriados de 2026")
        }${tarefa.replace('\n            ', '\n        ')}
    }
${ate(e, 'api') ? `\n${carregar(e)}\n` : ''}}
`;
}

function detalhe(e: EtapaDoApp): string {
  if (e === 'comeco') {
    return `struct Detalhe: View {
    var body: some View {
        Text("Aqui vai o feriado tocado.")
            .navigationTitle("Feriado")
    }
}
`;
  }
  if (e === 'telas') {
    return `struct Detalhe: View {
    let feriado: Feriado

    var body: some View {
        VStack(alignment: .leading) {
            Text(feriado.nome)
            Text("\\(feriado.dia), \\(feriado.data)")
        }
        .padding()
        .navigationTitle(feriado.nome)
    }
}
`;
  }
  return `struct Detalhe: View {
    let feriado: Feriado

    var body: some View {
        Painel(feriado: feriado)
            .navigationTitle(feriado.nome)
    }
}

${painel(e)}`;
}

function painel(e: EtapaDoApp): string {
  const memoria = e === 'memoria';
  const ler = memoria ? 'Memoria.anotacoes[feriado.nome] ?? ""' : 'UserDefaults.standard.string(forKey: feriado.data) ?? ""';
  const salvar = memoria
    ? `    func salvar() {
        Memoria.anotacoes[feriado.nome] = texto
        aviso = "Anotação salva."
    }`
    : `    func salvar() {
        if texto.isEmpty {
            UserDefaults.standard.removeObject(forKey: feriado.data)
        } else {
            UserDefaults.standard.set(texto, forKey: feriado.data)
        }
        aviso = "Anotação salva."
    }`;
  const avisar = !ate(e, 'aviso') ? '' : `

    func avisar() async {
        let centro = UNUserNotificationCenter.current()
        let pode = (try? await centro.requestAuthorization(options: [.alert, .sound])) ?? false
        guard pode else {
            aviso = "Sem permissão para avisar. Dá para ligar nos Ajustes do iPhone."
            return
        }
        let conteudo = UNMutableNotificationContent()
        conteudo.title = "Saída no feriado"
        conteudo.body = "\\(feriado.nome): \\(texto)"
        let gatilho = UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)
        try? await centro.add(UNNotificationRequest(identifier: feriado.data, content: conteudo, trigger: gatilho))
        aviso = "Aviso marcado para daqui a um minuto."
    }`;
  const botoes = ate(e, 'aviso')
    ? `            HStack {
                Button("Salvar") { salvar() }
                Button("Avisar") { Task { await avisar() } }
            }`
    : '            Button("Salvar") { salvar() }';
  return `struct Painel: View {
    let feriado: Feriado
    @State private var texto = ""
    @State private var aviso = ""

    var body: some View {
        VStack(alignment: .leading) {
            Text(feriado.nome)
            Text("\\(feriado.dia), \\(feriado.data)")
            TextField("Anotação", text: $texto)
${botoes}
            Text(aviso)
        }
        .padding()
        .onAppear { texto = ${ler} }
    }

${salvar}${avisar}
}
`;
}

function anotacoes(e: EtapaDoApp): string {
  if (e === 'telas') {
    return `struct Anotacoes: View {
    var body: some View {
        Text("Nenhuma anotação ainda.")
            .navigationTitle("Anotações")
    }
}
`;
  }
  if (e === 'memoria') {
    return `struct Anotacoes: View {
    var body: some View {
        List {
            if Memoria.anotacoes.isEmpty {
                Text("Nenhuma anotação ainda.")
            }
            ForEach(Memoria.anotacoes.keys.sorted(), id: \\.self) { nome in
                VStack(alignment: .leading) {
                    Text(nome)
                    Text(Memoria.anotacoes[nome] ?? "")
                }
            }
        }
        .navigationTitle("Anotações")
    }
}
`;
  }
  return `struct Anotacoes: View {
    let feriados: [Feriado]

    var body: some View {
        let anotados = feriados.filter { UserDefaults.standard.string(forKey: $0.data) != nil }
        List {
            if anotados.isEmpty {
                Text("Nenhuma anotação ainda.")
            }
            ForEach(anotados) { f in
                VStack(alignment: .leading) {
                    Text(f.nome)
                    Text(UserDefaults.standard.string(forKey: f.data) ?? "")
                }
            }
        }
        .navigationTitle("Anotações")
    }
}
`;
}

const SOBRE = `struct Sobre: View {
    var body: some View {
        Text("Saídas do clube 1.0. Os feriados vêm da BrasilAPI; as anotações ficam só neste iPhone.")
            .padding()
            .navigationTitle("Sobre")
    }
}
`;

const MEMORIA = `/// As anotações, guardadas pelo nome do feriado.
enum Memoria {
    static var anotacoes: [String: String] = [:]
}
`;

/** A `ContentView.swift` de uma etapa. */
export function telaDaEtapa(e: EtapaDoApp): string {
  return [
    ['import SwiftUI', ...(ate(e, 'aviso') ? ['import UserNotifications'] : [])].join('\n') + '\n',
    e === 'memoria' ? MEMORIA : '',
    tela(e),
    LINHA,
    detalhe(e),
    e === 'comeco' ? '' : anotacoes(e),
    e === 'comeco' ? '' : SOBRE,
  ].filter(Boolean).join('\n');
}

/** O projeto do Xcode de uma etapa. */
export function projetoIosDaEtapa(e: EtapaDoApp): Record<string, string> {
  return {
    [APP]: appDoProjeto('Clube'),
    [TELA]: telaDaEtapa(e),
    [DADOS]: ate(e, 'api') ? DADOS_DA_REDE_IOS : dadosEmSwift(2026),
  };
}
