import { MANIFESTO } from './appAndroid';
import {
  ATIVIDADE, PACOTE, PRINCIPAL_DO_CONSOLE, LICOES_DA_CC_MB003, AFIRMACOES, manifestoDoApp, projetoDoAssistente,
  type ContextoDoAndroid, type LicaoDaCcMb003, type Classificacao,
} from './metasDaCcMb003';

/**
 * As soluções de referência da CC-MB003.
 *
 * Moram fora do teste pelo motivo da CC-MB002: duas travas as usam — a que
 * confere as metas pelo motor e a que clica —, e o CI compila as de Android
 * num projeto do Gradle de verdade e roda a de console no `kotlinc`.
 * Escritas duas vezes, divergiriam no primeiro ajuste.
 */

const CONSOLE = `data class Unidade(val nome: String, val pontos: Int)

fun main() {
    val unidades = listOf(
        Unidade("Águia", 120),
        Unidade("Falcão", 95),
        Unidade("Tucano", 110),
    )
    var total = 0
    for (u in unidades) {
        val medalha = when {
            u.pontos >= 110 -> "Ouro"
            u.pontos >= 100 -> "Prata"
            else -> "Bronze"
        }
        println("\${u.nome}: \${u.pontos} pts ($medalha)")
        total = total + u.pontos
    }
    println("Total: $total")
    val procurado = readlnOrNull()
    val achada = unidades.find { it.nome == procurado }
    println(achada?.let { "\${it.nome} tem \${it.pontos} pontos" } ?: "Unidade não encontrada")
}
`;

const PROJETO = `package ${PACOTE}

import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Log.d("Clube", "Atividade criada")
        setContent {
            Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                Greeting(
                    name = "desbravador",
                    modifier = Modifier.padding(innerPadding)
                )
            }
        }
    }
}

@Composable
fun Greeting(name: String, modifier: Modifier = Modifier) {
    Text(
        text = "Olá, $name!",
        modifier = modifier
    )
}
`;

const INTERFACE = `package ${PACOTE}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Quadro() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Quadro() {
    var busca by remember { mutableStateOf("") }
    Scaffold(topBar = { TopAppBar(title = { Text("Unidades") }) }) { padding ->
        Column(modifier = Modifier.padding(padding)) {
            OutlinedTextField(
                value = busca,
                onValueChange = { busca = it },
                label = { Text("Buscar") },
                modifier = Modifier.fillMaxWidth().padding(8.dp)
            )
            LazyColumn {
                items(unidades.filter { it.nome.startsWith(busca, ignoreCase = true) }) { u ->
                    Card(modifier = Modifier.fillMaxWidth().padding(8.dp)) {
                        Column(modifier = Modifier.padding(16.dp)) {
                            Text(u.nome)
                            Text("\${u.pontos} pts")
                        }
                    }
                }
            }
        }
    }
}
`;

const ESTADO = `package ${PACOTE}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.toMutableStateList

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Chamada() }
    }
}

@Composable
fun Chamada() {
    val lista = remember { membros.toMutableStateList() }
    val marcados = remember { mutableStateListOf<String>() }
    Column {
        Text("Presentes: \${marcados.size}")
        Button(onClick = { marcados.clear() }) { Text("Limpar") }
        LazyColumn {
            items(lista, key = { it }) { nome ->
                Row {
                    Checkbox(checked = nome in marcados, onCheckedChange = { marcar ->
                        if (marcar) marcados.add(nome) else marcados.remove(nome)
                    })
                    Text(nome)
                    TextButton(onClick = {
                        lista.remove(nome)
                        marcados.remove(nome)
                    }) { Text("Saiu") }
                }
            }
        }
    }
}
`;

const CICLO = `package ${PACOTE}

import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel

class Inscricoes : ViewModel() {
    val nomes = mutableStateListOf<String>()
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Log.d("Ciclo", "onCreate")
        setContent { Inscricao() }
    }

    override fun onStart() {
        super.onStart()
        Log.d("Ciclo", "onStart")
    }

    override fun onResume() {
        super.onResume()
        Log.d("Ciclo", "onResume")
    }

    override fun onPause() {
        super.onPause()
        Log.d("Ciclo", "onPause")
    }

    override fun onStop() {
        super.onStop()
        Log.d("Ciclo", "onStop")
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d("Ciclo", "onDestroy")
    }
}

@Composable
fun Inscricao(vm: Inscricoes = viewModel()) {
    var nome by rememberSaveable { mutableStateOf("") }
    Column {
        OutlinedTextField(value = nome, onValueChange = { nome = it }, label = { Text("Nome") })
        Button(onClick = { vm.nomes.add(nome); nome = "" }) { Text("Inscrever") }
        Text("Inscritos: \${vm.nomes.size}")
        for (i in vm.nomes) Text(i)
    }
}
`;

const PERMISSAO = `package ${PACOTE}

import android.Manifest
import android.app.Activity
import android.graphics.Bitmap
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.ActivityCompat

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Ficha() }
    }
}

@Composable
fun Ficha() {
    val atividade = LocalContext.current as Activity
    var foto by remember { mutableStateOf<Bitmap?>(null) }
    var aviso by remember { mutableStateOf("") }
    var explicar by remember { mutableStateOf(false) }
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicturePreview()) { foto = it }
    val pedir = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok) {
            aviso = ""
            camera.launch(null)
        } else {
            aviso = "Sem a câmera, a ficha fica sem foto."
        }
    }
    Column {
        Text("Davi Rocha — Unidade Falcão")
        foto?.let { Image(bitmap = it.asImageBitmap(), contentDescription = "Foto da ficha") }
        Button(onClick = {
            if (ActivityCompat.shouldShowRequestPermissionRationale(atividade, Manifest.permission.CAMERA)) {
                explicar = true
            } else {
                pedir.launch(Manifest.permission.CAMERA)
            }
        }) { Text("Tirar foto") }
        Text(aviso)
    }
    if (explicar) {
        AlertDialog(
            onDismissRequest = { explicar = false },
            confirmButton = {
                TextButton(onClick = {
                    explicar = false
                    pedir.launch(Manifest.permission.CAMERA)
                }) { Text("Continuar") }
            },
            title = { Text("A foto da ficha") },
            text = { Text("A câmera só é usada para a foto da ficha, quando você tocar no botão.") }
        )
    }
}
`;

const SENSOR = `package ${PACOTE}

import android.content.SharedPreferences
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

class MainActivity : ComponentActivity(), SensorEventListener {
    private lateinit var sensores: SensorManager
    private lateinit var prefs: SharedPreferences
    private var luz by mutableStateOf(0)
    private var maior by mutableStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sensores = getSystemService(SENSOR_SERVICE) as SensorManager
        prefs = getSharedPreferences("luximetro", MODE_PRIVATE)
        maior = prefs.getInt("maior", 0)
        setContent {
            Column {
                Text("Luz: $luz lx")
                Text(if (luz < 50) "Escuro" else "Claro")
                Text("Maior leitura: $maior lx")
            }
        }
    }

    override fun onResume() {
        super.onResume()
        sensores.registerListener(this, sensores.getDefaultSensor(Sensor.TYPE_LIGHT), SensorManager.SENSOR_DELAY_UI)
    }

    override fun onPause() {
        super.onPause()
        sensores.unregisterListener(this)
    }

    override fun onSensorChanged(event: SensorEvent?) {
        luz = event?.values?.get(0)?.toInt() ?: 0
        if (luz > maior) {
            maior = luz
            prefs.edit().putInt("maior", maior).apply()
        }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}
`;

const FINAL = `package ${PACOTE}

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.toMutableStateList
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Diario() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Diario() {
    val prefs = LocalContext.current.getSharedPreferences("diario", Context.MODE_PRIVATE)
    val anotacoes = remember {
        (prefs.getString("anotacoes", "") ?: "").split("\\n").filter { it.isNotBlank() }.toMutableStateList()
    }
    var texto by remember { mutableStateOf("") }
    Scaffold(topBar = { TopAppBar(title = { Text("Diário") }) }) { padding ->
        Column(modifier = Modifier.padding(padding)) {
            Row {
                OutlinedTextField(value = texto, onValueChange = { texto = it }, label = { Text("Anotação") })
                Button(onClick = {
                    if (texto.isNotBlank()) {
                        anotacoes.add(0, texto)
                        prefs.edit().putString("anotacoes", anotacoes.joinToString("\\n")).apply()
                        texto = ""
                    }
                }) { Text("Anotar") }
            }
            Text(if (anotacoes.size == 1) "1 anotação" else "\${anotacoes.size} anotações")
            LazyColumn {
                items(anotacoes) { a ->
                    Card(modifier = Modifier.fillMaxWidth().padding(8.dp)) {
                        Text(a, modifier = Modifier.padding(16.dp))
                    }
                }
            }
        }
    }
}
`;

const CADERNO: Record<string, Classificacao> = Object.fromEntries(
  AFIRMACOES.map(a => [a.id, a.verdade])
    /* Três de cada, e não as quatro: o requisito pede três. */
    .filter(([id]) => id !== 'v-tamanho' && id !== 'd-prazo'));

/** O contexto de quem fez a lição inteira, do jeito que a referência fez. */
export function contextoDaReferencia(licao: LicaoDaCcMb003): ContextoDoAndroid {
  const def = LICOES_DA_CC_MB003[licao];
  const base: ContextoDoAndroid = {
    arquivos: def.arquivos, emulador: { aparelho: 'Pixel 8', api: 35 }, rodadoNoEmulador: null, assistente: null, caderno: {},
  };
  const comAtividade = (atividade: string, extras: Record<string, string> = {}) => ({ ...def.arquivos, [ATIVIDADE]: atividade, ...extras });
  let arquivos = def.arquivos;
  switch (licao) {
    case 'kotlin': arquivos = { [PRINCIPAL_DO_CONSOLE]: CONSOLE }; break;
    case 'projeto': {
      const assistente = { modelo: 'empty', nome: 'Clube', pacote: PACOTE, minSdk: 24 };
      arquivos = { ...projetoDoAssistente(assistente), [ATIVIDADE]: PROJETO, [MANIFESTO]: manifestoDoApp('Clube Pioneiros') };
      return { ...base, arquivos, assistente, rodadoNoEmulador: JSON.stringify(Object.keys(arquivos).sort().map(k => [k, arquivos[k]])) };
    }
    case 'interface': arquivos = comAtividade(INTERFACE); break;
    case 'estado': arquivos = comAtividade(ESTADO); break;
    case 'ciclo': arquivos = comAtividade(CICLO); break;
    case 'permissao': arquivos = comAtividade(PERMISSAO); break;
    case 'sensor': arquivos = comAtividade(SENSOR); break;
    case 'comparar': return { ...base, caderno: CADERNO };
    case 'final': arquivos = comAtividade(FINAL, { [MANIFESTO]: manifestoDoApp('Diário do Clube') }); break;
  }
  return { ...base, arquivos };
}

/** Os programas de Android das referências, para o CI compilar no Gradle de verdade. */
export const ATIVIDADES_DE_REFERENCIA: Record<string, string> = {
  projeto: PROJETO, interface: INTERFACE, estado: ESTADO, ciclo: CICLO, permissao: PERMISSAO, sensor: SENSOR, final: FINAL,
};
export const CONSOLE_DE_REFERENCIA = CONSOLE;
