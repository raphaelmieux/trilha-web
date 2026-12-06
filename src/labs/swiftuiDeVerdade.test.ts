import { describe, it, expect } from 'vitest';
import { ANOTACAO, ESTADOS, LEMBRETE, ARRANJO } from './aparelhoIosDeExemplo';
import { ETAPAS_DO_APP } from './saidasDoClubeFlutter';
import { projetoIosDaEtapa, dadosEmSwift, DADOS_IOS } from './saidasDoClubeIos';
import { swiftuiDisponivel, conferirNoXcode } from './swiftuiDeVerdade';
import { errosDeCompilacao } from './appIos';
import { LICOES_DA_CC_MB004, projetoDoAssistente, projetoDoExemplo, APP, TELA, appDoProjeto, PRODUTO, type LicaoDaCcMb004 } from './metasDaCcMb004';
import { contextoDaReferencia } from './referenciasDaCcMb004';
import { VEREDAS, licoesDaVereda } from '../curriculum/veredas';

/*
  O SwiftUI da plataforma contra o do Xcode, no job de macOS do CI.

  Cada projeto tem de ter o mesmo destino nos dois: compilar nos dois, ou ser
  recusado nos dois com o mesmo primeiro erro. Recusar o que o Xcode aceita
  deixaria quem fez certo olhando um erro sem conserto; aceitar o que ele
  recusa ensinaria um SwiftUI que não existe. As mensagens contam, porque o
  modelo da chamada abre com uma delas, e a lição diz qual.
*/

const LICOES_DO_APP: LicaoDaCcMb004[] = ['projeto', 'interface', 'estado', 'final'];
const assistente = { modelo: 'app', nome: 'Clube', organizacao: 'br.clube', interface: 'SwiftUI' };
const comApp = (tela: string) => ({ [APP]: appDoProjeto(PRODUTO), [TELA]: tela });

/* Os enganos que as lições mostram, e que o simulador recusa. */
const RECUSADOS: Record<string, string> = {
  'ligação esquecida': `import SwiftUI

struct ContentView: View {
    @State private var presente = false

    var body: some View {
        Toggle("Presente", isOn: presente)
    }
}
`,
  'print solto no corpo': `import SwiftUI

struct ContentView: View {
    var body: some View {
        print("oi")
        Text("Clube")
    }
}
`,
  'ForEach de texto sem id': `import SwiftUI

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
`,
};

const vereda = VEREDAS.find(v => v.id === 'cc-mb004')!;
const exemplos = licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.topicos : [])).filter(t => t.exemploComo === 'swiftui');

const PROJETOS: [string, Record<string, string>][] = [
  ['o projeto que o assistente cria', projetoDoAssistente(assistente)],
  ...LICOES_DO_APP.filter(l => l !== 'projeto').map(l => [`o modelo de ${l}`, LICOES_DA_CC_MB004[l].arquivos] as [string, Record<string, string>]),
  ...LICOES_DO_APP.map(l => [`a referência de ${l}`, contextoDaReferencia(l).arquivos] as [string, Record<string, string>]),
  ...exemplos.map(t => [`o exemplo ${t.id}`, projetoDoExemplo(t.exemplo!)] as [string, Record<string, string>]),
  ...Object.entries(RECUSADOS).map(([n, tela]) => [n, comApp(tela)] as [string, Record<string, string>]),
  /* O aparelho: o disco, a rede, a notificação e a classe de tamanho, escritos à mão nas bibliotecas do simulador. */
  ...Object.entries({ ANOTACAO, ESTADOS, LEMBRETE, ARRANJO }).map(([n, tela]) => [`o aparelho: ${n}`, comApp(tela)] as [string, Record<string, string>]),
  /* As Saídas do clube, da CC-MB005: cada etapa, com o .id do painel do iPad. */
  ...ETAPAS_DO_APP.map(e => [`as saídas, etapa ${e}`, projetoIosDaEtapa(e)] as [string, Record<string, string>]),
  ['as saídas com a lista de 2027', { ...projetoIosDaEtapa('telas'), [DADOS_IOS]: dadosEmSwift(2027) }],
];

describe('o SwiftUI de verdade', () => {
  it('há o que conferir — uma lista vazia aprovaria tudo calada', () => {
    expect(PROJETOS.length).toBeGreaterThanOrEqual(20);
    for (const [n, arquivos] of Object.entries(RECUSADOS)) expect(errosDeCompilacao(comApp(arquivos)).length, n).toBeGreaterThan(0);
  });

  it('compila e recusa o mesmo que o simulador, com o mesmo primeiro erro', () => {
    if (!swiftuiDisponivel()) return;
    const reais = conferirNoXcode(PROJETOS.map(([, p]) => p));
    const diferencas: string[] = [];
    PROJETOS.forEach(([nome, arquivos], i) => {
      const simulado = errosDeCompilacao(arquivos)[0] ?? null;
      if (simulado !== reais[i]) diferencas.push(`${nome}: o simulador deu ${JSON.stringify(simulado ?? 'compilou')}, o Xcode deu ${JSON.stringify(reais[i] ?? 'compilou')}`);
    });
    if (diferencas.length) console.log(`::error title=SwiftUI de verdade::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 1800000);
});
