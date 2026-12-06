import { describe, it, expect } from 'vitest';
import { AppAndroid, compilarAndroid, MANIFESTO, GRADLE, lerManifesto, type ProjetoAndroid } from './appAndroid';
import { problemasDaBiblioteca } from './kotlinAnalisador';
import { BIBLIOTECAS_ANDROID } from './bibliotecasAndroid';
import { bibliotecasDoKotlin } from './kotlinSimulado';
import type { NoDeTela } from './appFlutter';
import { ESTADOS_ANDROID, REDE_NA_TELA_ANDROID, ESPERA_ANDROID, LEMBRETE_ANDROID, ARRANJO_ANDROID } from './aparelhoAndroidDeExemplo';

/*
  O hospedeiro do Android: o que o Android e o Compose fazem por baixo,
  conferido.

  As metas da CC-MB003 dependem dele, e ele erra calado de um jeito que só a
  tela mostraria — o `remember` que sobrevive à rotação, o `ViewModel` que
  sobrevive à morte do processo, o estado da lista que fica com a posição e
  não com o item. Cada caso aqui é uma das decisões escritas no começo de
  `appAndroid.ts`.
*/

const manifesto = (permissoes: string[] = [], atividade = '.MainActivity') => `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
${permissoes.map(p => `    <uses-permission android:name="${p}" />`).join('\n')}
    <application android:label="Clube">
        <activity android:name="${atividade}" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

const GRADLE_PADRAO = `android {
    namespace = "br.clube.app"
    defaultConfig {
        applicationId = "br.clube.app"
        minSdk = 24
    }
}`;

const CAMINHO = 'app/src/main/java/br/clube/app/MainActivity.kt';

const projeto = (corpo: string, permissoes: string[] = []): ProjetoAndroid => ({
  [MANIFESTO]: manifesto(permissoes), [GRADLE]: GRADLE_PADRAO, [CAMINHO]: CABECALHO + corpo,
});

const CABECALHO = `package br.clube.app

import android.Manifest
import android.content.Context
import android.graphics.Bitmap
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel
`;

const ATIVIDADE = `
class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContent { Tela() }
  }
}
`;

const linhaDe = (a: AppAndroid, trecho: string) => a.projeto[CAMINHO].split('\n').findIndex(l => l.includes(trecho)) + 1;
const erros = (a: AppAndroid) => a.logcat.filter(l => l.nivel === 'E').map(l => l.texto);
const tocar = (a: AppAndroid, rotulo: string) => {
  const id = a.acharTocavel(rotulo);
  expect(id, `nada tocável com "${rotulo}"`).toBeTruthy();
  a.tocar(id!);
};
const marcas = (a: AppAndroid) => {
  const r: string[] = [];
  const andar = (n: NoDeTela | null | undefined) => {
    if (!n) return;
    if (n.tipo === 'Checkbox') r.push(n.props.marcado ? 'X' : '_');
    for (const f of Object.values(n.filhos)) (Array.isArray(f) ? f : [f]).forEach(andar);
  };
  andar(a.arvore());
  return r.join('');
};

describe('a biblioteca do Android', () => {
  it('é lida sem problema nenhum pelo analisador', () => {
    const libs = bibliotecasDoKotlin(BIBLIOTECAS_ANDROID);
    expect(libs.length).toBeGreaterThan(20);
    expect(problemasDaBiblioteca(libs)).toEqual([]);
  });
});

describe('o manifesto', () => {
  it('acha a atividade de entrada, o rótulo e as permissões', () => {
    const m = lerManifesto(manifesto(['android.permission.CAMERA']));
    expect(m).toEqual({ rotulo: 'Clube', atividade: '.MainActivity', permissoes: ['android.permission.CAMERA'], erro: null });
  });

  it('recusa a tag sem fechar, como o build recusaria', () => {
    expect(lerManifesto(manifesto().replace('</application>', '')).erro).toMatch(/malformado/);
  });

  it('sem a atividade de entrada, o app não tem o que abrir', () => {
    const p = projeto(ATIVIDADE + '@Composable fun Tela() { Text("oi") }');
    p[MANIFESTO] = p[MANIFESTO].replace('android.intent.category.LAUNCHER', 'android.intent.category.DEFAULT');
    const a = new AppAndroid(p);
    a.abrir();
    expect(a.estado).toBe('travou');
  });
});

describe('o ciclo de vida', () => {
  const CONTADORES = ATIVIDADE + `
class Placar : ViewModel() {
  var pontos by mutableStateOf(0)
  override fun onCleared() { Log.d("Placar", "onCleared") }
}
@Composable
fun Tela(placar: Placar = viewModel()) {
  var lembrado by remember { mutableStateOf(0) }
  var salvo by rememberSaveable { mutableStateOf(0) }
  Column {
    Text("remember: $lembrado")
    Text("rememberSaveable: $salvo")
    Text("ViewModel: \${placar.pontos}")
    Button(onClick = { lembrado++; salvo++; placar.pontos++ }) { Text("Somar") }
  }
}`;

  it('abre com onCreate, onStart e onResume, nessa ordem', () => {
    const a = new AppAndroid(projeto(CONTADORES));
    a.abrir();
    expect(a.ciclo.map(c => c.evento)).toEqual(['onCreate', 'onStart', 'onResume']);
  });

  it('girar destrói a atividade: o remember some, o rememberSaveable e o ViewModel ficam', () => {
    const a = new AppAndroid(projeto(CONTADORES));
    a.abrir();
    tocar(a, 'Somar'); tocar(a, 'Somar');
    a.girar();
    expect(a.textos().slice(0, 3)).toEqual(['remember: 0', 'rememberSaveable: 2', 'ViewModel: 2']);
    expect(a.ciclo.map(c => c.evento).slice(3)).toEqual(['onPause', 'onStop', 'onDestroy', 'onCreate', 'onStart', 'onResume']);
    expect(a.instancia).toBe(2);
  });

  it('o processo morto em segundo plano: o ViewModel some, o rememberSaveable volta pelo pacote', () => {
    const a = new AppAndroid(projeto(CONTADORES));
    a.abrir();
    tocar(a, 'Somar');
    a.inicio();
    a.encerrarProcesso();
    a.abrir();
    expect(a.textos().slice(0, 3)).toEqual(['remember: 0', 'rememberSaveable: 1', 'ViewModel: 0']);
  });

  it('voltar e reabrir do segundo plano não destrói nada', () => {
    const a = new AppAndroid(projeto(CONTADORES));
    a.abrir();
    tocar(a, 'Somar');
    a.inicio();
    a.abrir();
    expect(a.textos().slice(0, 3)).toEqual(['remember: 1', 'rememberSaveable: 1', 'ViewModel: 1']);
    expect(a.ciclo.map(c => c.evento).slice(3)).toEqual(['onPause', 'onStop', 'onRestart', 'onStart', 'onResume']);
  });

  it('fechar descarta tudo e limpa o ViewModel', () => {
    const a = new AppAndroid(projeto(CONTADORES));
    a.abrir();
    tocar(a, 'Somar');
    a.voltar();
    expect(a.estado).toBe('fechado');
    a.abrir();
    expect(a.textos().slice(0, 3)).toEqual(['remember: 0', 'rememberSaveable: 0', 'ViewModel: 0']);
    expect(a.logcat.some(l => l.tag === 'Placar' && l.texto === 'onCleared')).toBe(true);
  });

  it('esquecer o super.onCreate derruba o app', () => {
    const a = new AppAndroid(projeto(`
class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    setContent { Text("oi") }
  }
}`));
    a.abrir();
    expect(a.estado).toBe('travou');
    expect(erros(a).join('\n')).toContain('SuperNotCalledException');
  });

  it('o rememberSaveable de uma classe própria derruba o app na hora de salvar', () => {
    const a = new AppAndroid(projeto(ATIVIDADE + `
data class Ficha(val nome: String)
@Composable
fun Tela() {
  var f by rememberSaveable { mutableStateOf(Ficha("Ana")) }
  Text(f.nome)
}`));
    a.abrir();
    expect(a.estado).toBe('aberto');
    a.girar();
    expect(a.estado).toBe('travou');
    expect(erros(a).join('\n')).toContain('cannot be saved using the current SaveableStateRegistry');
  });
});

describe('a composição', () => {
  it('mudar uma variável comum não redesenha nada', () => {
    const a = new AppAndroid(projeto(ATIVIDADE + `
@Composable
fun Tela() {
  var toques = 0
  Column {
    Text("Toques: $toques")
    Button(onClick = { toques++ }) { Text("Tocar") }
  }
}`));
    a.abrir();
    tocar(a, 'Tocar');
    expect(a.textos()[0]).toBe('Toques: 0');
  });

  const LISTA = (chave: string) => ATIVIDADE + `
data class Item(val id: Int, val nome: String)
@Composable
fun Tela() {
  val itens = remember { mutableStateListOf(Item(1, "Ana"), Item(2, "Bia"), Item(3, "Caio")) }
  Column {
    Button(onClick = { itens.removeAt(0) }) { Text("Tirar") }
    LazyColumn {
      items(itens${chave}) { item ->
        var marcado by remember { mutableStateOf(false) }
        Row {
          Checkbox(checked = marcado, onCheckedChange = { marcado = it })
          Text(item.nome)
        }
      }
    }
  }
}`;

  it('com a chave, a marca fica com o item quando a lista muda', () => {
    const a = new AppAndroid(projeto(LISTA(', key = { it.id }')));
    a.abrir();
    a.tocar(a.tocaveis().filter(t => t.tipo === 'Checkbox')[1].id);
    expect(marcas(a)).toBe('_X_');
    tocar(a, 'Tirar');
    expect(marcas(a)).toBe('X_');
  });

  it('sem a chave, a marca fica com a posição e pula para o vizinho', () => {
    const a = new AppAndroid(projeto(LISTA('')));
    a.abrir();
    a.tocar(a.tocaveis().filter(t => t.tipo === 'Checkbox')[1].id);
    tocar(a, 'Tirar');
    expect(marcas(a)).toBe('_X');
  });

  it('o efeito com descarte roda ao entrar e ao sair', () => {
    const a = new AppAndroid(projeto(ATIVIDADE + `
@Composable
fun Tela() {
  DisposableEffect(Unit) {
    Log.d("Efeito", "entrou")
    onDispose { Log.d("Efeito", "saiu") }
  }
  Text("oi")
}`));
    a.abrir();
    a.girar();
    expect(a.logcat.filter(l => l.tag === 'Efeito').map(l => l.texto)).toEqual(['entrou', 'saiu', 'entrou']);
  });

  it('Composable dentro do let e do forEach compila, como no Kotlin', () => {
    const a = new AppAndroid(projeto(ATIVIDADE + `
@Composable
fun Tela() {
  val nome: String? = "Ana"
  Column {
    nome?.let { Text(it) }
    listOf("Bia", "Caio").forEach { Text(it) }
  }
}`));
    expect(a.erroDeCompilacao).toBeNull();
    a.abrir();
    expect(a.textos()).toEqual(['Ana', 'Bia', 'Caio']);
  });

  it('Composable chamado fora de um Composable não compila', () => {
    const a = new AppAndroid(projeto(`
class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    Text("fora")
  }
}`));
    expect(a.erroDeCompilacao).toContain('@Composable invocations can only happen from the context of a @Composable function');
  });
});

describe('as permissões e a câmera', () => {
  const FOTO = ATIVIDADE + `
@Composable
fun Tela() {
  var foto by remember { mutableStateOf<Bitmap?>(null) }
  var aviso by remember { mutableStateOf("") }
  val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicturePreview()) { foto = it }
  val pedir = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
    if (ok) camera.launch(null) else aviso = "Sem permissão"
  }
  Column {
    Text(aviso)
    Button(onClick = { pedir.launch(Manifest.permission.CAMERA) }) { Text("Foto") }
    Button(onClick = { camera.launch(null) }) { Text("Direto") }
    foto?.let { Image(bitmap = it.asImageBitmap(), contentDescription = "Foto") }
  }
}`;

  it('pede, recebe e mostra a foto', () => {
    const a = new AppAndroid(projeto(FOTO, ['android.permission.CAMERA']));
    a.abrir();
    tocar(a, 'Foto');
    expect(a.dialogo?.k).toBe('permissao');
    expect(a.textos()).toContain('Permitir que o app Clube tire fotos e grave vídeos?');
    a.responderPermissao('durante');
    expect(a.dialogo?.k).toBe('camera');
    a.tirarFoto();
    expect(a.temImagem()).toBe(true);
  });

  it('a segunda recusa vira permanente, e a caixa não aparece mais', () => {
    const a = new AppAndroid(projeto(FOTO, ['android.permission.CAMERA']));
    a.abrir();
    tocar(a, 'Foto');
    a.responderPermissao('negar');
    expect(a.textos()[0]).toBe('Sem permissão');
    expect(a.estadoDaPermissao('android.permission.CAMERA')).toBe('negada');
    tocar(a, 'Foto');
    a.responderPermissao('negar');
    expect(a.estadoDaPermissao('android.permission.CAMERA')).toBe('negadaSempre');
    tocar(a, 'Foto');
    expect(a.dialogo).toBeNull();
  });

  it('sem a linha no manifesto, o Android nem pergunta', () => {
    const a = new AppAndroid(projeto(FOTO));
    a.abrir();
    tocar(a, 'Foto');
    expect(a.dialogo).toBeNull();
    expect(a.textos()[0]).toBe('Sem permissão');
  });

  it('câmera aberta com a permissão declarada e não concedida derruba o app', () => {
    const a = new AppAndroid(projeto(FOTO, ['android.permission.CAMERA']));
    a.abrir();
    tocar(a, 'Direto');
    expect(a.estado).toBe('travou');
    expect(erros(a).join('\n')).toMatch(/java\.lang\.SecurityException[\s\S]*at br\.clube\.app\.MainActivityKt\(MainActivity\.kt:\d+\)/);
  });

  it('"apenas esta vez" vale até o processo morrer', () => {
    const a = new AppAndroid(projeto(FOTO, ['android.permission.CAMERA']));
    a.abrir();
    tocar(a, 'Foto');
    a.responderPermissao('umaVez');
    a.cancelarCamera();
    expect(a.estadoDaPermissao('android.permission.CAMERA')).toBe('umaVez');
    a.inicio();
    a.encerrarProcesso();
    expect(a.estadoDaPermissao('android.permission.CAMERA')).toBe('nunca');
  });

  it('revogar nas configurações mata o processo', () => {
    const a = new AppAndroid(projeto(FOTO, ['android.permission.CAMERA']));
    a.abrir();
    tocar(a, 'Foto');
    a.responderPermissao('durante');
    a.cancelarCamera();
    a.mudarPermissao('android.permission.CAMERA', 'nunca');
    expect(a.estado).toBe('processoMorto');
  });
});

describe('o sensor e o disco', () => {
  const SENSOR = (desregistra: boolean) => `
class MainActivity : ComponentActivity(), SensorEventListener {
  private lateinit var sm: SensorManager
  private var luz by mutableStateOf(0f)
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    sm = getSystemService(SENSOR_SERVICE) as SensorManager
    setContent { Text("Luz: $luz") }
  }
  override fun onResume() {
    super.onResume()
    sm.registerListener(this, sm.getDefaultSensor(Sensor.TYPE_LIGHT), SensorManager.SENSOR_DELAY_UI)
  }
  override fun onPause() {
    super.onPause()
    ${desregistra ? 'sm.unregisterListener(this)' : ''}
  }
  override fun onSensorChanged(event: SensorEvent?) {
    luz = event?.values?.get(0) ?: 0f
  }
  override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}`;

  it('a leitura chega logo depois de registrar, e acompanha o emulador', () => {
    const a = new AppAndroid(projeto(SENSOR(true)), { luz: 120 });
    a.abrir();
    expect(a.textos()).toEqual(['Luz: 120.0']);
    a.mudarLuz(800);
    expect(a.textos()).toEqual(['Luz: 800.0']);
  });

  it('quem desregistra no onPause fica com um ouvinte só depois de girar', () => {
    const a = new AppAndroid(projeto(SENSOR(true)));
    a.abrir();
    a.girar();
    expect(a.ouvintesRegistrados).toBe(1);
  });

  it('quem esquece de desregistrar acumula ouvintes de atividades mortas', () => {
    const a = new AppAndroid(projeto(SENSOR(false)));
    a.abrir();
    a.girar(); a.girar();
    expect(a.ouvintesRegistrados).toBe(3);
    a.mudarLuz(500);
    expect(a.leiturasPerdidas).toBe(2);
  });

  it('as preferências sobrevivem a fechar o app', () => {
    const a = new AppAndroid(projeto(ATIVIDADE + `
@Composable
fun Tela() {
  val prefs = LocalContext.current.getSharedPreferences("clube", Context.MODE_PRIVATE)
  var n by remember { mutableStateOf(prefs.getInt("n", 0)) }
  Button(onClick = { n++; prefs.edit().putInt("n", n).apply() }) { Text("Toques: $n") }
}`));
    a.abrir();
    tocar(a, 'Toques'); tocar(a, 'Toques');
    a.fecharApp();
    a.abrir();
    expect(a.textos()).toEqual(['Toques: 2']);
  });
});

describe('as exceções', () => {
  it('uma exceção no clique derruba o processo, com a linha certa', () => {
    const a = new AppAndroid(projeto(ATIVIDADE + `
@Composable
fun Tela() {
  Button(onClick = { error("quebrou") }) { Text("Quebrar") }
}`));
    a.abrir();
    tocar(a, 'Quebrar');
    expect(a.estado).toBe('travou');
    expect(a.dialogo).toEqual({ k: 'parou', texto: 'Clube parou' });
    expect(erros(a)).toEqual([
      'FATAL EXCEPTION: main', 'Process: br.clube.app, PID: 4242',
      'java.lang.IllegalStateException: quebrou', `\tat br.clube.app.MainActivityKt(MainActivity.kt:${linhaDe(a, 'error("quebrou")')})`,
    ]);
    a.fecharAviso();
    expect(a.estado).toBe('fechado');
  });
});

/*
  O que a CC-MB005 pede do aparelho: a corrotina que espera sem congelar a
  tela, a rede que pode faltar e que não se chama da thread da tela, a
  notificação com canal e licença, e o tablet que é mais largo.
*/
describe('o aparelho do Android', () => {
  const comPermissoes = (kt: string, permissoes: string[] = []): ProjetoAndroid => ({
    [MANIFESTO]: manifesto(permissoes), [GRADLE]: GRADLE_PADRAO, [CAMINHO]: kt,
  });
  const abrir = (kt: string, opcoes: ConstructorParameters<typeof AppAndroid>[1] = {}, permissoes: string[] = []) => {
    const app = new AppAndroid(comPermissoes(kt, permissoes), opcoes);
    expect(app.erroDeCompilacao).toBeNull();
    app.abrir();
    return app;
  };

  it('o LaunchedEffect busca fora da thread da tela, e a resposta leva um tempo', () => {
    const app = abrir(ESTADOS_ANDROID);
    expect(app.textos()).toContain('Carregando…');
    app.passarTempo(2000);
    expect(app.textos()).toContain('27 estados, o primeiro é RO');
  });

  it('sem rede, o UnknownHostException cai no catch de IOException', () => {
    const app = abrir(ESTADOS_ANDROID, { rede: false });
    app.passarTempo(2000);
    expect(app.textos()).toContain('Sem conexão');
  });

  it('a rede chamada no clique derruba o app com NetworkOnMainThreadException', () => {
    const app = abrir(REDE_NA_TELA_ANDROID);
    tocar(app, 'Buscar');
    expect(app.estado).toBe('travou');
    expect(app.logcat.map(l => l.texto).join('\n')).toContain('android.os.NetworkOnMainThreadException');
  });

  it('o clique lança uma corrotina, e o delay espera sem congelar', () => {
    const app = abrir(ESPERA_ANDROID);
    tocar(app, 'Parado');
    expect(app.textos()).toContain('Esperando');
    app.passarTempo(999);
    expect(app.textos()).toContain('Esperando');
    app.passarTempo(1);
    expect(app.textos()).toContain('Pronto');
  });

  it('girar cancela a corrotina do LaunchedEffect e a começa de novo', () => {
    const app = abrir(ESTADOS_ANDROID);
    app.passarTempo(300);
    app.girar();
    expect(app.textos()).toContain('Carregando…');
    app.passarTempo(2000);
    expect(app.textos()).toContain('27 estados, o primeiro é RO');
  });

  it('a notificação pede licença, usa o canal, e aparece em faixa', () => {
    const app = abrir(LEMBRETE_ANDROID, {}, ['android.permission.POST_NOTIFICATIONS']);
    tocar(app, 'Lembrar');
    expect(app.dialogo?.k).toBe('permissao');
    app.responderPermissao('durante');
    expect(app.textos()).toContain('Avisado');
    expect(app.faixas.map(n => n.titulo)).toEqual(['Reunião']);
  });

  it('sem a linha no manifesto, a licença volta não e nada aparece', () => {
    const app = abrir(LEMBRETE_ANDROID);
    tocar(app, 'Lembrar');
    expect(app.textos()).toContain('Sem licença');
    expect(app.notificacoes).toEqual([]);
  });

  it('o tablet é largo o bastante para duas colunas, e o celular deitado também', () => {
    expect(abrir(ARRANJO_ANDROID).textos()).toContain('Uma coluna');
    expect(abrir(ARRANJO_ANDROID, { aparelho: 'tablet' }).textos()).toContain('Duas colunas');
    const deitado = abrir(ARRANJO_ANDROID);
    deitado.girar();
    expect(deitado.textos()).toContain('Duas colunas');
  });

  it('o BackHandler ligado troca de tela em vez de fechar o app, e sem ele o voltar fecha', () => {
    const fonte = `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Tela() }
    }
}

@Composable
fun Tela() {
    var tela by remember { mutableStateOf("lista") }
    BackHandler(enabled = tela != "lista") { tela = "lista" }
    if (tela == "lista") Button(onClick = { tela = "detalhe" }) { Text("Abrir") } else Text("Detalhe")
}
`;
    const app = new AppAndroid({ [MANIFESTO]: manifesto(), [GRADLE]: GRADLE_PADRAO, [CAMINHO]: fonte });
    app.abrir();
    app.tocar(app.acharTocavel('Abrir')!);
    expect(app.textos()).toContain('Detalhe');
    app.voltar();
    expect(app.estado).toBe('aberto');
    expect(app.textos()).toContain('Abrir');
    app.voltar();
    expect(app.estado).toBe('fechado');
  });

  it('o weight vale dentro da Row sem import, e o import dele não existe', () => {
    const comImport = (linha: string) => `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
${linha}
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Tela() }
    }
}

@Composable
fun Tela() {
    Row {
        Text("Lista", modifier = Modifier.weight(1f))
        Text("Feriado", modifier = Modifier.weight(1f))
    }
}
`;
    const projetoCom = (linha: string) => ({ [MANIFESTO]: manifesto(), [GRADLE]: GRADLE_PADRAO, [CAMINHO]: comImport(linha) });
    expect(compilarAndroid(projetoCom('')).erro).toBeNull();
    expect(compilarAndroid(projetoCom('import androidx.compose.foundation.layout.weight\n')).erro).toMatch(/unresolved reference 'weight'/);
  });
});
