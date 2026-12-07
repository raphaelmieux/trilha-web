import { abrirNoFlutter, abrirNoAndroid, abrirNoIphone, type AbrirApp, type AppDoProjeto, type PlataformaMobile } from './appDoProjeto';
import {
  projetoFlutterDaEtapa, dadosEmDart, DADOS_FLUTTER, MAIN_FLUTTER, MANIFESTO_FLUTTER, type EtapaDoApp,
} from './saidasDoClubeFlutter';
import type { DefinicaoDaLicaoDeFlutter, MetaDeFlutter } from './metasDaCcMb002';
import type { DefinicaoDaLicaoDeAndroid, MetaDeAndroid } from './metasDaCcMb003';
import { projetoAndroidDaEtapa, dadosEmKotlin, ATIVIDADE_ANDROID, DADOS_ANDROID } from './saidasDoClubeAndroid';
import { MANIFESTO } from './appAndroid';
import type { DefinicaoDaLicaoDoXcode, MetaDoXcode } from './metasDaCcMb004';
import { projetoIosDaEtapa, dadosEmSwift, TELA_IOS, DADOS_IOS } from './saidasDoClubeIos';

/**
 * Os laboratórios de aplicativo da CC-MB005.
 *
 * ── Seis lições, um aplicativo, três plataformas ─────────────────────────
 * Os requisitos 3 e 4 viram seis lições, uma por peça: as telas e a
 * passagem de dados, o armazenamento que sobrevive a fechar o app, os dados
 * de fora, o comportamento sem internet, o recurso do aparelho e a interface
 * que se adapta. Cada uma parte do aplicativo como a anterior o deixou, e a
 * pessoa escolhe em qual plataforma o faz: as tarefas são as mesmas, e o
 * passo a passo é o da plataforma escolhida.
 *
 * ── A tarefa se confere com o app rodando ────────────────────────────────
 * É a regra da CC-MB002, da CC-MB003 e da CC-MB004: cada tarefa abre o
 * aplicativo do zero num aparelho de mentira, toca, digita, fecha e abre de
 * novo, desliga a rede, gira, responde à caixa de licença — e lê o que ficou
 * na tela. Há muitos aplicativos certos para a mesma tela, e o que se confere
 * é a tela.
 *
 * ── Cada lição traz a armadilha dela ─────────────────────────────────────
 * A anotação que só existe na memória e some ao fechar; a anotação guardada
 * pelo nome, que mistura os dois Carnavais; a lista escrita no código, que
 * aparece mesmo sem internet; a busca sem `try`, que gira para sempre; o
 * painel do tablet que mostra a anotação do feriado de antes. As tarefas
 * existem para que cada uma apareça.
 */

export type LicaoDeAppDaCcMb005 = 'telas' | 'disco' | 'api' | 'offline' | 'aviso' | 'adaptar';

/** As lições da vereda: as de aplicativo, e as que não acontecem num programa — a proposta, o instalável, as versões e o teste de uso. */
export type LicaoDaCcMb005 = LicaoDeAppDaCcMb005 | import('./projetoDeAplicativo').LicaoDoCadernoDaCcMb005 | 'versoes' | 'instalavel';

/**
 * A lição das versões e do README acontece no terminal, no repositório da
 * plataforma escolhida — `computadorDasSaidas`. As contas de versionar são as
 * da agenda da CC-FE007, com os números do requisito 6; as do README são as de
 * um aplicativo, com as permissões lidas do próprio repositório.
 */
export const VERIFICACOES_DAS_VERSOES = [
  'vinteCommits', 'cincoDias', 'umAssuntoPorCommit', 'mensagensQueDizem', 'arvoreLimpa',
  'leiameDoAppInstala', 'leiameDoAppPermissoes', 'leiameDoAppVersionado',
];

export const ehLicaoDeApp = (l: LicaoDaCcMb005): l is LicaoDeAppDaCcMb005 => (LICOES_DE_APP as string[]).includes(l);

export const LICOES_DE_APP: LicaoDeAppDaCcMb005[] = ['telas', 'disco', 'api', 'offline', 'aviso', 'adaptar'];

/** De que etapa do aplicativo cada lição parte, e a que etapa ela chega. */
export const ETAPAS_DA_LICAO: Record<LicaoDeAppDaCcMb005, { partida: EtapaDoApp; chegada: EtapaDoApp }> = {
  telas: { partida: 'comeco', chegada: 'telas' },
  disco: { partida: 'memoria', chegada: 'disco' },
  api: { partida: 'disco', chegada: 'api' },
  offline: { partida: 'api', chegada: 'offline' },
  aviso: { partida: 'offline', chegada: 'aviso' },
  adaptar: { partida: 'aviso', chegada: 'adaptar' },
};

/** O passo a passo é da plataforma: cada uma escreve o mesmo gesto com o código dela. */
type Passos = Record<PlataformaMobile, string[]>;

export interface MetaDoProjetoMobile {
  id: string;
  titulo: string;
  passos: Passos;
  feita: (abrir: AbrirApp) => boolean;
  motivo?: (abrir: AbrirApp) => string | undefined;
}

/* ── Ferramentas ─────────────────────────────────────────────────────────── */

const tem = (app: AppDoProjeto, trecho: string | RegExp) =>
  app.textos().some(t => (typeof trecho === 'string' ? t.includes(trecho) : trecho.test(t)));

/** A data como a API a manda, ou como se escreve no Brasil: a tela pode mostrar de um jeito ou do outro. */
const temData = (app: AppDoProjeto, iso: string) => {
  const [a, m, d] = iso.split('-');
  return tem(app, iso) || tem(app, `${d}/${m}/${a}`) || tem(app, `${d}/${m}`);
};

/** Abre com a lista já baixada: a espera cobre a resposta da rede com folga. */
function aberto(abrir: AbrirApp, opcoes: Parameters<AbrirApp>[0] = {}): AppDoProjeto | null {
  const app = abrir(opcoes);
  if (!app) return null;
  app.esperar(3000);
  return app;
}

const naoAbre = 'O aplicativo não abre: o erro está no console. Execute e leia a primeira linha vermelha.';

/* ── 1. As telas ─────────────────────────────────────────────────────────── */

const TELAS: MetaDoProjetoMobile[] = [
  {
    id: 'detalhe-recebe',
    titulo: 'Levar o feriado tocado para a tela dele',
    passos: {
      flutter: [
        'Em `Detalhe`, acrescente o campo `final Feriado feriado;` e peça ele no construtor: `const Detalhe({super.key, required this.feriado});`.',
        'Na lista, troque `const Detalhe()` por `Detalhe(feriado: f)`.',
        'No `build` do `Detalhe`, mostre `feriado.nome` na barra e, embaixo, o dia da semana e a data: `Text(\'${feriado.dia}, ${feriado.data}\')`.',
        'Execute, toque em Tiradentes: a tela diz terça-feira, 2026-04-21. A seta da barra volta para a lista.',
      ],
      android: [
        'O app guarda a tela da vez em `tela`, e o feriado escolhido em `escolhida`, pela data. Tocar numa linha já chama `abrir`, que muda os dois.',
        'Mude o `Detalhe` para receber o feriado: `fun Detalhe(feriado: Feriado)`. No `App`, passe o `feriado` achado na lista.',
        'Mostre `feriado.nome` na `TopAppBar` e, embaixo, `Text("${feriado.dia}, ${feriado.data}")`.',
        'Execute e toque em Tiradentes: terça-feira, 2026-04-21. O voltar do emulador volta para a lista, porque o `BackHandler` cuida dele.',
      ],
      ios: [
        'Em `Detalhe`, acrescente `let feriado: Feriado`.',
        'No `NavigationLink` da lista, troque `Detalhe()` por `Detalhe(feriado: f)`.',
        'No `body`, mostre `feriado.nome` e `Text("\\(feriado.dia), \\(feriado.data)")`, com `.navigationTitle(feriado.nome)`.',
        'Rode e toque em Tiradentes: terça-feira, 2026-04-21. A seta de voltar vem com a `NavigationStack`.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Tiradentes')) return false;
      if (!(tem(app, 'Tiradentes') && tem(app, /terça/i) && temData(app, '2026-04-21'))) return false;
      app.voltar();
      if (!tem(app, 'Natal')) return false;
      /* A variante troca a lista: quem escreveu "terça-feira" à mão acerta Tiradentes e erra o resto. */
      const outra = aberto(abrir, { variante: true });
      return !!outra && outra.tocar('Tiradentes') && tem(outra, /quarta/i) && temData(outra, '2027-04-21');
    },
    motivo: abrir => {
      const app = aberto(abrir);
      if (!app) return naoAbre;
      if (!app.tocar('Tiradentes')) return 'Não achei Tiradentes na lista para tocar.';
      if (!tem(app, /terça/i) || !temData(app, '2026-04-21')) return 'Toquei em Tiradentes, e a tela não mostra o dia da semana e a data dele.';
      return 'Com outra lista de feriados, a tela não mostrou o feriado tocado: confira se ela lê o feriado recebido, e não um texto escrito à mão.';
    },
  },
  {
    id: 'anotacoes',
    titulo: 'Abrir a tela de Anotações, e voltar',
    passos: {
      flutter: [
        'Escreva a classe `Anotacoes`, um `StatelessWidget` com `Scaffold`, a barra dizendo Anotações e, por enquanto, o texto Nenhuma anotação ainda.',
        'Na barra da lista, acrescente `actions: [TextButton(onPressed: ..., child: const Text(\'Anotações\'))]`, com o `Navigator.push` para ela.',
        'Execute e toque em Anotações; a seta da barra volta.',
      ],
      android: [
        'Escreva `@Composable fun Anotacoes()`, com `Scaffold`, a `TopAppBar` dizendo Anotações e, por enquanto, o texto Nenhuma anotação ainda.',
        'Na `TopAppBar` da lista, acrescente `actions = { TextButton(onClick = { irPara("anotacoes") }) { Text("Anotações") } }`.',
        'No `when` do `App`, ponha `tela == "anotacoes" -> Anotacoes()`. O voltar do emulador já volta, pelo `BackHandler`.',
      ],
      ios: [
        'Escreva `struct Anotacoes: View` com o texto Nenhuma anotação ainda. e `.navigationTitle("Anotações")`.',
        'No alto da `List`, numa `Section`, acrescente `NavigationLink("Anotações") { Anotacoes() }`.',
        'Rode e toque em Anotações; a seta de voltar volta.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Anotações')) return false;
      if (!/anota/i.test(app.titulo() ?? '') || tem(app, 'Natal')) return false;
      app.voltar();
      return tem(app, 'Natal');
    },
  },
  {
    id: 'sobre',
    titulo: 'Abrir a tela de Sobre, e voltar',
    passos: {
      flutter: [
        'Escreva a classe `Sobre`, com a barra dizendo Sobre e um texto dizendo de onde vêm os feriados.',
        'Acrescente nas `actions` da lista um segundo `TextButton`, Sobre, que leva a ela.',
        'Com a lista, o feriado, as anotações e o Sobre, são as quatro telas do mapa.',
      ],
      android: [
        'Escreva `@Composable fun Sobre()`, com a `TopAppBar` dizendo Sobre e um texto dizendo de onde vêm os feriados.',
        'Acrescente nas `actions` da lista um segundo `TextButton`, Sobre, que chama `irPara("sobre")`, e o caso dele no `when`.',
        'Com a lista, o feriado, as anotações e o Sobre, são as quatro telas do mapa.',
      ],
      ios: [
        'Escreva `struct Sobre: View`, com um texto dizendo de onde vêm os feriados e `.navigationTitle("Sobre")`.',
        'Na mesma `Section` do alto, acrescente `NavigationLink("Sobre") { Sobre() }`.',
        'Com a lista, o feriado, as anotações e o Sobre, são as quatro telas do mapa.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Sobre')) return false;
      if (!/sobre/i.test(app.titulo() ?? '') || tem(app, 'Natal')) return false;
      app.voltar();
      return tem(app, 'Natal');
    },
  },
];

/* ── 2. O disco ──────────────────────────────────────────────────────────── */

/** Escreve e salva a anotação no feriado da vez. */
function anotar(app: AppDoProjeto, texto: string) {
  return app.digitar('Anotação', texto) && app.tocar('Salvar');
}

const DISCO: MetaDoProjetoMobile[] = [
  {
    id: 'sobrevive',
    titulo: 'A anotação sobrevive a fechar o app',
    passos: {
      flutter: [
        'No `pubspec.yaml`, em `dependencies`, acrescente `shared_preferences: ^2.3.2`.',
        'Em `salvar`, guarde com `SharedPreferences.getInstance()` e `prefs.setString(...)`. Para várias anotações numa chave só, guarde um mapa em JSON: `jsonEncode(todas)`.',
        'No `initState` do painel, leia o que foi guardado e ponha no campo. A leitura é assíncrona: escreva `ler()` como `Future<void>` e chame sem `await`.',
        'Na tela de Anotações, leia o mesmo mapa e mostre cada anotação.',
        'Execute, anote em Tiradentes, toque em Fechar o app em cima do celular e abra de novo.',
      ],
      android: [
        'Pegue as preferências do aparelho: `val prefs = LocalContext.current.getSharedPreferences("saidas", Context.MODE_PRIVATE)`.',
        'No `Painel`, comece o campo com o que está guardado: `remember(feriado.data) { mutableStateOf(prefs.getString(feriado.data, "") ?: "") }`.',
        'Em Salvar, grave: `prefs.edit().putString(feriado.data, texto).apply()`.',
        'Faça a tela de Anotações receber a lista e mostrar os feriados que têm anotação: `feriados.filter { prefs.contains(it.data) }`.',
        'Execute, anote em Tiradentes, toque em Fechar o app em cima do emulador e abra de novo.',
      ],
      ios: [
        'Em Salvar, guarde no aparelho: `UserDefaults.standard.set(texto, forKey: feriado.data)`.',
        'No `.onAppear` do `Painel`, leia: `texto = UserDefaults.standard.string(forKey: feriado.data) ?? ""`.',
        'Faça a tela de Anotações receber a lista e mostrar os feriados que têm anotação: `feriados.filter { UserDefaults.standard.string(forKey: $0.data) != nil }`.',
        'Rode, anote em Tiradentes, feche o app pelo seletor em cima do simulador e abra de novo.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Tiradentes') || !anotar(app, 'levar barraca')) return false;
      app.fecharEAbrir();
      app.esperar(3000);
      if (!app.tocar('Tiradentes') || app.campo('Anotação') !== 'levar barraca') return false;
      app.voltar();
      return app.tocar('Anotações') && tem(app, 'levar barraca');
    },
    motivo: abrir => {
      const app = aberto(abrir);
      if (!app) return naoAbre;
      if (!app.tocar('Tiradentes')) return 'Não achei Tiradentes na lista para tocar.';
      if (app.campo('Anotação') === null) return 'A tela do feriado não tem um campo com o rótulo Anotação.';
      if (!anotar(app, 'levar barraca')) return 'Não achei o botão Salvar na tela do feriado.';
      app.fecharEAbrir();
      app.esperar(3000);
      app.tocar('Tiradentes');
      if (app.campo('Anotação') !== 'levar barraca') return 'Anotei em Tiradentes, fechei o app e abri de novo: o campo voltou vazio. O que está na memória morre com o app.';
      return 'A anotação voltou no campo, e a tela de Anotações não a mostra.';
    },
  },
  {
    id: 'cada-feriado',
    titulo: 'Cada feriado com a sua anotação',
    passos: {
      flutter: [
        'Há dois Carnavais na lista, o de segunda e o de terça. Guardar pelo nome mistura os dois.',
        'Guarde pela data, que é uma só para cada feriado: `todas[widget.feriado.data] = ...`.',
        'Execute, anote no primeiro Carnaval e abra o segundo: o campo vem vazio.',
      ],
      android: [
        'Há dois Carnavais na lista, o de segunda e o de terça. Guardar pelo nome mistura os dois.',
        'A chave é a data, que é uma só para cada feriado: `feriado.data`, e não `feriado.nome`.',
        'Execute, anote no primeiro Carnaval e abra o segundo: o campo vem vazio.',
      ],
      ios: [
        'Há dois Carnavais na lista, o de segunda e o de terça. Guardar pelo nome mistura os dois.',
        'A chave é a data, que é uma só para cada feriado: `forKey: feriado.data`, e não `feriado.nome`.',
        'Rode, anote no primeiro Carnaval e abra o segundo: o campo vem vazio.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Carnaval', 0) || !anotar(app, 'gincana')) return false;
      app.voltar();
      if (!app.tocar('Carnaval', 1) || app.campo('Anotação') !== '') return false;
      app.fecharEAbrir();
      app.esperar(3000);
      return app.tocar('Carnaval', 0) && app.campo('Anotação') === 'gincana';
    },
  },
  {
    id: 'apagar',
    titulo: 'Apagar a anotação tira o feriado da lista de anotações',
    passos: {
      flutter: [
        'Em `salvar`, se o campo estiver vazio, tire o feriado do mapa (`todas.remove(...)`) em vez de guardar o texto vazio.',
        'Execute, anote em Natal, apague o texto, salve, e abra Anotações: Natal não aparece mais.',
      ],
      android: [
        'Em Salvar, se o texto estiver em branco (`texto.isBlank()`), tire a chave em vez de guardar o vazio: `prefs.edit().remove(feriado.data).apply()`.',
        'Execute, anote em Natal, apague o texto, salve, e abra Anotações: Natal não aparece mais.',
      ],
      ios: [
        'Em Salvar, se o texto estiver vazio (`texto.isEmpty`), tire a chave em vez de guardar o vazio: `UserDefaults.standard.removeObject(forKey: feriado.data)`.',
        'Rode, anote em Natal, apague o texto, salve, e abra Anotações: Natal não aparece mais.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Natal') || !anotar(app, 'ceia da unidade')) return false;
      app.fecharEAbrir();
      app.esperar(3000);
      if (!app.tocar('Anotações') || !tem(app, 'Natal')) return false;
      app.voltar();
      if (!app.tocar('Natal') || !anotar(app, '')) return false;
      app.voltar();
      return app.tocar('Anotações') && !tem(app, 'Natal');
    },
  },
];

/* ── 3. Os dados de fora ─────────────────────────────────────────────────── */

const API: MetaDoProjetoMobile[] = [
  {
    id: 'carregando',
    titulo: 'Mostrar que está carregando, e depois a lista',
    passos: {
      flutter: [
        'No `pubspec.yaml`, acrescente `http: ^1.2.2`, e importe `package:http/http.dart` como `http`.',
        'Em `_InicioState`, comece com `List<Feriado> feriados = [];` e `bool carregando = true;`, e chame `carregar()` no `initState`.',
        'Em `carregar`, busque `https://brasilapi.com.br/api/feriados/v1/2026` com `http.get`, transforme cada item com `jsonDecode` e, num `setState`, guarde a lista e ponha `carregando = false`.',
        'No `body`, enquanto `carregando`, mostre `const Center(child: CircularProgressIndicator())`.',
      ],
      android: [
        'No manifesto, acrescente `<uses-permission android:name="android.permission.INTERNET" />`: sem ela, o Android de verdade não deixa o app sair para a rede.',
        'Crie `class Feriados : ViewModel()`, com `var lista by mutableStateOf<List<Feriado>>(emptyList())` e `var carregando by mutableStateOf(true)`. A lista mora nele porque girar destrói a atividade.',
        'Em `carregar`, use `viewModelScope.launch` e, dentro, `withContext(Dispatchers.IO) { URL("https://brasilapi.com.br/api/feriados/v1/2026").readText() }`. A rede fora do `Dispatchers.IO` derruba o app.',
        'No `App`, receba `vm: Feriados = viewModel()` e comece a busca num `LaunchedEffect(Unit)`. Enquanto `carregando`, mostre `CircularProgressIndicator()`.',
      ],
      ios: [
        'Na `ContentView`, guarde `@State private var feriados: [Feriado] = []` e `@State private var carregando = true`.',
        'Escreva `func carregar() async throws`, que busca com `URLSession.shared.data(from:)` e lê com `lerFeriados`, e no fim põe `carregando = false`.',
        'Chame com `.task { try? await carregar() }` na `NavigationStack`, e não na lista: a lista some quando outra tela entra por cima, e o `.task` dela buscaria tudo de novo a cada volta.',
        'Enquanto `carregando`, mostre `ProgressView("Carregando…")`.',
      ],
    },
    feita: abrir => {
      const app = abrir();
      if (!app) return false;
      app.esperar(50);
      if (!app.carregando() || tem(app, 'Tiradentes')) return false;
      app.esperar(3000);
      return !app.carregando() && tem(app, 'Tiradentes') && tem(app, 'Natal');
    },
    motivo: abrir => {
      const app = abrir();
      if (!app) return naoAbre;
      app.esperar(50);
      if (tem(app, 'Tiradentes')) return 'Logo depois de abrir, a lista já está na tela: ela ainda não vem da rede.';
      if (!app.carregando()) return 'Logo depois de abrir, não há indicador de carregamento na tela.';
      app.esperar(3000);
      return 'Depois da resposta da rede, a lista não aparece, ou o indicador continua girando.';
    },
  },
  {
    id: 'da-rede',
    titulo: 'A lista vem da BrasilAPI, e não de uma cópia no código',
    passos: {
      flutter: [
        'Apague o `import \'dados.dart\';`: a lista passa a vir só da rede.',
        'Mova a classe `Feriado` para o `main.dart`, e escreva uma função que monta um `Feriado` a partir de um item do JSON: `j[\'date\']`, `j[\'name\']`, `j[\'weekday\']`.',
        'Para conferir, desligue a rede em cima do celular e execute de novo: a lista não pode aparecer. O que fazer sem rede é a próxima lição.',
      ],
      android: [
        'No `Dados.kt`, apague a lista `feriados` e deixe a `data class`.',
        'Acrescente lá `fun lerFeriados(corpo: String): List<Feriado>`, que lê com `JSONArray(corpo)` cada item: `getString("date")`, `getString("name")` e `getString("weekday")`.',
        'Para conferir, ligue o modo avião em cima do emulador e execute: a lista não pode aparecer. O que fazer sem rede é a próxima lição.',
      ],
      ios: [
        'No `Dados.swift`, apague a lista `feriados` e deixe o `struct Feriado`.',
        'Acrescente um `struct FeriadoDaApi: Decodable` com os nomes que a API usa — `date`, `name` e `weekday` — e `func lerFeriados(_ dados: Data) throws -> [Feriado]`, que decodifica com o `JSONDecoder` e transforma cada um.',
        'Para conferir, desligue a rede em cima do simulador e rode: a lista não pode aparecer. O que fazer sem rede é a próxima lição.',
      ],
    },
    feita: abrir => {
      const sem = aberto(abrir, { rede: false });
      if (!sem || tem(sem, 'Tiradentes')) return false;
      const com = aberto(abrir);
      return !!com && tem(com, 'Tiradentes') && com.tocar('Tiradentes') && tem(com, /terça/i);
    },
  },
];

/* ── 4. Sem internet ─────────────────────────────────────────────────────── */

const SEM_CONEXAO = /conex|internet|rede/i;

const OFFLINE: MetaDoProjetoMobile[] = [
  {
    id: 'avisa-sem-rede',
    titulo: 'Sem internet, dizer o que houve em vez de girar para sempre',
    passos: {
      flutter: [
        'Ponha a busca dentro de `try { ... } catch (e) { ... }`. Sem rede, o `http.get` lança um erro, e sem o `catch` o `carregando` nunca vira `false`.',
        'No `catch`, num `setState`, ponha `carregando = false` e guarde um aviso: Sem conexão. Ligue a internet e tente de novo.',
        'No `body`, mostre o aviso e um `TextButton` Tentar de novo, que chama `carregar` outra vez.',
        'Desligue a rede em cima do celular e execute.',
      ],
      android: [
        'Sem rede, o `readText` lança `UnknownHostException`, e sem `try` a exceção derruba o app inteiro.',
        'Ponha a busca dentro de `try { ... } catch (e: IOException) { ... }`, e importe `java.io.IOException`.',
        'No `catch`, guarde no ViewModel um aviso: Sem conexão. Ligue a internet e tente de novo. Depois do `try`, `carregando = false`.',
        'Na lista, mostre o aviso e um `TextButton` Tentar de novo, que chama a busca outra vez.',
      ],
      ios: [
        'Com `try?`, o erro some calado: sem rede, `carregando` nunca vira `false`, e o indicador gira para sempre.',
        'Dentro de `carregar`, use `do { ... } catch { ... }`. Ela deixa de ser `throws`, e o `.task` passa a ser `.task { await carregar() }`.',
        'No `catch`, guarde num `@State private var aviso: String?` o texto Sem conexão. Ligue a internet e tente de novo. Depois do `do`, `carregando = false`.',
        'No alto da lista, mostre o aviso e `Button("Tentar de novo") { Task { await carregar() } }`.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir, { rede: false });
      return !!app && !app.carregando() && !app.quebrou() && tem(app, SEM_CONEXAO) && app.tocar('Tentar', 0) !== false;
    },
    motivo: abrir => {
      const app = aberto(abrir, { rede: false });
      if (!app) return naoAbre;
      if (app.quebrou()) return 'Sem rede, o aplicativo deu erro. O erro está no console.';
      if (app.carregando()) return 'Sem rede, o indicador de carregamento continua girando para sempre.';
      if (!tem(app, SEM_CONEXAO)) return 'Sem rede, a tela não diz que falta conexão.';
      return 'Sem rede, a tela não tem um botão Tentar de novo.';
    },
  },
  {
    id: 'tenta-de-novo',
    titulo: 'Tentar de novo quando a internet voltar',
    passos: {
      flutter: [
        'No começo de `carregar`, ponha `carregando = true` e apague o aviso, num `setState`.',
        'Execute sem rede, ligue a rede e toque em Tentar de novo: a lista aparece.',
      ],
      android: [
        'No começo de `carregar`, ponha `carregando = true` e `aviso = null`.',
        'Execute com o modo avião, desligue-o e toque em Tentar de novo: a lista aparece.',
      ],
      ios: [
        'No começo de `carregar`, ponha `carregando = true` e `aviso = nil`.',
        'Rode sem rede, ligue a rede e toque em Tentar de novo: a lista aparece.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir, { rede: false });
      if (!app) return false;
      app.rede = true;
      if (!app.tocar('Tentar')) return false;
      app.esperar(3000);
      return tem(app, 'Tiradentes') && !app.carregando();
    },
  },
  {
    id: 'lista-salva',
    titulo: 'Sem internet, mostrar a última lista que baixou',
    passos: {
      flutter: [
        'Quando a resposta chegar, guarde o corpo dela no aparelho: `prefs.setString(\'feriados\', resposta.body)`.',
        'No `catch`, leia o que foi guardado. Se houver, mostre a lista salva e o aviso Sem conexão: mostrando a lista salva.',
        'Execute com rede, feche o app, desligue a rede e abra de novo.',
      ],
      android: [
        'Passe as `prefs` para o ViewModel na hora de carregar, e guarde o corpo quando a resposta chegar: `prefs.edit().putString("feriados", corpo).apply()`.',
        'No `catch`, se houver lista salva, leia com `lerFeriados` e avise: Sem conexão: mostrando a lista salva.',
        'Execute com rede, feche o app, ligue o modo avião e abra de novo.',
      ],
      ios: [
        'Quando a resposta chegar, guarde os dados no aparelho: `UserDefaults.standard.set(dados, forKey: "feriados")`.',
        'No `catch`, leia com `UserDefaults.standard.data(forKey: "feriados")`. Se houver, mostre a lista salva e o aviso Sem conexão: mostrando a lista salva.',
        'Rode com rede, feche o app, desligue a rede e abra de novo.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !tem(app, 'Tiradentes')) return false;
      app.rede = false;
      app.fecharEAbrir();
      app.esperar(3000);
      return tem(app, 'Tiradentes') && tem(app, SEM_CONEXAO) && !app.carregando();
    },
  },
];

/* ── 5. O recurso do aparelho ────────────────────────────────────────────── */

const AVISO: MetaDoProjetoMobile[] = [
  {
    id: 'pede-na-hora',
    titulo: 'Pedir licença para avisar na hora de avisar, e não ao abrir',
    passos: {
      flutter: [
        'No `pubspec.yaml`, acrescente `permission_handler: ^11.3.1` e `flutter_local_notifications: ^17.2.4`.',
        'No `AndroidManifest.xml`, acrescente a linha `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`. Sem ela, o pedido volta negado sem a caixa aparecer.',
        'Faça o `main` assíncrono: `WidgetsFlutterBinding.ensureInitialized();` e `await notificacoes.initialize(...)` antes do `runApp`.',
        'Na tela do feriado, acrescente um botão Avisar. É nele, e não no `main`, que se chama `Permission.notification.request()`.',
      ],
      android: [
        'No manifesto, acrescente `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`. Sem a linha, o pedido volta negado sem a caixa aparecer.',
        'No `onCreate`, crie o canal: `NotificationChannel("saidas", "Saídas do clube", NotificationManager.IMPORTANCE_DEFAULT)`, e `NotificationManagerCompat.from(this).createNotificationChannel(canal)`.',
        'No `Painel`, prepare o pedido: `rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { pode -> ... }`.',
        'Acrescente o botão Avisar, que chama `pedir.launch(Manifest.permission.POST_NOTIFICATIONS)` — no toque, e não ao abrir o app.',
      ],
      ios: [
        'Importe `UserNotifications` na `ContentView.swift`.',
        'No `Painel`, acrescente o botão Avisar, que chama `Task { await avisar() }`.',
        'Em `avisar`, peça a licença com `UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])` — no toque, e não ao abrir o app. O iPhone pergunta uma vez só: quem nega só muda de ideia nos Ajustes.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || app.pedindoLicenca()) return false;
      return app.tocar('Tiradentes') && app.tocar('Avisar') && app.pedindoLicenca();
    },
    motivo: abrir => {
      const app = aberto(abrir);
      if (!app) return naoAbre;
      if (app.pedindoLicenca()) return 'O aplicativo pede licença assim que abre, antes de a pessoa saber para quê.';
      if (!app.tocar('Tiradentes')) return 'Não achei Tiradentes na lista para tocar.';
      if (!app.tocar('Avisar')) return 'A tela do feriado não tem um botão Avisar.';
      return 'Toquei em Avisar e a caixa do sistema não apareceu. Confira o manifesto e o pedido de licença.';
    },
  },
  {
    id: 'negar',
    titulo: 'Quem nega continua usando o aplicativo',
    passos: {
      flutter: [
        'Depois do pedido, se `!licenca.isGranted`, mostre um aviso dizendo que sem permissão o app não avisa, e pare ali com `return`.',
        'Execute, toque em Avisar e em Não permitir: o aviso aparece, e a seta ainda volta para a lista.',
      ],
      android: [
        'Na resposta do pedido, se `pode` for `false`, mostre um aviso dizendo que sem permissão o app não avisa.',
        'Execute, toque em Avisar e em Não permitir: o aviso aparece, e o voltar ainda leva à lista.',
      ],
      ios: [
        'Se a resposta for `false`, mostre um aviso dizendo que sem permissão o app não avisa, e pare ali com `return`.',
        'Rode, toque em Avisar e em Não Permitir: o aviso aparece, e a seta ainda volta para a lista.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Tiradentes') || !app.tocar('Avisar') || !app.pedindoLicenca()) return false;
      app.responderLicenca(false);
      if (app.quebrou() || !tem(app, /permiss/i)) return false;
      app.voltar();
      return tem(app, 'Natal');
    },
  },
  {
    id: 'permitir',
    titulo: 'Quem permite recebe o aviso com o feriado e a anotação',
    passos: {
      flutter: [
        'Com a licença, chame `notificacoes.show(1, \'Saída no feriado\', \'${widget.feriado.nome}: ${anotacao.text}\', ...)`.',
        'No Android, a notificação precisa de um canal: passe `NotificationDetails(android: AndroidNotificationDetails(\'saidas\', \'Saídas do clube\'))`.',
        'Execute, anote em Tiradentes, toque em Avisar e em Permitir: a faixa aparece no alto do celular.',
      ],
      android: [
        'Se `pode`, monte a notificação com `NotificationCompat.Builder(contexto, "saidas")`, o ícone pequeno `setSmallIcon(R.drawable.ic_dialog_info)`, o título e o texto com o nome do feriado e a anotação.',
        'Mostre com `NotificationManagerCompat.from(contexto).notify(1, notificacao)`.',
        'Sem o canal, ela some sem aviso, com uma linha no Logcat; sem o ícone pequeno, o app cai.',
      ],
      ios: [
        'Com a licença, monte um `UNMutableNotificationContent` com o título e o corpo: o nome do feriado e a anotação.',
        'Agende com `UNTimeIntervalNotificationTrigger(timeInterval: 60, repeats: false)` e `centro.add(UNNotificationRequest(...))`.',
        'Com o app na frente, o iPhone não mostra a faixa: toque em Início em cima do simulador e espere um minuto.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Tiradentes') || !app.digitar('Anotação', 'acampamento') || !app.tocar('Avisar') || !app.pedindoLicenca()) return false;
      app.responderLicenca(true);
      app.inicio();
      app.esperar(70000);
      return app.notificacoes().some(n => `${n.titulo} ${n.texto}`.includes('Tiradentes'));
    },
  },
];

/* ── 6. A interface que se adapta ────────────────────────────────────────── */

const ADAPTAR: MetaDoProjetoMobile[] = [
  {
    id: 'duas-colunas-no-tablet',
    titulo: 'No tablet, a lista e o feriado lado a lado',
    passos: {
      flutter: [
        'No `build` da lista, leia a largura: `final largo = MediaQuery.of(context).size.width >= 600;`.',
        'Guarde o feriado escolhido no estado (`Feriado? escolhido;`). Largo, tocar só troca o escolhido; estreito, continua abrindo a tela do feriado.',
        'Largo, o `body` é um `Row` com dois `Expanded`: a lista e o painel do feriado escolhido.',
        'Escolha Tablet em cima do celular e execute. No celular em pé, nada muda.',
      ],
      android: [
        'No `App`, leia a largura: `val largo = LocalConfiguration.current.screenWidthDp >= 600`.',
        'Largo, mostre `Row { Box(modifier = Modifier.weight(1f)) { Lista(...) } ; Box(modifier = Modifier.weight(1f)) { Painel(...) } }`. Estreito, continua o `when` de sempre.',
        'Escolha Pixel Tablet em cima do emulador e execute. No celular em pé, nada muda.',
      ],
      ios: [
        'Leia a classe de tamanho: `@Environment(\\.horizontalSizeClass) private var largura`.',
        'Guarde o escolhido em `@State private var escolhido: Feriado? = nil`. Largo, tocar só troca o escolhido: um `Button` no lugar do `NavigationLink`.',
        'Largo, mostre um `HStack` com a lista e o `Painel` do escolhido.',
        'Escolha o iPad em cima do simulador e rode. No iPhone em pé, nada muda.',
      ],
    },
    feita: abrir => {
      const tablet = aberto(abrir, { tela: 'tablet' });
      if (!tablet || !tablet.tocar('Tiradentes') || !tem(tablet, 'Natal') || tablet.campo('Anotação') === null) return false;
      const celular = aberto(abrir);
      if (!celular || celular.campo('Anotação') !== null || !celular.tocar('Tiradentes')) return false;
      return celular.campo('Anotação') !== null && !tem(celular, 'Natal');
    },
    motivo: abrir => {
      const tablet = aberto(abrir, { tela: 'tablet' });
      if (!tablet) return naoAbre;
      tablet.tocar('Tiradentes');
      if (!tem(tablet, 'Natal')) return 'No tablet, tocar num feriado ainda troca de tela: a lista some.';
      if (tablet.campo('Anotação') === null) return 'No tablet, o feriado escolhido não aparece ao lado da lista.';
      return 'No celular em pé, a lista e o feriado deviam continuar em telas separadas.';
    },
  },
  {
    id: 'deitado',
    titulo: 'No celular deitado, duas colunas, sem perder o que se digitou',
    passos: {
      flutter: [
        'Deitado, o celular passa de 600 de largura, e a mesma conta do tablet o põe em duas colunas.',
        'Confira que girar com a tela do feriado aberta não apaga o que estava escrito no campo.',
        'Use o botão Girar em cima do celular.',
      ],
      android: [
        'Girar destrói a atividade: o que mora num `remember` some, e a pessoa volta para a lista no meio da anotação.',
        'Troque o `remember` de `tela` e de `escolhida` por `rememberSaveable`.',
        'O texto do campo também: suba ele para o `App`, num `rememberSaveable`, e passe para o `Painel` com `texto` e `aoMudar`. Dentro do `Painel`, ele mudaria de lugar ao trocar de arranjo, e voltaria vazio.',
        'Deitado, o celular passa de 600 de largura e fica em duas colunas.',
      ],
      ios: [
        'No iPhone deitado, a largura continua compacta: o que muda é a altura. Leia também `@Environment(\\.verticalSizeClass) private var altura`.',
        'Largo é `largura == .regular || altura == .compact`.',
        'Girar o iPhone não recria a tela: o que estava escrito no campo continua lá.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir);
      if (!app || !app.tocar('Tiradentes') || !app.digitar('Anotação', 'lanterna')) return false;
      app.girar();
      if (app.campo('Anotação') !== 'lanterna') return false;
      const deitado = aberto(abrir);
      if (!deitado) return false;
      deitado.girar();
      return deitado.tocar('Tiradentes') && tem(deitado, 'Natal') && deitado.campo('Anotação') !== null;
    },
  },
  {
    id: 'troca-o-feriado',
    titulo: 'Trocar de feriado no tablet troca a anotação junto',
    passos: {
      flutter: [
        'O painel do tablet é o mesmo widget com outro feriado: sem chave, o Flutter reaproveita o estado de antes, e o campo continua com a anotação do feriado anterior.',
        'Dê ao painel uma chave do feriado: `PainelDoFeriado(key: ValueKey(escolhido!.data), feriado: escolhido!)`.',
        'No tablet, anote em Tiradentes, salve e toque em Natal: o campo vem vazio.',
      ],
      android: [
        'Com o texto no `App`, escolher outro feriado precisa trocar o texto junto: em `abrir`, leia a anotação dele com `rascunho = prefs.getString(f.data, "") ?: ""`.',
        'No tablet, anote em Tiradentes, salve e toque em Natal: o campo vem vazio.',
      ],
      ios: [
        'O painel do iPad é a mesma tela com outro feriado: o `@State` de antes continua, e o `.onAppear` não roda de novo.',
        'Dê a ele a identidade do feriado: `Painel(feriado: f).id(f.data)`.',
        'No iPad, anote em Tiradentes, salve e toque em Natal: o campo vem vazio.',
      ],
    },
    feita: abrir => {
      const app = aberto(abrir, { tela: 'tablet' });
      if (!app || !app.tocar('Tiradentes') || !anotar(app, 'barraca')) return false;
      if (!app.tocar('Natal') || app.campo('Anotação') !== '') return false;
      return app.tocar('Tiradentes') && app.campo('Anotação') === 'barraca';
    },
  },
];

export const METAS_DA_CC_MB005: Record<LicaoDeAppDaCcMb005, MetaDoProjetoMobile[]> = {
  telas: TELAS, disco: DISCO, api: API, offline: OFFLINE, aviso: AVISO, adaptar: ADAPTAR,
};

/* ── Os projetos de cada plataforma ──────────────────────────────────────── */

export interface ProjetoDaLicao {
  projeto: string;
  arquivos: Record<string, string>;
  editaveis: string[];
  abre: string;
  /** Os arquivos só de leitura que a variante troca, para quem escreveu a resposta à mão. */
  variante?: Record<string, string>;
}

function projetoFlutter(licao: LicaoDeAppDaCcMb005): ProjetoDaLicao {
  const arquivos = projetoFlutterDaEtapa(ETAPAS_DA_LICAO[licao].partida);
  return {
    projeto: 'saidas',
    arquivos,
    abre: MAIN_FLUTTER,
    editaveis: [MAIN_FLUTTER, 'pubspec.yaml', ...(MANIFESTO_FLUTTER in arquivos ? [MANIFESTO_FLUTTER] : [])],
    variante: DADOS_FLUTTER in arquivos ? { [DADOS_FLUTTER]: dadosEmDart(2027) } : undefined,
  };
}

function projetoAndroid(licao: LicaoDeAppDaCcMb005): ProjetoDaLicao {
  const arquivos = projetoAndroidDaEtapa(ETAPAS_DA_LICAO[licao].partida);
  return {
    projeto: 'Saidas',
    arquivos,
    abre: ATIVIDADE_ANDROID,
    editaveis: [ATIVIDADE_ANDROID, MANIFESTO, ...(licao === 'api' ? [DADOS_ANDROID] : [])],
    variante: arquivos[DADOS_ANDROID]?.includes('val feriados') ? { [DADOS_ANDROID]: dadosEmKotlin(2027) } : undefined,
  };
}

function projetoIos(licao: LicaoDeAppDaCcMb005): ProjetoDaLicao {
  const arquivos = projetoIosDaEtapa(ETAPAS_DA_LICAO[licao].partida);
  return {
    projeto: 'Clube',
    arquivos,
    abre: TELA_IOS,
    editaveis: [TELA_IOS, ...(licao === 'api' ? [DADOS_IOS] : [])],
    variante: arquivos[DADOS_IOS]?.includes('let feriados') ? { [DADOS_IOS]: dadosEmSwift(2027) } : undefined,
  };
}


export const projetoDaLicao = (p: PlataformaMobile, licao: LicaoDeAppDaCcMb005): ProjetoDaLicao => {
  if (p === 'flutter') return projetoFlutter(licao);
  if (p === 'android') return projetoAndroid(licao);
  return projetoIos(licao);
};
/** Os arquivos da referência de uma lição, por cima do projeto de partida. */
export const referenciaDaLicao = (p: PlataformaMobile, licao: LicaoDeAppDaCcMb005): Record<string, string> => {
  if (p === 'flutter') return projetoFlutterDaEtapa(ETAPAS_DA_LICAO[licao].chegada);
  if (p === 'android') return projetoAndroidDaEtapa(ETAPAS_DA_LICAO[licao].chegada);
  return projetoIosDaEtapa(ETAPAS_DA_LICAO[licao].chegada);
};

/** Como abrir o aplicativo de uma plataforma com os arquivos de agora — e com a variante, se pedida. */
export function abridor(p: PlataformaMobile, arquivos: Record<string, string>, variante?: Record<string, string>): AbrirApp {
  return (opcoes = {}) => {
    const pasta = opcoes.variante && variante ? { ...arquivos, ...variante } : arquivos;
    if (p === 'flutter') return abrirNoFlutter(pasta, opcoes);
    if (p === 'android') return abrirNoAndroid(pasta, opcoes);
    return abrirNoIphone(pasta, opcoes);
  };
}

const passosDe = (m: MetaDoProjetoMobile, p: PlataformaMobile) => m.passos[p];

/** A lição no formato do laboratório de Flutter. */
export function definicaoNoFlutter(licao: LicaoDeAppDaCcMb005): DefinicaoDaLicaoDeFlutter {
  const projeto = projetoFlutter(licao);
  const metas: MetaDeFlutter[] = METAS_DA_CC_MB005[licao].map(m => ({
    id: m.id,
    titulo: m.titulo,
    passos: passosDe(m, 'flutter'),
    feita: ctx => m.feita(abridor('flutter', ctx.pasta, projeto.variante)),
    motivo: m.motivo ? ctx => m.motivo!(abridor('flutter', ctx.pasta, projeto.variante)) : undefined,
  }));
  return { projeto: projeto.projeto, arquivos: projeto.arquivos, editaveis: projeto.editaveis, abre: projeto.abre, metas };
}

/** A lição no formato do laboratório de Android. */
export function definicaoNoAndroid(licao: LicaoDeAppDaCcMb005): DefinicaoDaLicaoDeAndroid {
  const projeto = projetoAndroid(licao);
  const metas: MetaDeAndroid[] = METAS_DA_CC_MB005[licao].map(m => ({
    id: m.id,
    titulo: m.titulo,
    passos: passosDe(m, 'android'),
    feita: ctx => m.feita(abridor('android', ctx.arquivos, projeto.variante)),
    motivo: m.motivo ? ctx => m.motivo!(abridor('android', ctx.arquivos, projeto.variante)) : undefined,
  }));
  return { projeto: projeto.projeto, arquivos: projeto.arquivos, editaveis: projeto.editaveis, abre: projeto.abre, metas };
}

/** A lição no formato do laboratório do Xcode. */
export function definicaoNoXcode(licao: LicaoDeAppDaCcMb005): DefinicaoDaLicaoDoXcode {
  const projeto = projetoIos(licao);
  const metas: MetaDoXcode[] = METAS_DA_CC_MB005[licao].map(m => ({
    id: m.id,
    titulo: m.titulo,
    passos: passosDe(m, 'ios'),
    feita: ctx => m.feita(abridor('ios', ctx.arquivos, projeto.variante)),
    motivo: m.motivo ? ctx => m.motivo!(abridor('ios', ctx.arquivos, projeto.variante)) : undefined,
  }));
  return { projeto: projeto.projeto, arquivos: projeto.arquivos, editaveis: projeto.editaveis, abre: projeto.abre, metas };
}
