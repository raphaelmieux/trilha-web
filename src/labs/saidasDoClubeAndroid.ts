/**
 * O aplicativo do projeto da CC-MB005, em Kotlin com Compose: as Saídas do
 * clube, nas mesmas etapas do de Flutter (`saidasDoClubeFlutter.ts`).
 *
 * ── O que muda do Flutter, e por quê ─────────────────────────────────────
 * Não há pilha de telas: um app pequeno de uma atividade só guarda a tela da
 * vez num estado, e o `BackHandler` faz o botão voltar do sistema trocar de
 * tela em vez de fechar o app. A lista mora num `ViewModel`, porque girar
 * destrói a atividade — e com ela tudo o que estiver num `remember`. As
 * anotações ficam nas `SharedPreferences`, uma chave por feriado, pela data.
 *
 * ── As armadilhas são as do Android ──────────────────────────────────────
 * A busca chamada sem `try` derruba o app inteiro quando falta internet, e
 * não só gira para sempre como no Flutter. E girar com a tela do feriado
 * aberta, com a tela guardada num `remember`, devolve a pessoa à lista e
 * apaga o que ela estava escrevendo.
 */

import { feriadosDoAno } from './brasilApiGuardada';
import { ETAPAS_DO_APP, type EtapaDoApp } from './saidasDoClubeFlutter';
import { MANIFESTO, GRADLE } from './appAndroid';
import { manifestoDoApp, gradleDoApp, PACOTE, ATIVIDADE, DADOS } from './metasDaCcMb003';

const ate = (e: EtapaDoApp, x: EtapaDoApp) => ETAPAS_DO_APP.indexOf(e) >= ETAPAS_DO_APP.indexOf(x);
const se = (cond: boolean, texto: string) => (cond ? texto : '');

export const ATIVIDADE_ANDROID = ATIVIDADE;
export const DADOS_ANDROID = DADOS;

/** Os feriados como o `Dados.kt` os traz enquanto o app não busca na rede. */
export const dadosEmKotlin = (ano: number) => `package ${PACOTE}

data class Feriado(val data: String, val nome: String, val dia: String)

val feriados = listOf(
${feriadosDoAno(ano).map(f => `    Feriado("${f.date}", "${f.name}", "${f.weekday}"),`).join('\n')}
)
`;

function importacoes(e: EtapaDoApp): string {
  const usa = (cond: boolean, ...linhas: string[]) => (cond ? linhas : []);
  const linhas = [
    ...usa(ate(e, 'aviso'), 'android.Manifest', 'android.R', 'android.app.NotificationChannel', 'android.app.NotificationManager'),
    ...usa(ate(e, 'disco'), 'android.content.Context'),
    ...usa(ate(e, 'api'), 'android.content.SharedPreferences'),
    'android.os.Bundle',
    'androidx.activity.ComponentActivity',
    'androidx.activity.compose.BackHandler',
    ...usa(ate(e, 'aviso'), 'androidx.activity.compose.rememberLauncherForActivityResult'),
    'androidx.activity.compose.setContent',
    ...usa(ate(e, 'aviso'), 'androidx.activity.result.contract.ActivityResultContracts'),
    'androidx.compose.foundation.clickable',
    ...usa(ate(e, 'memoria'), 'androidx.compose.foundation.layout.Box'),
    'androidx.compose.foundation.layout.Column',
    ...usa(ate(e, 'aviso') || ate(e, 'adaptar'), 'androidx.compose.foundation.layout.Row'),
    'androidx.compose.foundation.layout.fillMaxWidth',
    ...usa(ate(e, 'api'), 'androidx.compose.foundation.layout.fillMaxSize'),
    'androidx.compose.foundation.layout.padding',
    'androidx.compose.foundation.lazy.LazyColumn',
    'androidx.compose.foundation.lazy.items',
    ...usa(ate(e, 'memoria'), 'androidx.compose.material3.Button'),
    ...usa(ate(e, 'api'), 'androidx.compose.material3.CircularProgressIndicator'),
    'androidx.compose.material3.ExperimentalMaterial3Api',
    ...usa(ate(e, 'memoria'), 'androidx.compose.material3.OutlinedTextField'),
    'androidx.compose.material3.Scaffold',
    'androidx.compose.material3.Text',
    ...usa(e !== 'comeco', 'androidx.compose.material3.TextButton'),
    'androidx.compose.material3.TopAppBar',
    'androidx.compose.runtime.Composable',
    ...usa(ate(e, 'api'), 'androidx.compose.runtime.LaunchedEffect'),
    'androidx.compose.runtime.getValue',
    'androidx.compose.runtime.mutableStateOf',
    ...usa(!ate(e, 'adaptar') || ate(e, 'memoria'), 'androidx.compose.runtime.remember'),
    ...usa(ate(e, 'adaptar'), 'androidx.compose.runtime.saveable.rememberSaveable'),
    'androidx.compose.runtime.setValue',
    'androidx.compose.ui.Modifier',
    ...usa(ate(e, 'adaptar'), 'androidx.compose.ui.platform.LocalConfiguration'),
    ...usa(ate(e, 'disco'), 'androidx.compose.ui.platform.LocalContext'),
    'androidx.compose.ui.unit.dp',
    ...usa(ate(e, 'aviso'), 'androidx.core.app.NotificationCompat', 'androidx.core.app.NotificationManagerCompat'),
    ...usa(ate(e, 'api'), 'androidx.lifecycle.ViewModel', 'androidx.lifecycle.viewModelScope', 'androidx.lifecycle.viewmodel.compose.viewModel'),
    ...usa(ate(e, 'offline'), 'java.io.IOException'),
    ...usa(ate(e, 'api'), 'java.net.URL', 'kotlinx.coroutines.Dispatchers', 'kotlinx.coroutines.launch', 'kotlinx.coroutines.withContext'),
  ];
  return linhas.map(l => `import ${l}`).join('\n');
}

function atividade(e: EtapaDoApp): string {
  const canal = ate(e, 'aviso') ? `
        /* O canal se cria uma vez, ao abrir: sem ele, a notificação some sem aviso no Android 8 em diante. */
        val canal = NotificationChannel("saidas", "Saídas do clube", NotificationManager.IMPORTANCE_DEFAULT)
        NotificationManagerCompat.from(this).createNotificationChannel(canal)` : '';
  return `class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)${canal}
        setContent { App() }
    }
}
`;
}

/** Do `api` em diante, o `Dados.kt` perde a lista escrita à mão e ganha a leitura do JSON: Kotlin não deixa a mesma classe em dois arquivos do pacote. */
export const DADOS_DA_REDE = `package ${PACOTE}

import org.json.JSONArray

data class Feriado(val data: String, val nome: String, val dia: String)

fun lerFeriados(corpo: String): List<Feriado> {
    val json = JSONArray(corpo)
    return (0 until json.length()).map { i ->
        val f = json.getJSONObject(i)
        Feriado(f.getString("date"), f.getString("name"), f.getString("weekday"))
    }
}
`;

const ENDERECO = 'https://brasilapi.com.br/api/feriados/v1/2026';

function modelo(e: EtapaDoApp): string {
  if (!ate(e, 'api')) return '';
  const carregar = !ate(e, 'offline')
    ? `    fun carregar() {
        viewModelScope.launch {
            val corpo = withContext(Dispatchers.IO) { URL("${ENDERECO}").readText() }
            lista = lerFeriados(corpo)
            carregando = false
        }
    }`
    : `    fun carregar(prefs: SharedPreferences) {
        carregando = true
        aviso = null
        viewModelScope.launch {
            try {
                val corpo = withContext(Dispatchers.IO) { URL("${ENDERECO}").readText() }
                prefs.edit().putString("feriados", corpo).apply()
                lista = lerFeriados(corpo)
            } catch (e: IOException) {
                val salvos = prefs.getString("feriados", null)
                if (salvos != null) lista = lerFeriados(salvos)
                aviso = if (salvos == null) "Sem conexão. Ligue a internet e tente de novo." else "Sem conexão: mostrando a lista salva."
            }
            carregando = false
        }
    }`;
  const prefs = ate(e, 'offline') ? 'prefs: SharedPreferences' : '';
  return `/** A lista mora aqui, e não na tela: girar destrói a atividade, e o ViewModel atravessa a rotação. */
class Feriados : ViewModel() {
    var lista by mutableStateOf<List<Feriado>>(emptyList())
    var carregando by mutableStateOf(true)
${se(ate(e, 'offline'), '    var aviso by mutableStateOf<String?>(null)\n')}    private var comecou = false

    fun comecar(${prefs}) {
        if (comecou) return
        comecou = true
        carregar(${ate(e, 'offline') ? 'prefs' : ''})
    }

${carregar}
}
`;
}

const MEMORIA = `/** As anotações, guardadas pelo nome do feriado. */
val anotacoes = mutableMapOf<String, String>()
`;

function app(e: EtapaDoApp): string {
  const guarda = ate(e, 'adaptar') ? 'rememberSaveable' : 'remember';
  const lista = ate(e, 'api') ? 'vm.lista' : 'feriados';
  const ctx = ate(e, 'disco') ? '    val prefs = LocalContext.current.getSharedPreferences("saidas", Context.MODE_PRIVATE)\n' : '';
  const carregar = ate(e, 'api') ? `    LaunchedEffect(Unit) { vm.comecar(${ate(e, 'offline') ? 'prefs' : ''}) }\n` : '';
  const largo = ate(e, 'adaptar') ? '    val largo = LocalConfiguration.current.screenWidthDp >= 600\n' : '';
  const rascunho = ate(e, 'adaptar') ? '    var rascunho by rememberSaveable { mutableStateOf("") }\n' : '';
  const abrir = ate(e, 'adaptar')
    ? `{ f ->
        escolhida = f.data
        rascunho = prefs.getString(f.data, "") ?: ""
        tela = "feriado"
    }`
    : '{ f ->\n        escolhida = f.data\n        tela = "feriado"\n    }';
  const listaArgs = [lista, ...(ate(e, 'api') ? ['vm.carregando'] : []), ...(ate(e, 'offline') ? ['vm.aviso', '{ vm.carregar(prefs) }'] : []), 'abrir', 'irPara'].join(', ');
  const painelArgs = (f: string) => ['feriado = ' + f, ...(ate(e, 'adaptar') ? ['texto = rascunho', 'aoMudar = { rascunho = it }'] : [])].join(', ');
  const casos = e === 'comeco'
    ? `    if (tela == "feriado" && feriado != null) {
        Detalhe()
    } else {
        Lista(${listaArgs})
    }`
    : ate(e, 'adaptar')
      ? `    when {
        tela == "anotacoes" -> Anotacoes(${lista})
        tela == "sobre" -> Sobre()
        largo -> Row {
            Box(modifier = Modifier.weight(1f)) { Lista(${listaArgs}) }
            Box(modifier = Modifier.weight(1f)) {
                if (feriado == null) Text("Escolha um feriado na lista.", modifier = Modifier.padding(16.dp))
                else Painel(${painelArgs('feriado')})
            }
        }
        tela == "feriado" && feriado != null -> Detalhe(${painelArgs('feriado')})
        else -> Lista(${listaArgs})
    }`
      : `    when {
        tela == "anotacoes" -> Anotacoes(${ate(e, 'disco') ? lista : ''})
        tela == "sobre" -> Sobre()
        tela == "feriado" && feriado != null -> Detalhe(feriado)
        else -> Lista(${listaArgs})
    }`;
  return `@Composable
fun App(${ate(e, 'api') ? 'vm: Feriados = viewModel()' : ''}) {
${ctx}    var tela by ${guarda} { mutableStateOf("feriados") }
    var escolhida by ${guarda} { mutableStateOf("") }
${rascunho}${carregar}${largo}    val feriado = ${lista}.find { it.data == escolhida }
    val abrir: (Feriado) -> Unit = ${abrir}
    val irPara: (String) -> Unit = { tela = it }
    /* O botão voltar do sistema: em qualquer tela que não seja a lista, volta para ela em vez de fechar o app. */
    BackHandler(enabled = tela != "feriados") { tela = "feriados" }
${casos}
}
`;
}

function listaKt(e: EtapaDoApp): string {
  const params = [
    'feriados: List<Feriado>',
    ...(ate(e, 'api') ? ['carregando: Boolean'] : []),
    ...(ate(e, 'offline') ? ['aviso: String?', 'tentarDeNovo: () -> Unit'] : []),
    'abrir: (Feriado) -> Unit',
    'irPara: (String) -> Unit',
  ].join(', ');
  const acoes = e === 'comeco' ? '' : `,
            actions = {
            TextButton(onClick = { irPara("anotacoes") }) { Text("Anotações") }
            TextButton(onClick = { irPara("sobre") }) { Text("Sobre") }
        }`;
  const itens = `LazyColumn {
                items(feriados) { f ->
                    Column(modifier = Modifier.fillMaxWidth().clickable { abrir(f) }.padding(16.dp)) {
                        Text(f.nome)
                        Text("\${f.dia}, \${f.data}")
                    }
                }
            }`;
  let corpo = `        Column(modifier = Modifier.padding(padding)) {
            ${itens}
        }`;
  if (ate(e, 'api')) {
    corpo = `        if (carregando) {
            Box(modifier = Modifier.fillMaxSize().padding(padding)) { CircularProgressIndicator() }
        } else {
            Column(modifier = Modifier.padding(padding)) {
${se(ate(e, 'offline'), `                if (aviso != null) {
                    Text(aviso, modifier = Modifier.padding(16.dp))
                    TextButton(onClick = tentarDeNovo) { Text("Tentar de novo") }
                }
`)}                ${itens.replace(/\n/g, '\n    ')}
            }
        }`;
  }
  return `@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Lista(${params}) {
    Scaffold(topBar = {
        TopAppBar(title = { Text("Feriados de 2026") }${acoes})
    }) { padding ->
${corpo}
    }
}
`;
}

function detalheKt(e: EtapaDoApp): string {
  if (e === 'comeco') {
    return `@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Detalhe() {
    Scaffold(topBar = { TopAppBar(title = { Text("Feriado") }) }) { padding ->
        Text("Aqui vai o feriado tocado.", modifier = Modifier.padding(padding).padding(16.dp))
    }
}
`;
  }
  if (e === 'telas') {
    return `@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Detalhe(feriado: Feriado) {
    Scaffold(topBar = { TopAppBar(title = { Text(feriado.nome) }) }) { padding ->
        Column(modifier = Modifier.padding(padding).padding(16.dp)) {
            Text(feriado.nome)
            Text("\${feriado.dia}, \${feriado.data}")
        }
    }
}
`;
  }
  const params = ate(e, 'adaptar') ? 'feriado: Feriado, texto: String, aoMudar: (String) -> Unit' : 'feriado: Feriado';
  const args = ate(e, 'adaptar') ? 'feriado, texto, aoMudar' : 'feriado';
  return `@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Detalhe(${params}) {
    Scaffold(topBar = { TopAppBar(title = { Text(feriado.nome) }) }) { padding ->
        Box(modifier = Modifier.padding(padding)) { Painel(${args}) }
    }
}

${painelKt(e)}`;
}

function painelKt(e: EtapaDoApp): string {
  const memoria = e === 'memoria';
  const adaptar = ate(e, 'adaptar');
  const params = adaptar ? 'feriado: Feriado, texto: String, aoMudar: (String) -> Unit' : 'feriado: Feriado';
  const prefs = memoria ? '' : '    val prefs = LocalContext.current.getSharedPreferences("saidas", Context.MODE_PRIVATE)\n';
  const estadoDoTexto = adaptar ? ''
    : memoria
      ? '    var texto by remember(feriado.nome) { mutableStateOf(anotacoes[feriado.nome] ?: "") }\n'
      : '    var texto by remember(feriado.data) { mutableStateOf(prefs.getString(feriado.data, "") ?: "") }\n';
  const mudar = adaptar ? 'aoMudar' : '{ texto = it }';
  const salvar = memoria
    ? `{
            anotacoes[feriado.nome] = texto
            aviso = "Anotação salva."
        }`
    : `{
            if (texto.isBlank()) prefs.edit().remove(feriado.data).apply()
            else prefs.edit().putString(feriado.data, texto).apply()
            aviso = "Anotação salva."
        }`;
  const pedir = !ate(e, 'aviso') ? '' : `    val contexto = LocalContext.current
    val pedir = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { pode ->
        if (pode) {
            val notificacao = NotificationCompat.Builder(contexto, "saidas")
                .setSmallIcon(R.drawable.ic_dialog_info)
                .setContentTitle("Saída no feriado")
                .setContentText("\${feriado.nome}: $texto")
                .build()
            NotificationManagerCompat.from(contexto).notify(1, notificacao)
            aviso = "Aviso marcado."
        } else {
            aviso = "Sem permissão para avisar. Dá para ligar nos ajustes do celular."
        }
    }
`;
  const botoes = ate(e, 'aviso')
    ? `        Row {
            Button(onClick = ${salvar.replace(/\n {8}/g, '\n            ')}) { Text("Salvar") }
            TextButton(onClick = { pedir.launch(Manifest.permission.POST_NOTIFICATIONS) }) { Text("Avisar") }
        }`
    : `        Button(onClick = ${salvar}) { Text("Salvar") }`;
  return `@Composable
fun Painel(${params}) {
${prefs}${estadoDoTexto}    var aviso by remember(feriado.data) { mutableStateOf("") }
${pedir}    Column(modifier = Modifier.padding(16.dp)) {
        Text(feriado.nome)
        Text("\${feriado.dia}, \${feriado.data}")
        OutlinedTextField(value = texto, onValueChange = ${mudar}, label = { Text("Anotação") })
${botoes}
        Text(aviso)
    }
}
`;
}

function anotacoesKt(e: EtapaDoApp): string {
  const topo = `@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Anotacoes(${e === 'telas' || e === 'memoria' ? '' : 'feriados: List<Feriado>'}) {
`;
  if (e === 'telas') {
    return `${topo}    Scaffold(topBar = { TopAppBar(title = { Text("Anotações") }) }) { padding ->
        Text("Nenhuma anotação ainda.", modifier = Modifier.padding(padding).padding(16.dp))
    }
}
`;
  }
  if (e === 'memoria') {
    return `${topo}    Scaffold(topBar = { TopAppBar(title = { Text("Anotações") }) }) { padding ->
        Column(modifier = Modifier.padding(padding).padding(16.dp)) {
            if (anotacoes.isEmpty()) Text("Nenhuma anotação ainda.")
            for (nome in anotacoes.keys) {
                Text(nome)
                Text(anotacoes[nome] ?: "")
            }
        }
    }
}
`;
  }
  return `${topo}    val prefs = LocalContext.current.getSharedPreferences("saidas", Context.MODE_PRIVATE)
    val anotados = feriados.filter { prefs.contains(it.data) }
    Scaffold(topBar = { TopAppBar(title = { Text("Anotações") }) }) { padding ->
        Column(modifier = Modifier.padding(padding).padding(16.dp)) {
            if (anotados.isEmpty()) Text("Nenhuma anotação ainda.")
            for (f in anotados) {
                Text(f.nome)
                Text(prefs.getString(f.data, "") ?: "")
            }
        }
    }
}
`;
}

const SOBRE = `@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Sobre() {
    Scaffold(topBar = { TopAppBar(title = { Text("Sobre") }) }) { padding ->
        Text(
            "Saídas do clube 1.0. Os feriados vêm da BrasilAPI; as anotações ficam só neste celular.",
            modifier = Modifier.padding(padding).padding(16.dp),
        )
    }
}
`;

/** O `MainActivity.kt` de uma etapa. */
export function atividadeDaEtapa(e: EtapaDoApp): string {
  return [
    `package ${PACOTE}`,
    importacoes(e),
    atividade(e),
    modelo(e),
    e === 'memoria' ? MEMORIA : '',
    app(e),
    listaKt(e),
    detalheKt(e),
    e === 'comeco' ? '' : anotacoesKt(e),
    e === 'comeco' ? '' : SOBRE,
  ].filter(Boolean).join('\n');
}

const permissoesDaEtapa = (e: EtapaDoApp) => [
  ...(ate(e, 'api') ? ['android.permission.INTERNET'] : []),
  ...(ate(e, 'aviso') ? ['android.permission.POST_NOTIFICATIONS'] : []),
];

/** O projeto do Android Studio de uma etapa. */
export function projetoAndroidDaEtapa(e: EtapaDoApp): Record<string, string> {
  return {
    [MANIFESTO]: manifestoDoApp('Saídas', permissoesDaEtapa(e)),
    [GRADLE]: gradleDoApp(PACOTE),
    [ATIVIDADE]: atividadeDaEtapa(e),
    [DADOS]: ate(e, 'api') ? DADOS_DA_REDE : dadosEmKotlin(2026),
  };
}
