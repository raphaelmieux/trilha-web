/**
 * O Android e o Compose da plataforma, escritos em Kotlin.
 *
 * É a decisão de `bibliotecasKotlin.ts` e das bibliotecas do Flutter: as
 * assinaturas moram aqui, em Kotlin, e o analisador as lê como lê o
 * programa — parâmetro esquecido, tipo trocado e chamada `@Composable` fora
 * de lugar saem pela mesma conta que confere o resto. A conta de cada
 * função mora em `appAndroid.ts`, ligada pelo `@N("...")`.
 *
 * Os nomes e os pacotes são os do Android de verdade, porque o `import` que
 * quem estuda escreve é o que o Android Studio escreveria: um pacote errado
 * aqui ensinaria um `import` que não compila no computador do clube. O CI
 * compila as soluções de referência num projeto Android de verdade, e é lá
 * que essa conferência acontece.
 *
 * Simplificações declaradas, todas no sentido de aceitar a mais: alguns
 * valores padrão são `null` onde o Compose usa um valor especial
 * (`Color.Unspecified`), o `Modifier.weight` vale fora de `Column` e `Row`, e
 * o `@OptIn` da API experimental não é cobrado.
 */

const OS = `package android.os

class Bundle
/** A rede na thread da tela: o Android recusa, porque a tela congelaria até a resposta chegar. */
class NetworkOnMainThreadException : RuntimeException()
`;

/* As corrotinas: o pedaço que a vereda ensina. O `launch` e o `withContext`
   aceitam o despachante, e não o contexto inteiro, que é o que se escreve. */
const CORROTINAS = `package kotlinx.coroutines

interface CoroutineScope
abstract class CoroutineDispatcher
class Job {
  @N("job.cancel") external fun cancel(): Unit
  @N("job.isActive") external val isActive: Boolean
}
object Dispatchers {
  @N("co.io") external val IO: CoroutineDispatcher
  @N("co.main") external val Main: CoroutineDispatcher
  @N("co.default") external val Default: CoroutineDispatcher
}
@N("co.delay") external suspend fun delay(timeMillis: Long): Unit
@N("co.launch") external fun CoroutineScope.launch(context: CoroutineDispatcher? = null, block: suspend CoroutineScope.() -> Unit): Job
@N("co.withContext") external suspend fun <T> withContext(context: CoroutineDispatcher, block: suspend CoroutineScope.() -> T): T
`;

const JAVA_IO = `package java.io

open class IOException(message: String? = null) : Exception(message)
open class FileNotFoundException(message: String? = null) : IOException(message)
`;

const REDE = `package java.net

class URL(private val spec: String)
open class UnknownHostException(message: String? = null) : IOException(message)
`;

/* O `readText` de um endereço é extensão do Kotlin, e não do Java: mora em `kotlin.io`, que se importa sozinho. */
const LER_ENDERECO = `package kotlin.io

@N("url.readText") external fun URL.readText(): String
`;

/* O JSON que o próprio Android traz, sem biblioteca a mais. O texto é conferido ao construir, como no Android. */
const JSON = `package org.json

open class JSONException(message: String? = null) : RuntimeException(message)
class JSONArray(json: String) {
  init { ler(json) }
  @N("json.lerLista") private external fun ler(json: String): Unit
  @N("json.length") external fun length(): Int
  @N("json.getJSONObject") external fun getJSONObject(index: Int): JSONObject
  @N("json.getStringDaLista") external fun getString(index: Int): String
}
class JSONObject(json: String) {
  init { ler(json) }
  @N("json.lerObjeto") private external fun ler(json: String): Unit
  @N("json.getString") external fun getString(name: String): String
  @N("json.getInt") external fun getInt(name: String): Int
  @N("json.optString") external fun optString(name: String): String
  @N("json.has") external fun has(name: String): Boolean
  @N("json.getJSONArray") external fun getJSONArray(name: String): JSONArray
}
`;

const UTIL = `package android.util

object Log {
  @N("log.v") external fun v(tag: String, msg: String): Int
  @N("log.d") external fun d(tag: String, msg: String): Int
  @N("log.i") external fun i(tag: String, msg: String): Int
  @N("log.w") external fun w(tag: String, msg: String): Int
  @N("log.e") external fun e(tag: String, msg: String): Int
}
`;

const CONTEXTO = `package android.content

abstract class Context {
  @N("ctx.getSystemService") external fun getSystemService(name: String): Any?
  @N("ctx.getSharedPreferences") external fun getSharedPreferences(name: String, mode: Int): SharedPreferences
  companion object {
    const val SENSOR_SERVICE: String = "sensor"
    const val NOTIFICATION_SERVICE: String = "notification"
    const val MODE_PRIVATE: Int = 0
  }
}

interface SharedPreferences {
  @N("pref.getInt") external fun getInt(key: String, defValue: Int): Int
  @N("pref.getString") external fun getString(key: String, defValue: String?): String?
  @N("pref.getBoolean") external fun getBoolean(key: String, defValue: Boolean): Boolean
  @N("pref.contains") external fun contains(key: String): Boolean
  @N("pref.edit") external fun edit(): Editor
  interface Editor {
    @N("pref.putInt") external fun putInt(key: String, value: Int): Editor
    @N("pref.putString") external fun putString(key: String, value: String?): Editor
    @N("pref.putBoolean") external fun putBoolean(key: String, value: Boolean): Editor
    @N("pref.remove") external fun remove(key: String): Editor
    @N("pref.apply") external fun apply(): Unit
    @N("pref.commit") external fun commit(): Boolean
  }
}
`;

const PM = `package android.content.pm

class PackageManager {
  companion object {
    const val PERMISSION_GRANTED: Int = 0
    const val PERMISSION_DENIED: Int = -1
  }
}
`;

const MANIFESTO = `package android

class Manifest {
  object permission {
    const val CAMERA: String = "android.permission.CAMERA"
    const val RECORD_AUDIO: String = "android.permission.RECORD_AUDIO"
    const val ACCESS_FINE_LOCATION: String = "android.permission.ACCESS_FINE_LOCATION"
    const val ACCESS_COARSE_LOCATION: String = "android.permission.ACCESS_COARSE_LOCATION"
    const val POST_NOTIFICATIONS: String = "android.permission.POST_NOTIFICATIONS"
    const val READ_CONTACTS: String = "android.permission.READ_CONTACTS"
  }
}

/** Os desenhos que o próprio Android traz: o ícone pequeno da notificação sai daqui. */
class R {
  object drawable {
    const val ic_dialog_info: Int = 17301659
    const val ic_popup_reminder: Int = 17301626
  }
}
`;

const APP = `package android.app

/** O canal da notificação: sem ele, do Android 8 em diante, a notificação não aparece. */
class NotificationChannel(private val id: String, private val name: CharSequence, private val importance: Int)
class Notification
abstract class NotificationManager {
  @N("notif.criarCanal") external fun createNotificationChannel(channel: NotificationChannel): Unit
  companion object {
    const val IMPORTANCE_LOW: Int = 2
    const val IMPORTANCE_DEFAULT: Int = 3
    const val IMPORTANCE_HIGH: Int = 4
  }
}

open class Activity : Context() {
  @N("atv.onCreate") external open fun onCreate(savedInstanceState: Bundle?): Unit
  @N("atv.onStart") external open fun onStart(): Unit
  @N("atv.onResume") external open fun onResume(): Unit
  @N("atv.onPause") external open fun onPause(): Unit
  @N("atv.onStop") external open fun onStop(): Unit
  @N("atv.onDestroy") external open fun onDestroy(): Unit
  @N("atv.onRestart") external open fun onRestart(): Unit
  @N("atv.finish") external fun finish(): Unit
  @N("atv.isFinishing") external val isFinishing: Boolean
}
`;

const ACTIVITY = `package androidx.activity

open class ComponentActivity : Activity()
`;

const ACTIVITY_COMPOSE = `package androidx.activity.compose

@N("atv.setContent") external fun ComponentActivity.setContent(content: @Composable () -> Unit): Unit
/** O botão voltar do sistema, ligado enquanto enabled: o último BackHandler ligado na tela responde, e a atividade só fecha sem nenhum. */
@Composable @N("compose.BackHandler") external fun BackHandler(enabled: Boolean = true, onBack: () -> Unit): Unit
@Composable @N("lancador.lembrar") external fun <I, O> rememberLauncherForActivityResult(contract: ActivityResultContract<I, O>, onResult: (O) -> Unit): ManagedActivityResultLauncher<I, O>
`;

const RESULTADO = `package androidx.activity.result

abstract class ActivityResultLauncher<I> {
  @N("lancador.launch") external fun launch(input: I): Unit
}
class ManagedActivityResultLauncher<I, O> : ActivityResultLauncher<I>()
`;

const CONTRATOS = `package androidx.activity.result.contract

abstract class ActivityResultContract<I, O>

object ActivityResultContracts {
  class RequestPermission : ActivityResultContract<String, Boolean>()
  class TakePicturePreview : ActivityResultContract<Void?, Bitmap?>()
}
`;

const CORE_CONTENT = `package androidx.core.content

object ContextCompat {
  @N("perm.check") external fun checkSelfPermission(context: Context, permission: String): Int
}
`;

const CORE_APP = `package androidx.core.app

class NotificationCompat {
  class Builder(private val context: Context, private val channelId: String) {
    @N("notif.icone") external fun setSmallIcon(icon: Int): Builder
    @N("notif.titulo") external fun setContentTitle(title: CharSequence?): Builder
    @N("notif.texto") external fun setContentText(text: CharSequence?): Builder
    @N("notif.prioridade") external fun setPriority(pri: Int): Builder
    @N("notif.autoCancel") external fun setAutoCancel(autoCancel: Boolean): Builder
    @N("notif.build") external fun build(): Notification
  }
  companion object {
    const val PRIORITY_DEFAULT: Int = 0
    const val PRIORITY_HIGH: Int = 1
  }
}

class NotificationManagerCompat {
  @N("notif.notify") external fun notify(id: Int, notification: Notification): Unit
  @N("notif.criarCanal") external fun createNotificationChannel(channel: NotificationChannel): Unit
  @N("notif.ligadas") external fun areNotificationsEnabled(): Boolean
  companion object {
    @N("notif.from") external fun from(context: Context): NotificationManagerCompat
  }
}

object ActivityCompat {
  @N("perm.rationale") external fun shouldShowRequestPermissionRationale(activity: Activity, permission: String): Boolean
}
`;

const GRAFICOS = `package android.graphics

class Bitmap {
  @N("bitmap.width") external val width: Int
  @N("bitmap.height") external val height: Int
}
`;

const SENSORES = `package android.hardware

class Sensor {
  @N("sensor.name") external val name: String
  @N("sensor.type") external val type: Int
  companion object {
    const val TYPE_ACCELEROMETER: Int = 1
    const val TYPE_LIGHT: Int = 5
  }
}

class SensorEvent {
  @N("evento.values") external val values: FloatArray
  @N("evento.sensor") external val sensor: Sensor
}

interface SensorEventListener {
  fun onSensorChanged(event: SensorEvent?)
  fun onAccuracyChanged(sensor: Sensor?, accuracy: Int)
}

abstract class SensorManager {
  @N("sm.getDefaultSensor") external fun getDefaultSensor(type: Int): Sensor?
  @N("sm.registerListener") external fun registerListener(listener: SensorEventListener?, sensor: Sensor?, samplingPeriodUs: Int): Boolean
  @N("sm.unregisterListener") external fun unregisterListener(listener: SensorEventListener?): Unit
  companion object {
    const val SENSOR_DELAY_FASTEST: Int = 0
    const val SENSOR_DELAY_GAME: Int = 1
    const val SENSOR_DELAY_UI: Int = 2
    const val SENSOR_DELAY_NORMAL: Int = 3
  }
}
`;

const LIFECYCLE = `package androidx.lifecycle

abstract class ViewModel {
  @N("vm.onCleared") external open fun onCleared(): Unit
}
/** O escopo que acaba junto com o ViewModel: girar a tela não cancela o que corre nele. */
@N("vm.scope") external val ViewModel.viewModelScope: CoroutineScope
`;

const VIEWMODEL_COMPOSE = `package androidx.lifecycle.viewmodel.compose

@Composable @N("vm.viewModel") external fun <VM : ViewModel> viewModel(): VM
`;

const RUNTIME = `package androidx.compose.runtime

class Composable
class Stable

interface State<out T> {
  @N("estado.value") external val value: T
}
interface MutableState<T> : State<T> {
  @N("estado.value") external override var value: T
}
class SnapshotStateList<T> : MutableList<T>

@N("estado.mutableStateOf") external fun <T> mutableStateOf(value: T): MutableState<T>
@N("estado.mutableStateOf") external fun mutableIntStateOf(value: Int): MutableState<Int>
@N("estado.listaDeEstado") external fun <T> mutableStateListOf(vararg elements: T): SnapshotStateList<T>
@N("estado.paraListaDeEstado") external fun <T> Collection<T>.toMutableStateList(): SnapshotStateList<T>
@N("estado.getValue") external operator fun <T> State<T>.getValue(thisObj: Any?, property: Any?): T
@N("estado.setValue") external operator fun <T> MutableState<T>.setValue(thisObj: Any?, property: Any?, value: T): Unit

@Composable @N("compose.remember") external fun <T> remember(calculation: () -> T): T
@Composable @N("compose.rememberChave") external fun <T> remember(key1: Any?, calculation: () -> T): T

class DisposableEffectResult
class DisposableEffectScope {
  @N("compose.onDispose") external fun onDispose(onDisposeEffect: () -> Unit): DisposableEffectResult
}
@Composable @N("compose.DisposableEffect") external fun DisposableEffect(key1: Any?, effect: DisposableEffectScope.() -> DisposableEffectResult): Unit
@Composable @N("compose.key") external fun key(vararg keys: Any?, block: @Composable () -> Unit): Unit
/** Roda a corrotina quando a tela entra, de novo quando a chave muda, e a cancela quando a tela sai. */
@Composable @N("compose.LaunchedEffect") external fun LaunchedEffect(key1: Any?, block: suspend CoroutineScope.() -> Unit): Unit
/** O escopo da tela, para lançar corrotina de um clique. */
@Composable @N("compose.rememberCoroutineScope") external fun rememberCoroutineScope(): CoroutineScope
`;

const SALVAVEL = `package androidx.compose.runtime.saveable

@Composable @N("compose.rememberSaveable") external fun <T : Any> rememberSaveable(vararg inputs: Any?, init: () -> T): T
`;

const UI = `package androidx.compose.ui

interface Modifier {
  companion object : Modifier
}
class CombinedModifier : Modifier

interface Alignment {
  interface Horizontal
  interface Vertical
  companion object {
    val TopStart: Alignment = ValorDeAlinhamento("topStart")
    val TopCenter: Alignment = ValorDeAlinhamento("topCenter")
    val Center: Alignment = ValorDeAlinhamento("center")
    val BottomCenter: Alignment = ValorDeAlinhamento("bottomCenter")
    val CenterStart: Alignment = ValorDeAlinhamento("centerStart")
    val CenterEnd: Alignment = ValorDeAlinhamento("centerEnd")
    val Start: Alignment.Horizontal = ValorDeAlinhamento("start")
    val CenterHorizontally: Alignment.Horizontal = ValorDeAlinhamento("center")
    val End: Alignment.Horizontal = ValorDeAlinhamento("end")
    val Top: Alignment.Vertical = ValorDeAlinhamento("start")
    val CenterVertically: Alignment.Vertical = ValorDeAlinhamento("center")
    val Bottom: Alignment.Vertical = ValorDeAlinhamento("end")
  }
}
class ValorDeAlinhamento(val nome: String) : Alignment, Alignment.Horizontal, Alignment.Vertical
`;

const UNIDADES = `package androidx.compose.ui.unit

data class Dp(val value: Float) {
  @N("dp.toString") external override fun toString(): String
}
data class TextUnit(val value: Float)
@N("dp.int") external val Int.dp: Dp
@N("dp.double") external val Double.dp: Dp
@N("sp.int") external val Int.sp: TextUnit
@N("sp.double") external val Double.sp: TextUnit
`;

const PLATAFORMA = `package androidx.compose.ui.platform

object LocalContext {
  @N("compose.contexto") external val current: Context
}object LocalConfiguration {
  @N("config.atual") external val current: Configuration
}
`;

/** A configuração da tela: a largura em dp é como o app decide entre celular e tablet. */
const CONFIGURACAO = `package android.content.res

class Configuration {
  @N("config.screenWidthDp") external val screenWidthDp: Int
  @N("config.screenHeightDp") external val screenHeightDp: Int
  @N("config.orientation") external val orientation: Int
  companion object {
    const val ORIENTATION_PORTRAIT: Int = 1
    const val ORIENTATION_LANDSCAPE: Int = 2
  }
}
`;

const GRAFICOS_COMPOSE = `package androidx.compose.ui.graphics

class Color(val value: Long) {
  companion object {
    val Black: Color = Color(0xFF000000)
    val White: Color = Color(0xFFFFFFFF)
    val Gray: Color = Color(0xFF888888)
    val LightGray: Color = Color(0xFFCCCCCC)
    val DarkGray: Color = Color(0xFF444444)
    val Red: Color = Color(0xFFFF0000)
    val Green: Color = Color(0xFF00FF00)
    val Blue: Color = Color(0xFF0000FF)
    val Yellow: Color = Color(0xFFFFFF00)
    val Transparent: Color = Color(0x00000000)
  }
}
class ImageBitmap
@N("bitmap.asImageBitmap") external fun Bitmap.asImageBitmap(): ImageBitmap
`;

const VETOR = `package androidx.compose.ui.graphics.vector

class ImageVector(val nome: String)
`;

const TEXTO_COMPOSE = `package androidx.compose.ui.text

class TextStyle(val fontSize: TextUnit? = null, val fontWeight: FontWeight? = null) {
  @N("estilo.copy") external fun copy(fontSize: TextUnit? = null, fontWeight: FontWeight? = null, color: Color? = null): TextStyle
}
`;

const FONTE = `package androidx.compose.ui.text.font

class FontWeight(val weight: Int) {
  companion object {
    val Light: FontWeight = FontWeight(300)
    val Normal: FontWeight = FontWeight(400)
    val Medium: FontWeight = FontWeight(500)
    val SemiBold: FontWeight = FontWeight(600)
    val Bold: FontWeight = FontWeight(700)
  }
}
`;

const ESTILO_DE_TEXTO = `package androidx.compose.ui.text.style

class TextAlign(val nome: String) {
  companion object {
    val Start: TextAlign = TextAlign("start")
    val Center: TextAlign = TextAlign("center")
    val End: TextAlign = TextAlign("end")
    val Justify: TextAlign = TextAlign("justify")
  }
}
`;

const PREVIA = `package androidx.compose.ui.tooling.preview

class Preview
`;

const LAYOUT = `package androidx.compose.foundation.layout

interface ColumnScope
interface RowScope
interface BoxScope
class PaddingValues(val top: Dp)

object Arrangement {
  interface Horizontal
  interface Vertical
  interface HorizontalOrVertical : Horizontal, Vertical
  val Start: Arrangement.Horizontal = ValorDeArranjo("start", 0.0)
  val End: Arrangement.Horizontal = ValorDeArranjo("end", 0.0)
  val Top: Arrangement.Vertical = ValorDeArranjo("start", 0.0)
  val Bottom: Arrangement.Vertical = ValorDeArranjo("end", 0.0)
  val Center: Arrangement.HorizontalOrVertical = ValorDeArranjo("center", 0.0)
  val SpaceBetween: Arrangement.HorizontalOrVertical = ValorDeArranjo("spaceBetween", 0.0)
  val SpaceAround: Arrangement.HorizontalOrVertical = ValorDeArranjo("spaceAround", 0.0)
  val SpaceEvenly: Arrangement.HorizontalOrVertical = ValorDeArranjo("spaceEvenly", 0.0)
  @N("arranjo.spacedBy") external fun spacedBy(space: Dp): Arrangement.HorizontalOrVertical
}
class ValorDeArranjo(val nome: String, val espaco: Double) : Arrangement.HorizontalOrVertical

@Composable @N("comp.Column") external fun Column(modifier: Modifier = Modifier, verticalArrangement: Arrangement.Vertical = Arrangement.Top, horizontalAlignment: Alignment.Horizontal = Alignment.Start, content: @Composable ColumnScope.() -> Unit): Unit
@Composable @N("comp.Row") external fun Row(modifier: Modifier = Modifier, horizontalArrangement: Arrangement.Horizontal = Arrangement.Start, verticalAlignment: Alignment.Vertical = Alignment.Top, content: @Composable RowScope.() -> Unit): Unit
@Composable @N("comp.Box") external fun Box(modifier: Modifier = Modifier, contentAlignment: Alignment = Alignment.TopStart, content: @Composable BoxScope.() -> Unit = {}): Unit
@Composable @N("comp.Spacer") external fun Spacer(modifier: Modifier): Unit

@N("mod.padding") external fun Modifier.padding(all: Dp): Modifier
@N("mod.paddingHV") external fun Modifier.padding(horizontal: Dp = 0.dp, vertical: Dp = 0.dp): Modifier
@N("mod.padding4") external fun Modifier.padding(start: Dp = 0.dp, top: Dp = 0.dp, end: Dp = 0.dp, bottom: Dp = 0.dp): Modifier
@N("mod.paddingValues") external fun Modifier.padding(paddingValues: PaddingValues): Modifier
@N("mod.fillMaxWidth") external fun Modifier.fillMaxWidth(fraction: Float = 1.0f): Modifier
@N("mod.fillMaxHeight") external fun Modifier.fillMaxHeight(fraction: Float = 1.0f): Modifier
@N("mod.fillMaxSize") external fun Modifier.fillMaxSize(fraction: Float = 1.0f): Modifier
@N("mod.size") external fun Modifier.size(size: Dp): Modifier
@N("mod.width") external fun Modifier.width(width: Dp): Modifier
@N("mod.height") external fun Modifier.height(height: Dp): Modifier
`;

/* O `weight` é membro do `RowScope` e do `ColumnScope` no Compose: vale dentro de `Row` e de `Column` sem `import`, e não há
   `import androidx.compose.foundation.layout.weight` que compile. Aqui ele mora num pacote que todo arquivo enxerga e ninguém
   importa — é a simplificação declarada no topo, de valer também fora deles. */
const ESCOPOS = `package androidx.compose.escopo

import androidx.compose.ui.Modifier

@N("mod.weight") external fun Modifier.weight(weight: Float): Modifier
`;

const FOUNDATION = `package androidx.compose.foundation

@Composable @N("comp.Image") external fun Image(bitmap: ImageBitmap, contentDescription: String?, modifier: Modifier = Modifier): Unit
@N("mod.background") external fun Modifier.background(color: Color): Modifier
@N("mod.clickable") external fun Modifier.clickable(onClick: () -> Unit): Modifier
`;

const LAZY = `package androidx.compose.foundation.lazy

interface LazyItemScope
interface LazyListScope {
  @N("lazy.item") external fun item(key: Any? = null, content: @Composable LazyItemScope.() -> Unit): Unit
  @N("lazy.itensContados") external fun items(count: Int, key: ((Int) -> Any)? = null, itemContent: @Composable LazyItemScope.(index: Int) -> Unit): Unit
}
@N("lazy.itens") external fun <T> LazyListScope.items(items: List<T>, key: ((T) -> Any)? = null, itemContent: @Composable LazyItemScope.(item: T) -> Unit): Unit
@Composable @N("comp.LazyColumn") external fun LazyColumn(modifier: Modifier = Modifier, verticalArrangement: Arrangement.Vertical = Arrangement.Top, content: LazyListScope.() -> Unit): Unit
`;

const ICONES = `package androidx.compose.material.icons

object Icons {
  object Filled
  val Default: Icons.Filled = Icons.Filled
}
`;

/* Os ícones do conjunto básico, cada um uma propriedade de extensão de `Icons.Filled` no pacote dele. */
export const ICONES_DO_COMPOSE: Record<string, string> = {
  Add: 'add', ArrowBack: 'arrow_back', Check: 'check', CheckCircle: 'check_circle', Close: 'close', Create: 'edit',
  DateRange: 'calendar_today', Delete: 'delete', Done: 'check', Edit: 'edit', Email: 'email', Face: 'person',
  Favorite: 'favorite', FavoriteBorder: 'favorite_border', Home: 'home', Info: 'info', List: 'list', LocationOn: 'location_on',
  Lock: 'lock', Menu: 'menu', Notifications: 'notifications', Person: 'person', Phone: 'phone', Place: 'location_on',
  PlayArrow: 'play_arrow', Refresh: 'refresh', Search: 'search', Send: 'arrow_forward', Settings: 'settings', Share: 'share',
  Star: 'star', ThumbUp: 'thumb_up', Warning: 'warning',
};

const ICONES_PREENCHIDOS = `package androidx.compose.material.icons.filled

${Object.keys(ICONES_DO_COMPOSE).map(n => `@N("icone.${n}") external val Icons.Filled.${n}: ImageVector`).join('\n')}
`;

const MATERIAL3 = `package androidx.compose.material3

class ExperimentalMaterial3Api

class ColorScheme(
  val primary: Color, val onPrimary: Color, val primaryContainer: Color, val onPrimaryContainer: Color,
  val secondary: Color, val onSecondary: Color, val background: Color, val surface: Color,
  val surfaceVariant: Color, val error: Color
)
class Typography(
  val headlineLarge: TextStyle, val headlineMedium: TextStyle, val headlineSmall: TextStyle,
  val titleLarge: TextStyle, val titleMedium: TextStyle, val bodyLarge: TextStyle, val bodyMedium: TextStyle,
  val bodySmall: TextStyle, val labelLarge: TextStyle
)
object MaterialTheme {
  @N("tema.cores") external val colorScheme: ColorScheme
  @N("tema.tipografia") external val typography: Typography
}

@N("tema.lightColorScheme") external fun lightColorScheme(primary: Color? = null, secondary: Color? = null, background: Color? = null): ColorScheme
@Composable @N("comp.MaterialTheme") external fun MaterialTheme(colorScheme: ColorScheme? = null, content: @Composable () -> Unit): Unit
@Composable @N("comp.Surface") external fun Surface(modifier: Modifier = Modifier, color: Color? = null, content: @Composable () -> Unit): Unit
@Composable @N("comp.Text") external fun Text(text: String, modifier: Modifier = Modifier, color: Color? = null, fontSize: TextUnit? = null, fontWeight: FontWeight? = null, textAlign: TextAlign? = null, maxLines: Int = 2147483647, style: TextStyle? = null): Unit
@Composable @N("comp.Button") external fun Button(onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, content: @Composable RowScope.() -> Unit): Unit
@Composable @N("comp.OutlinedButton") external fun OutlinedButton(onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, content: @Composable RowScope.() -> Unit): Unit
@Composable @N("comp.TextButton") external fun TextButton(onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, content: @Composable RowScope.() -> Unit): Unit
@Composable @N("comp.IconButton") external fun IconButton(onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, content: @Composable () -> Unit): Unit
@Composable @N("comp.FloatingActionButton") external fun FloatingActionButton(onClick: () -> Unit, modifier: Modifier = Modifier, content: @Composable () -> Unit): Unit
@Composable @N("comp.Icon") external fun Icon(imageVector: ImageVector, contentDescription: String?, modifier: Modifier = Modifier, tint: Color? = null): Unit
@Composable @N("comp.Scaffold") external fun Scaffold(modifier: Modifier = Modifier, topBar: @Composable () -> Unit = {}, bottomBar: @Composable () -> Unit = {}, floatingActionButton: @Composable () -> Unit = {}, content: @Composable (PaddingValues) -> Unit): Unit
@Composable @N("comp.TopAppBar") external fun TopAppBar(title: @Composable () -> Unit, modifier: Modifier = Modifier, navigationIcon: @Composable () -> Unit = {}, actions: @Composable RowScope.() -> Unit = {}): Unit
@Composable @N("comp.Card") external fun Card(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit): Unit
@Composable @N("comp.TextField") external fun TextField(value: String, onValueChange: (String) -> Unit, modifier: Modifier = Modifier, label: (@Composable () -> Unit)? = null, placeholder: (@Composable () -> Unit)? = null, singleLine: Boolean = false, isError: Boolean = false, supportingText: (@Composable () -> Unit)? = null): Unit
@Composable @N("comp.OutlinedTextField") external fun OutlinedTextField(value: String, onValueChange: (String) -> Unit, modifier: Modifier = Modifier, label: (@Composable () -> Unit)? = null, placeholder: (@Composable () -> Unit)? = null, singleLine: Boolean = false, isError: Boolean = false, supportingText: (@Composable () -> Unit)? = null): Unit
@Composable @N("comp.Checkbox") external fun Checkbox(checked: Boolean, onCheckedChange: ((Boolean) -> Unit)?, modifier: Modifier = Modifier): Unit
@Composable @N("comp.Switch") external fun Switch(checked: Boolean, onCheckedChange: ((Boolean) -> Unit)?, modifier: Modifier = Modifier): Unit
@Composable @N("comp.CircularProgressIndicator") external fun CircularProgressIndicator(modifier: Modifier = Modifier): Unit
@Composable @N("comp.HorizontalDivider") external fun HorizontalDivider(modifier: Modifier = Modifier): Unit
@Composable @N("comp.AlertDialog") external fun AlertDialog(onDismissRequest: () -> Unit, confirmButton: @Composable () -> Unit, modifier: Modifier = Modifier, dismissButton: (@Composable () -> Unit)? = null, title: (@Composable () -> Unit)? = null, text: (@Composable () -> Unit)? = null): Unit
`;

/** Os pacotes que todo arquivo enxerga sem `import`, por serem membros de escopo no Compose de verdade. */
export const PACOTES_DE_ESCOPO = ['androidx.compose.escopo'];

/** Os arquivos da biblioteca do Android, pelo pacote que declaram. */
export const BIBLIOTECAS_ANDROID: Record<string, string> = {
  'android.os': OS,
  'kotlinx.coroutines': CORROTINAS,
  'java.io': JAVA_IO,
  'java.net': REDE,
  'kotlin.io.endereco': LER_ENDERECO,
  'org.json': JSON,
  'android.util': UTIL,
  'android.content': CONTEXTO,
  'android.content.pm': PM,
  'android.content.res': CONFIGURACAO,
  'android': MANIFESTO,
  'android.app': APP,
  'android.graphics': GRAFICOS,
  'android.hardware': SENSORES,
  'androidx.activity': ACTIVITY,
  'androidx.activity.compose': ACTIVITY_COMPOSE,
  'androidx.activity.result': RESULTADO,
  'androidx.activity.result.contract': CONTRATOS,
  'androidx.core.content': CORE_CONTENT,
  'androidx.core.app': CORE_APP,
  'androidx.lifecycle': LIFECYCLE,
  'androidx.lifecycle.viewmodel.compose': VIEWMODEL_COMPOSE,
  'androidx.compose.runtime': RUNTIME,
  'androidx.compose.escopo': ESCOPOS,
  'androidx.compose.runtime.saveable': SALVAVEL,
  'androidx.compose.ui': UI,
  'androidx.compose.ui.unit': UNIDADES,
  'androidx.compose.ui.platform': PLATAFORMA,
  'androidx.compose.ui.graphics': GRAFICOS_COMPOSE,
  'androidx.compose.ui.graphics.vector': VETOR,
  'androidx.compose.ui.text': TEXTO_COMPOSE,
  'androidx.compose.ui.text.font': FONTE,
  'androidx.compose.ui.text.style': ESTILO_DE_TEXTO,
  'androidx.compose.ui.tooling.preview': PREVIA,
  'androidx.compose.foundation.layout': LAYOUT,
  'androidx.compose.foundation': FOUNDATION,
  'androidx.compose.foundation.lazy': LAZY,
  'androidx.compose.material.icons': ICONES,
  'androidx.compose.material.icons.filled': ICONES_PREENCHIDOS,
  'androidx.compose.material3': MATERIAL3,
};
