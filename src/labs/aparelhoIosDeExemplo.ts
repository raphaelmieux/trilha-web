/*
  Os programas que conferem o aparelho do iPhone — o disco, a rede, a
  notificação e a classe de tamanho. Moram fora do teste porque duas travas os
  leem: a do simulador (`appIos.test.ts`) e a do Xcode de verdade
  (`swiftuiDeVerdade.test.ts`), e duas cópias divergiriam no primeiro ajuste.
*/

/** O `@AppStorage`: sobrevive a fechar o app. */
export const ANOTACAO = `import SwiftUI

struct ContentView: View {
    @AppStorage("anotacao") private var anotacao = ""

    var body: some View {
        VStack {
            Text("Anotado: \\(anotacao)")
            Button("Guardar") {
                anotacao = "levar lanterna"
            }
        }
    }
}
`;

/** O `.task` que busca na rede, e o `catch` de quando ela falta. */
export const ESTADOS = `import SwiftUI

struct Estado: Decodable {
    let sigla: String
    let nome: String
}

struct ContentView: View {
    @State private var texto = "Carregando…"

    var body: some View {
        Text(texto)
            .task {
                do {
                    let url = URL(string: "https://brasilapi.com.br/api/ibge/uf/v1")!
                    let (dados, _) = try await URLSession.shared.data(from: url)
                    let estados = try JSONDecoder().decode([Estado].self, from: dados)
                    texto = "\\(estados.count) estados"
                } catch {
                    texto = "Sem conexão"
                }
            }
    }
}
`;

/** A notificação local: pedir licença, agendar, e ela chega com o app fechado. */
export const LEMBRETE = `import SwiftUI
import UserNotifications

struct ContentView: View {
    @State private var aviso = ""

    var body: some View {
        VStack {
            Text(aviso)
            Button("Lembrar") {
                Task {
                    let centro = UNUserNotificationCenter.current()
                    let pode = (try? await centro.requestAuthorization(options: [.alert, .sound])) ?? false
                    guard pode else {
                        aviso = "Sem licença"
                        return
                    }
                    let conteudo = UNMutableNotificationContent()
                    conteudo.title = "Reunião"
                    conteudo.body = "Sábado, 9h"
                    let gatilho = UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)
                    let pedido = UNNotificationRequest(identifier: "reuniao", content: conteudo, trigger: gatilho)
                    try? await centro.add(pedido)
                    aviso = "Agendado"
                }
            }
        }
    }
}
`;

/** A classe de tamanho: o iPad é regular na largura. */
export const ARRANJO = `import SwiftUI

struct ContentView: View {
    @Environment(\\.horizontalSizeClass) private var largura

    var body: some View {
        if largura == .regular {
            Text("Duas colunas")
        } else {
            Text("Uma coluna")
        }
    }
}
`;
