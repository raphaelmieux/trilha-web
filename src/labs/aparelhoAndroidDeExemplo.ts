/*
  Os programas que conferem o aparelho do Android — as corrotinas, a rede, o
  JSON, a notificação e a largura da tela. Moram fora do teste porque duas
  travas os leem: a do simulador (`appAndroid.test.ts`) e a do Compose de
  verdade (`androidDeVerdade.test.ts`), e duas cópias divergiriam no
  primeiro ajuste. Cada um é o `MainActivity.kt` inteiro, com os `import`.
*/

const ATIVIDADE = `class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Tela() }
    }
}`;

/** O `LaunchedEffect` que busca na rede fora da thread da tela, e o `catch` de quando ela falta. */
export const ESTADOS_ANDROID = `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import java.io.IOException
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray

${ATIVIDADE}

@Composable
fun Tela() {
    var texto by remember { mutableStateOf("Carregando…") }
    LaunchedEffect(Unit) {
        texto = try {
            val corpo = withContext(Dispatchers.IO) {
                URL("https://brasilapi.com.br/api/ibge/uf/v1").readText()
            }
            val estados = JSONArray(corpo)
            "\${estados.length()} estados, o primeiro é \${estados.getJSONObject(0).getString("sigla")}"
        } catch (e: IOException) {
            "Sem conexão"
        }
    }
    Text(texto)
}
`;

/** A rede chamada direto no clique: compila, e o Android derruba o app. */
export const REDE_NA_TELA_ANDROID = `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import java.net.URL

${ATIVIDADE}

@Composable
fun Tela() {
    var texto by remember { mutableStateOf("") }
    Button(onClick = { texto = URL("https://brasilapi.com.br/api/ibge/uf/v1").readText() }) {
        Text("Buscar")
    }
    Text(texto)
}
`;

/** O clique que lança uma corrotina e espera sem congelar a tela. */
export const ESPERA_ANDROID = `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

${ATIVIDADE}

@Composable
fun Tela() {
    val escopo = rememberCoroutineScope()
    var texto by remember { mutableStateOf("Parado") }
    Button(onClick = {
        escopo.launch {
            texto = "Esperando"
            delay(1000)
            texto = "Pronto"
        }
    }) {
        Text(texto)
    }
}
`;

/** A notificação: o canal criado ao abrir, a licença pedida no clique, e o ícone pequeno. */
export const LEMBRETE_ANDROID = `package br.clube.app

import android.Manifest
import android.R
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val canal = NotificationChannel("avisos", "Avisos do clube", NotificationManager.IMPORTANCE_DEFAULT)
        NotificationManagerCompat.from(this).createNotificationChannel(canal)
        setContent { Tela() }
    }
}

@Composable
fun Tela() {
    val contexto = LocalContext.current
    var aviso by remember { mutableStateOf("") }
    val pedir = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok) {
            val notificacao = NotificationCompat.Builder(contexto, "avisos")
                .setSmallIcon(R.drawable.ic_dialog_info)
                .setContentTitle("Reunião")
                .setContentText("Sábado, 9h")
                .build()
            NotificationManagerCompat.from(contexto).notify(1, notificacao)
            aviso = "Avisado"
        } else {
            aviso = "Sem licença"
        }
    }
    Column {
        Text(aviso)
        Button(onClick = { pedir.launch(Manifest.permission.POST_NOTIFICATIONS) }) {
            Text("Lembrar")
        }
    }
}
`;

/** A largura da tela em dp: de 600 para cima é tablet, e a tela muda de arranjo. */
export const ARRANJO_ANDROID = `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalConfiguration

${ATIVIDADE}

@Composable
fun Tela() {
    val largura = LocalConfiguration.current.screenWidthDp
    if (largura >= 600) {
        Text("Duas colunas")
    } else {
        Text("Uma coluna")
    }
}
`;
