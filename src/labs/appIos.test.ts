import { describe, it, expect } from 'vitest';
import { AppIos, errosDeCompilacao } from './appIos';
import { ANOTACAO, ESTADOS, LEMBRETE, ARRANJO } from './aparelhoIosDeExemplo';

/*
  O iPhone da CC-MB004, conferido pelo que o SwiftUI faz: o estado mora fora
  da estrutura, só roda o corpo de quem mudou, e o ciclo de vida é da tela na
  árvore, e não do aplicativo.
*/

const APP = `import SwiftUI

@main
struct ClubeApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}
`;

const projeto = (contentView: string, extras: Record<string, string> = {}) => ({
  'Clube/ClubeApp.swift': APP, 'Clube/ContentView.swift': contentView, ...extras,
});

const CONTADOR = `import SwiftUI

struct ContentView: View {
    @State private var contador = 0

    var body: some View {
        VStack(spacing: 12) {
            Text("Pontos: \\(contador)")
                .font(.largeTitle)
            Button("Somar") {
                contador += 1
            }
            Button("Zerar") {
                contador = 0
            }
        }
        .padding()
    }
}
`;

function aberto(arquivos: Record<string, string>): AppIos {
  const app = new AppIos(arquivos);
  expect(app.erroDeCompilacao).toBeNull();
  app.abrir();
  expect(app.queda).toBeNull();
  return app;
}

describe('o aplicativo de SwiftUI', () => {
  it('o @State muda a tela, e o botão que zera zera', () => {
    const app = aberto(projeto(CONTADOR));
    expect(app.textos()).toContain('Pontos: 0');
    app.tocar(app.acharTocavel('Somar')!);
    app.tocar(app.acharTocavel('Somar')!);
    expect(app.textos()).toContain('Pontos: 2');
    app.tocar(app.acharTocavel('Zerar')!);
    expect(app.textos()).toContain('Pontos: 0');
  });

  it('sem @State o Swift nem deixa mudar', () => {
    const erros = errosDeCompilacao(projeto(CONTADOR.replace('@State private var contador = 0', 'var contador = 0')));
    expect(erros[0]).toBe("ContentView.swift:11:26: error: left side of mutating operator isn't mutable: 'self' is immutable");
  });

  it('girar e ir para o início não apagam o @State; encerrar apaga', () => {
    const app = aberto(projeto(CONTADOR));
    app.tocar(app.acharTocavel('Somar')!);
    app.girar();
    expect(app.textos()).toContain('Pontos: 1');
    app.inicio();
    expect(app.arvore()).toBeNull();
    app.abrir();
    expect(app.textos()).toContain('Pontos: 1');
    app.encerrar();
    app.abrir();
    expect(app.textos()).toContain('Pontos: 0');
  });

  it('o filho muda o pai pela ligação, e não por uma cópia', () => {
    const fonte = `import SwiftUI

struct Linha: View {
    let nome: String
    @Binding var presente: Bool

    var body: some View {
        Toggle(nome, isOn: $presente)
    }
}

struct ContentView: View {
    @State private var ana = false
    @State private var bia = true

    var body: some View {
        List {
            Linha(nome: "Ana", presente: $ana)
            Linha(nome: "Bia", presente: $bia)
            Text("Presentes: \\([ana, bia].filter { $0 }.count)")
        }
    }
}
`;
    const app = aberto(projeto(fonte));
    expect(app.textos()).toContain('Presentes: 1');
    app.alternar(app.acharTocavel('Ana', 'Toggle')!);
    expect(app.textos()).toContain('Presentes: 2');
  });

  it('a ligação esquecida é erro de tipo', () => {
    const fonte = `import SwiftUI

struct ContentView: View {
    @State private var presente = false

    var body: some View {
        Toggle("Presente", isOn: presente)
    }
}
`;
    expect(errosDeCompilacao(projeto(fonte))[0]).toBe("ContentView.swift:7:34: error: cannot convert value 'presente' of type 'Bool' to expected type 'Binding<Bool>', use wrapper instead");
  });

  it('navegar some com a lista e voltar a traz de novo', () => {
    const fonte = `import SwiftUI

struct Detalhe: View {
    let unidade: String

    var body: some View {
        Text("Unidade \\(unidade)")
            .navigationTitle(unidade)
            .onAppear { print("detalhe apareceu") }
            .onDisappear { print("detalhe sumiu") }
    }
}

struct ContentView: View {
    let unidades = ["Águia", "Falcão"]

    var body: some View {
        NavigationStack {
            List(unidades, id: \\.self) { u in
                NavigationLink(u) {
                    Detalhe(unidade: u)
                }
            }
            .navigationTitle("Unidades")
            .onAppear { print("lista apareceu") }
            .onDisappear { print("lista sumiu") }
        }
    }
}
`;
    const app = aberto(projeto(fonte));
    expect((app.arvore()!.filhos.tela as unknown as { props: { titulo: string } }).props.titulo).toBe('Unidades');
    app.tocar(app.acharTocavel('Falcão', 'NavigationLink')!);
    expect(app.textos()).toContain('Unidade Falcão');
    app.voltar();
    expect(app.textos()).toContain('Águia');
    expect(app.console.map(l => l.texto)).toEqual(['lista apareceu', 'lista sumiu', 'detalhe apareceu', 'detalhe sumiu', 'lista apareceu']);
    app.inicio();
    app.abrir();
    expect(app.console.length).toBe(5);
  });

  it('só roda de novo o corpo de quem mudou', () => {
    const fonte = `import SwiftUI

struct Titulo: View {
    var body: some View {
        let _ = print("corpo do título")
        Text("Placar")
    }
}

struct ContentView: View {
    @State private var pontos = 0

    var body: some View {
        VStack {
            Titulo()
            Text("\\(pontos)")
            Button("Somar") { pontos += 1 }
        }
    }
}
`;
    const app = aberto(projeto(fonte));
    app.tocar(app.acharTocavel('Somar')!);
    app.tocar(app.acharTocavel('Somar')!);
    expect(app.textos()).toContain('2');
    expect(app.corpos.get('ContentView')).toBe(3);
    expect(app.corpos.get('Titulo')).toBe(1);
    expect(app.console.filter(l => l.texto === 'corpo do título').length).toBe(1);
  });

  it('print solto no corpo não é tela', () => {
    const fonte = `import SwiftUI

struct ContentView: View {
    var body: some View {
        print("oi")
        Text("Clube")
    }
}
`;
    expect(errosDeCompilacao(projeto(fonte))[0]).toBe("ContentView.swift:5:9: error: 'buildExpression' is unavailable: this expression does not conform to 'View'");
  });

  it('ForEach de texto sem id é erro', () => {
    const fonte = `import SwiftUI

struct ContentView: View {
    let nomes = ["Ana", "Bia"]

    var body: some View {
        List {
            ForEach(nomes) { n in
                Text(n)
            }
        }
    }
}
`;
    expect(errosDeCompilacao(projeto(fonte))[0]).toBe("ContentView.swift:8:13: error: referencing initializer 'init(_:content:)' on 'ForEach' requires that 'String' conform to 'Identifiable'");
  });

  it('o ! no nil derruba o aplicativo com a linha do arquivo', () => {
    const fonte = `import SwiftUI

struct ContentView: View {
    @State private var apelido: String? = nil

    var body: some View {
        Button("Mostrar") {
            print(apelido!)
        }
    }
}
`;
    const app = aberto(projeto(fonte));
    app.tocar(app.acharTocavel('Mostrar')!);
    expect(app.estado).toBe('fechado');
    expect(app.console[app.console.length - 1]?.texto).toBe('Clube/ContentView.swift:8: Fatal error: Unexpectedly found nil while unwrapping an Optional value');
  });

  it('@Observable: a classe muda e a tela acompanha', () => {
    const fonte = `import SwiftUI

@Observable
class Placar {
    var pontos = 0
}

struct Botao: View {
    let placar: Placar

    var body: some View {
        Button("Somar") { placar.pontos += 1 }
    }
}

struct ContentView: View {
    @State private var placar = Placar()

    var body: some View {
        VStack {
            Text("\\(placar.pontos) pontos")
            Botao(placar: placar)
        }
    }
}
`;
    const app = aberto(projeto(fonte));
    app.tocar(app.acharTocavel('Somar')!);
    expect(app.textos()).toContain('1 pontos');
  });

  it('sem import SwiftUI as telas não existem', () => {
    const fonte = 'struct ContentView: View {\n    var body: some View {\n        Text("x")\n    }\n}\n';
    expect(errosDeCompilacao(projeto(fonte))).toContain("ContentView.swift:1:21: error: cannot find type 'View' in scope");
  });
});

/*
  O que a CC-MB005 pede do aparelho: o disco que sobrevive a fechar, a rede
  que pode faltar, a notificação que chega com o app fechado, e o iPad que
  responde outra classe de tamanho.
*/
describe('o aparelho do iPhone', () => {

  it('o @AppStorage sobrevive a fechar o app, e some ao desinstalar', () => {
    const app = aberto(projeto(ANOTACAO));
    expect(app.textos()).toContain('Anotado: ');
    app.tocar(app.acharTocavel('Guardar')!);
    expect(app.textos()).toContain('Anotado: levar lanterna');
    app.encerrar();
    app.abrir();
    expect(app.textos()).toContain('Anotado: levar lanterna');
    app.desinstalar();
    app.abrir();
    expect(app.textos()).toContain('Anotado: ');
  });


  it('o .task busca na rede, e sem rede cai no catch', () => {
    const app = aberto(projeto(ESTADOS));
    expect(app.textos()).toContain('Carregando…');
    app.passarTempo(2000);
    expect(app.textos()).toContain('27 estados');

    const semRede = new AppIos(projeto(ESTADOS), { rede: false });
    semRede.abrir();
    semRede.passarTempo(2000);
    expect(semRede.textos()).toContain('Sem conexão');
  });


  it('a notificação pede licença uma vez, e chega com o app fechado', () => {
    const app = aberto(projeto(LEMBRETE));
    app.tocar(app.acharTocavel('Lembrar')!);
    app.responderLicenca(true);
    expect(app.textos()).toContain('Agendado');
    expect(app.agendadas).toHaveLength(1);
    app.encerrar();
    app.passarTempo(61_000);
    expect(app.faixas.map(n => n.titulo)).toEqual(['Reunião']);
    app.tocarFaixa();
    expect(app.estado).toBe('aberto');
    expect(app.faixas).toEqual([]);
  });

  it('com o app na frente, a notificação chega sem faixa', () => {
    const app = aberto(projeto(LEMBRETE));
    app.tocar(app.acharTocavel('Lembrar')!);
    app.responderLicenca(true);
    app.passarTempo(61_000);
    expect(app.entregues).toHaveLength(1);
    expect(app.faixas).toEqual([]);
  });

  it('negada, a licença não volta a ser pedida, e nada chega', () => {
    const app = aberto(projeto(LEMBRETE));
    app.tocar(app.acharTocavel('Lembrar')!);
    app.responderLicenca(false);
    expect(app.textos()).toContain('Sem licença');
    app.encerrar();
    app.abrir();
    app.tocar(app.acharTocavel('Lembrar')!);
    expect(app.textos()).toContain('Sem licença');
    expect(app.agendadas).toEqual([]);
  });


  it('o iPad é regular na largura, e o iPhone é compacto', () => {
    expect(aberto(projeto(ARRANJO)).textos()).toContain('Uma coluna');
    const ipad = new AppIos(projeto(ARRANJO), { simulador: 'iPad (10th generation)' });
    ipad.abrir();
    expect(ipad.textos()).toContain('Duas colunas');
  });

  it('o .id dá outra identidade: com outro valor, o @State começa de novo e o onAppear roda', () => {
    const tela = `import SwiftUI

struct Painel: View {
    let nome: String
    @State private var texto = ""

    var body: some View {
        VStack {
            Text(nome)
            TextField("Anotação", text: $texto)
        }
        .onAppear { print("apareceu \\(nome)") }
    }
}

struct ContentView: View {
    @State private var escolhido = "Tiradentes"
    let comId: Bool

    var body: some View {
        VStack {
            Button("Natal") { escolhido = "Natal" }
            if comId {
                Painel(nome: escolhido).id(escolhido)
            } else {
                Painel(nome: escolhido)
            }
        }
    }
}
`;
    const abrir = (comId: boolean) => {
      const a = new AppIos(projeto(tela.replace('    let comId: Bool\n', `    let comId = ${comId}\n`)));
      a.abrir();
      const campo = () => JSON.stringify(a.arvore()).match(/"placeholder":"Anotação","valor":"([^"]*)"/)?.[1];
      const idDoCampo = () => JSON.stringify(a.arvore()).match(/"id":"([^"]+)","tipo":"TextField"/)![1];
      a.digitar(idDoCampo(), 'barraca');
      a.tocar(a.acharTocavel('Natal')!);
      return { campo: campo(), console: a.console.map(l => l.texto) };
    };
    const semId = abrir(false);
    expect(semId.campo).toBe('barraca');
    expect(semId.console).toEqual(['apareceu Tiradentes']);
    const comId = abrir(true);
    expect(comId.campo).toBe('');
    expect(comId.console).toEqual(['apareceu Tiradentes', 'apareceu Natal']);
  });
});
