import { ICONES_DO_FLUTTER, PRIMEIRO_CODIGO_DE_ICONE } from './iconesDoFlutter';

/**
 * O Flutter da plataforma, escrito em Dart — o `package:flutter/material.dart`
 * e os dois pacotes do pub que a CC-MB002 usa, o `http` e o
 * `shared_preferences`.
 *
 * Os widgets prontos (`Text`, `Column`, `ListView`...) são classes com os
 * campos e os construtores do Flutter de verdade, com os mesmos nomes, os
 * mesmos parâmetros nomeados e os mesmos `required`: é contra eles que o
 * analisador confere o programa de quem estuda, e é deles que a tela lê o
 * que desenhar (`appFlutter.ts`). Nenhum deles tem `build`: quem os desenha
 * é a plataforma, como no Flutter quem os desenha é o motor.
 *
 * O que fica de fora não é ignorado em silêncio: um widget que não está
 * aqui é `Method not found`, o mesmo que o compilador diria de um nome
 * errado. Um parâmetro que o widget de verdade tem e este não tem cairia no
 * mesmo erro, e é por isso que a trava do CI roda as soluções e os exemplos
 * no `flutter analyze` de verdade: a lição não pode ensinar um nome que o
 * Flutter não tem, e a lista daqui não pode recusar um que ele tem.
 *
 * Simplificações declaradas, todas na direção de aceitar: o `State` não é
 * genérico (o tipo do `widget` sai do `extends State<Contador>`, no
 * analisador), o `Navigator.push` devolve `Future<dynamic>` em vez de
 * `Future<T?>`, e o `TextStyle` e o `EdgeInsets` não têm todos os campos.
 */

const icones = ICONES_DO_FLUTTER.map((nome, i) => `  static const IconData ${nome} = IconData(0x${(PRIMEIRO_CODIGO_DE_ICONE + i).toString(16)});`).join('\n');

const TONS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900].map(n => `  Color get shade${n} => __tom(${n});`).join('\n');

const CORES: [string, string][] = [
  ['red', 'F44336'], ['pink', 'E91E63'], ['purple', '9C27B0'], ['deepPurple', '673AB7'], ['indigo', '3F51B5'],
  ['blue', '2196F3'], ['lightBlue', '03A9F4'], ['cyan', '00BCD4'], ['teal', '009688'], ['green', '4CAF50'],
  ['lightGreen', '8BC34A'], ['lime', 'CDDC39'], ['yellow', 'FFEB3B'], ['amber', 'FFC107'], ['orange', 'FF9800'],
  ['deepOrange', 'FF5722'], ['brown', '795548'], ['grey', '9E9E9E'], ['blueGrey', '607D8B'],
];
const cores = CORES.map(([n, h]) => `  static const MaterialColor ${n} = MaterialColor(0xFF${h});`).join('\n');

export const MATERIAL = `
void runApp(Widget app) {
  __nativo('runApp', [app]);
}

/** O que o main chama antes de usar um plugin, como o das notificações, que fala com o aparelho antes do runApp. */
class WidgetsFlutterBinding {
  WidgetsFlutterBinding.__();
  static WidgetsFlutterBinding ensureInitialized() => WidgetsFlutterBinding.__();
}

class Key {
  final String __valor;
  const Key(this.__valor);
}

class ValueKey extends Key {
  final Object? value;
  const ValueKey(this.value) : super('');
}

class BuildContext {
  BuildContext.__();
}

abstract class Widget {
  final Key? key;
  const Widget({this.key});
}

abstract class StatelessWidget extends Widget {
  const StatelessWidget({super.key});
  Widget build(BuildContext context);
}

abstract class StatefulWidget extends Widget {
  const StatefulWidget({super.key});
  State createState();
}

abstract class State {
  StatefulWidget? __widget;
  BuildContext? __context;
  bool __montado = false;
  StatefulWidget get widget => __widget!;
  BuildContext get context => __context!;
  bool get mounted => __montado;
  void initState() {}
  void didChangeDependencies() {}
  void didUpdateWidget(StatefulWidget oldWidget) {}
  void deactivate() {}
  void dispose() {}
  Widget build(BuildContext context);
  void setState(void Function() fn) {
    if (!__montado) {
      __nativo('erro', ['setState() called after dispose(): $this (lifecycle state: defunct, not mounted)']);
    }
    fn();
    __nativo('setState', [this]);
  }
}

abstract class PreferredSizeWidget extends Widget {
  const PreferredSizeWidget({super.key});
}

/* ── Cor, texto, medida ── */

class Color {
  final int value;
  const Color(this.value);
  Color withOpacity(double opacity) => Color((opacity * 255).round() * 16777216 + value % 16777216);
}

class MaterialColor extends Color {
  const MaterialColor(super.value);
  Color __tom(int n) {
    final r = (value ~/ 65536) % 256;
    final g = (value ~/ 256) % 256;
    final b = value % 256;
    final double t = n <= 500 ? (500 - n) / 500 * 0.85 : (n - 500) / 400 * 0.45;
    final int alvo = n <= 500 ? 255 : 0;
    int mistura(int c) => (c + (alvo - c) * t).round();
    return Color(4278190080 + mistura(r) * 65536 + mistura(g) * 256 + mistura(b));
  }
${TONS}
}

class Colors {
  static const Color transparent = Color(0x00000000);
  static const Color black = Color(0xFF000000);
  static const Color black87 = Color(0xDD000000);
  static const Color black54 = Color(0x8A000000);
  static const Color black45 = Color(0x73000000);
  static const Color black38 = Color(0x61000000);
  static const Color black26 = Color(0x42000000);
  static const Color black12 = Color(0x1F000000);
  static const Color white = Color(0xFFFFFFFF);
  static const Color white70 = Color(0xB3FFFFFF);
  static const Color white54 = Color(0x8AFFFFFF);
  static const Color white24 = Color(0x3DFFFFFF);
${cores}
}

class IconData {
  final int codePoint;
  final String? fontFamily;
  const IconData(this.codePoint, {this.fontFamily});
}

class Icons {
${icones}
}

class FontWeight {
  final int value;
  const FontWeight.__(this.value);
  static const FontWeight w100 = FontWeight.__(100);
  static const FontWeight w200 = FontWeight.__(200);
  static const FontWeight w300 = FontWeight.__(300);
  static const FontWeight w400 = FontWeight.__(400);
  static const FontWeight w500 = FontWeight.__(500);
  static const FontWeight w600 = FontWeight.__(600);
  static const FontWeight w700 = FontWeight.__(700);
  static const FontWeight w800 = FontWeight.__(800);
  static const FontWeight w900 = FontWeight.__(900);
  static const FontWeight normal = FontWeight.__(400);
  static const FontWeight bold = FontWeight.__(700);
}

enum FontStyle { normal, italic }
enum TextAlign { left, right, center, justify, start, end }
enum TextOverflow { clip, fade, ellipsis, visible }
enum MainAxisAlignment { start, end, center, spaceBetween, spaceAround, spaceEvenly }
enum CrossAxisAlignment { start, end, center, stretch, baseline }
enum MainAxisSize { min, max }
enum Axis { horizontal, vertical }
enum Orientation { portrait, landscape }
enum Brightness { dark, light }
enum TextInputType { text, number, phone, emailAddress }

class TextStyle {
  final double? fontSize;
  final FontWeight? fontWeight;
  final FontStyle? fontStyle;
  final Color? color;
  final double? letterSpacing;
  final double? height;
  const TextStyle({this.fontSize, this.fontWeight, this.fontStyle, this.color, this.letterSpacing, this.height});
}

class EdgeInsets {
  final double left;
  final double top;
  final double right;
  final double bottom;
  const EdgeInsets.all(double value) : left = value, top = value, right = value, bottom = value;
  const EdgeInsets.symmetric({double vertical = 0.0, double horizontal = 0.0}) : left = horizontal, top = vertical, right = horizontal, bottom = vertical;
  const EdgeInsets.only({this.left = 0.0, this.top = 0.0, this.right = 0.0, this.bottom = 0.0});
  const EdgeInsets.fromLTRB(this.left, this.top, this.right, this.bottom);
  static const EdgeInsets zero = EdgeInsets.only();
}

class Radius {
  final double x;
  const Radius.circular(double radius) : x = radius;
}

class BorderRadius {
  final double __raio;
  const BorderRadius.circular(double radius) : __raio = radius;
  BorderRadius.all(Radius radius) : __raio = radius.x;
}

class BoxDecoration {
  final Color? color;
  final BorderRadius? borderRadius;
  const BoxDecoration({this.color, this.borderRadius});
}

class Size {
  final double width;
  final double height;
  const Size(this.width, this.height);
  double get aspectRatio => width / height;
}

class MediaQueryData {
  final Size size;
  final Orientation orientation;
  const MediaQueryData.__(this.size, this.orientation);
}

class MediaQuery {
  static MediaQueryData of(BuildContext context) => __nativo('midia', [context]);
  static Size sizeOf(BuildContext context) => of(context).size;
  static Orientation orientationOf(BuildContext context) => of(context).orientation;
}

/* ── Tema ── */

class ColorScheme {
  final Color primary;
  final Color onPrimary;
  final Color primaryContainer;
  final Color secondary;
  final Color inversePrimary;
  final Color surface;
  final Color onSurface;
  final Color error;
  ColorScheme.fromSeed({required Color seedColor, Brightness brightness = Brightness.light})
      : primary = MaterialColor(seedColor.value).shade700,
        onPrimary = Colors.white,
        primaryContainer = MaterialColor(seedColor.value).shade100,
        secondary = MaterialColor(seedColor.value).shade400,
        inversePrimary = MaterialColor(seedColor.value).shade200,
        surface = MaterialColor(seedColor.value).shade50,
        onSurface = Color(0xFF1D1B20),
        error = Color(0xFFB3261E);
}

class TextTheme {
  final TextStyle? headlineLarge;
  final TextStyle? headlineMedium;
  final TextStyle? headlineSmall;
  final TextStyle? titleLarge;
  final TextStyle? titleMedium;
  final TextStyle? bodyLarge;
  final TextStyle? bodyMedium;
  final TextStyle? bodySmall;
  const TextTheme({this.headlineLarge, this.headlineMedium, this.headlineSmall, this.titleLarge, this.titleMedium, this.bodyLarge, this.bodyMedium, this.bodySmall});
}

class ThemeData {
  final ColorScheme colorScheme;
  final TextTheme textTheme;
  final bool useMaterial3;
  final Color? scaffoldBackgroundColor;
  ThemeData({ColorScheme? colorScheme, MaterialColor? primarySwatch, this.useMaterial3 = true, this.scaffoldBackgroundColor})
      : colorScheme = colorScheme ?? ColorScheme.fromSeed(seedColor: primarySwatch ?? Colors.deepPurple),
        textTheme = TextTheme(
          headlineLarge: TextStyle(fontSize: 32),
          headlineMedium: TextStyle(fontSize: 28),
          headlineSmall: TextStyle(fontSize: 24),
          titleLarge: TextStyle(fontSize: 22),
          titleMedium: TextStyle(fontSize: 16, fontWeight: FontWeight.w500),
          bodyLarge: TextStyle(fontSize: 16),
          bodyMedium: TextStyle(fontSize: 14),
          bodySmall: TextStyle(fontSize: 12),
        );
}

class Theme {
  static ThemeData of(BuildContext context) => __nativo('tema', [context]);
}

/* ── Os widgets ── */

class MaterialApp extends Widget {
  final String title;
  final Widget? home;
  final ThemeData? theme;
  final bool debugShowCheckedModeBanner;
  final Map<String, Widget Function(BuildContext)> routes;
  final String? initialRoute;
  const MaterialApp({super.key, this.title = '', this.home, this.theme, this.debugShowCheckedModeBanner = true, this.routes = const {}, this.initialRoute});
}

class Scaffold extends Widget {
  final PreferredSizeWidget? appBar;
  final Widget? body;
  final Widget? floatingActionButton;
  final Widget? bottomNavigationBar;
  final Color? backgroundColor;
  const Scaffold({super.key, this.appBar, this.body, this.floatingActionButton, this.bottomNavigationBar, this.backgroundColor});
}

class AppBar extends PreferredSizeWidget {
  final Widget? title;
  final Widget? leading;
  final List<Widget>? actions;
  final Color? backgroundColor;
  final Color? foregroundColor;
  final bool? centerTitle;
  final bool automaticallyImplyLeading;
  const AppBar({super.key, this.title, this.leading, this.actions, this.backgroundColor, this.foregroundColor, this.centerTitle, this.automaticallyImplyLeading = true});
}

class Text extends Widget {
  final String data;
  final TextStyle? style;
  final TextAlign? textAlign;
  final int? maxLines;
  final TextOverflow? overflow;
  const Text(this.data, {super.key, this.style, this.textAlign, this.maxLines, this.overflow});
}

class Column extends Widget {
  final MainAxisAlignment mainAxisAlignment;
  final CrossAxisAlignment crossAxisAlignment;
  final MainAxisSize mainAxisSize;
  final List<Widget> children;
  const Column({super.key, this.mainAxisAlignment = MainAxisAlignment.start, this.crossAxisAlignment = CrossAxisAlignment.center, this.mainAxisSize = MainAxisSize.max, this.children = const []});
}

class Row extends Widget {
  final MainAxisAlignment mainAxisAlignment;
  final CrossAxisAlignment crossAxisAlignment;
  final MainAxisSize mainAxisSize;
  final List<Widget> children;
  const Row({super.key, this.mainAxisAlignment = MainAxisAlignment.start, this.crossAxisAlignment = CrossAxisAlignment.center, this.mainAxisSize = MainAxisSize.max, this.children = const []});
}

class Wrap extends Widget {
  final double spacing;
  final double runSpacing;
  final List<Widget> children;
  const Wrap({super.key, this.spacing = 0.0, this.runSpacing = 0.0, this.children = const []});
}

class Center extends Widget {
  final Widget? child;
  const Center({super.key, this.child});
}

class Padding extends Widget {
  final EdgeInsets padding;
  final Widget? child;
  const Padding({super.key, required this.padding, this.child});
}

class SizedBox extends Widget {
  final double? width;
  final double? height;
  final Widget? child;
  const SizedBox({super.key, this.width, this.height, this.child});
}

class Container extends Widget {
  final Widget? child;
  final Color? color;
  final EdgeInsets? padding;
  final EdgeInsets? margin;
  final double? width;
  final double? height;
  final BoxDecoration? decoration;
  const Container({super.key, this.child, this.color, this.padding, this.margin, this.width, this.height, this.decoration});
}

class Expanded extends Widget {
  final int flex;
  final Widget child;
  const Expanded({super.key, this.flex = 1, required this.child});
}

class Flexible extends Widget {
  final int flex;
  final Widget child;
  const Flexible({super.key, this.flex = 1, required this.child});
}

class Spacer extends Widget {
  final int flex;
  const Spacer({super.key, this.flex = 1});
}

class SafeArea extends Widget {
  final Widget child;
  const SafeArea({super.key, required this.child});
}

class SingleChildScrollView extends Widget {
  final Widget? child;
  final EdgeInsets? padding;
  final Axis scrollDirection;
  const SingleChildScrollView({super.key, this.child, this.padding, this.scrollDirection = Axis.vertical});
}

class Icon extends Widget {
  final IconData? icon;
  final double? size;
  final Color? color;
  const Icon(this.icon, {super.key, this.size, this.color});
}

class CircleAvatar extends Widget {
  final Widget? child;
  final Color? backgroundColor;
  final Color? foregroundColor;
  final double? radius;
  const CircleAvatar({super.key, this.child, this.backgroundColor, this.foregroundColor, this.radius});
}

class Card extends Widget {
  final Widget? child;
  final Color? color;
  final double? elevation;
  final EdgeInsets? margin;
  const Card({super.key, this.child, this.color, this.elevation, this.margin});
}

class Divider extends Widget {
  final double? height;
  final double? thickness;
  final Color? color;
  const Divider({super.key, this.height, this.thickness, this.color});
}

class Chip extends Widget {
  final Widget label;
  final Widget? avatar;
  const Chip({super.key, required this.label, this.avatar});
}

class ElevatedButton extends Widget {
  final void Function()? onPressed;
  final Widget? child;
  const ElevatedButton({super.key, required this.onPressed, required this.child});
}

class FilledButton extends Widget {
  final void Function()? onPressed;
  final Widget? child;
  const FilledButton({super.key, required this.onPressed, required this.child});
}

class TextButton extends Widget {
  final void Function()? onPressed;
  final Widget? child;
  const TextButton({super.key, required this.onPressed, required this.child});
}

class OutlinedButton extends Widget {
  final void Function()? onPressed;
  final Widget? child;
  const OutlinedButton({super.key, required this.onPressed, required this.child});
}

class IconButton extends Widget {
  final void Function()? onPressed;
  final Widget icon;
  final String? tooltip;
  final Color? color;
  const IconButton({super.key, required this.onPressed, required this.icon, this.tooltip, this.color});
}

class FloatingActionButton extends Widget {
  final void Function()? onPressed;
  final Widget? child;
  final String? tooltip;
  final Color? backgroundColor;
  const FloatingActionButton({super.key, required this.onPressed, this.child, this.tooltip, this.backgroundColor});
}

class ListTile extends Widget {
  final Widget? leading;
  final Widget? title;
  final Widget? subtitle;
  final Widget? trailing;
  final void Function()? onTap;
  const ListTile({super.key, this.leading, this.title, this.subtitle, this.trailing, this.onTap});
}

class ListView extends Widget {
  final List<Widget> children;
  final int? itemCount;
  final Widget? Function(BuildContext, int)? itemBuilder;
  final Widget Function(BuildContext, int)? separatorBuilder;
  final EdgeInsets? padding;
  final Axis scrollDirection;
  const ListView({super.key, this.children = const [], this.padding, this.scrollDirection = Axis.vertical})
      : itemCount = null, itemBuilder = null, separatorBuilder = null;
  const ListView.builder({super.key, this.itemCount, required this.itemBuilder, this.padding, this.scrollDirection = Axis.vertical})
      : children = const [], separatorBuilder = null;
  const ListView.separated({super.key, required this.itemCount, required this.itemBuilder, required this.separatorBuilder, this.padding, this.scrollDirection = Axis.vertical})
      : children = const [];
}

class GridView extends Widget {
  final int crossAxisCount;
  final List<Widget> children;
  final double mainAxisSpacing;
  final double crossAxisSpacing;
  final double childAspectRatio;
  final EdgeInsets? padding;
  const GridView.count({super.key, required this.crossAxisCount, this.children = const [], this.mainAxisSpacing = 0.0, this.crossAxisSpacing = 0.0, this.childAspectRatio = 1.0, this.padding});
}

class CircularProgressIndicator extends Widget {
  final double? value;
  final Color? color;
  const CircularProgressIndicator({super.key, this.value, this.color});
}

class LinearProgressIndicator extends Widget {
  final double? value;
  final Color? color;
  const LinearProgressIndicator({super.key, this.value, this.color});
}

class TextEditingController {
  String text;
  TextEditingController({String? text}) : text = text ?? '';
  void clear() {
    text = '';
  }
  void dispose() {}
}

abstract class InputBorder {
  const InputBorder();
}

class OutlineInputBorder extends InputBorder {
  final BorderRadius? borderRadius;
  const OutlineInputBorder({this.borderRadius});
}

class UnderlineInputBorder extends InputBorder {
  const UnderlineInputBorder();
}

class InputDecoration {
  final String? labelText;
  final String? hintText;
  final String? helperText;
  final String? errorText;
  final Widget? prefixIcon;
  final InputBorder? border;
  const InputDecoration({this.labelText, this.hintText, this.helperText, this.errorText, this.prefixIcon, this.border});
}

class TextField extends Widget {
  final TextEditingController? controller;
  final InputDecoration? decoration;
  final void Function(String)? onChanged;
  final void Function(String)? onSubmitted;
  final TextInputType? keyboardType;
  final bool obscureText;
  const TextField({super.key, this.controller, this.decoration, this.onChanged, this.onSubmitted, this.keyboardType, this.obscureText = false});
}

class Checkbox extends Widget {
  final bool? value;
  final void Function(bool?)? onChanged;
  const Checkbox({super.key, required this.value, required this.onChanged});
}

class Switch extends Widget {
  final bool value;
  final void Function(bool)? onChanged;
  const Switch({super.key, required this.value, required this.onChanged});
}

class OrientationBuilder extends Widget {
  final Widget Function(BuildContext, Orientation) builder;
  const OrientationBuilder({super.key, required this.builder});
}

class Builder extends Widget {
  final Widget Function(BuildContext) builder;
  const Builder({super.key, required this.builder});
}

class BottomNavigationBarItem {
  final Widget icon;
  final String? label;
  const BottomNavigationBarItem({required this.icon, this.label});
}

class BottomNavigationBar extends Widget {
  final List<BottomNavigationBarItem> items;
  final int currentIndex;
  final void Function(int)? onTap;
  const BottomNavigationBar({super.key, required this.items, this.currentIndex = 0, this.onTap});
}

class AlertDialog extends Widget {
  final Widget? title;
  final Widget? content;
  final List<Widget>? actions;
  const AlertDialog({super.key, this.title, this.content, this.actions});
}

Future<dynamic> showDialog({required BuildContext context, required Widget Function(BuildContext) builder}) =>
    __nativo('navegar.dialogo', [context, builder]);

class SnackBar extends Widget {
  final Widget content;
  final Duration duration;
  const SnackBar({super.key, required this.content, this.duration = const Duration(milliseconds: 4000)});
}

class ScaffoldMessengerState {
  ScaffoldMessengerState.__();
  void showSnackBar(SnackBar snackBar) {
    __nativo('aviso', [snackBar]);
  }
}

class ScaffoldMessenger {
  static ScaffoldMessengerState of(BuildContext context) => ScaffoldMessengerState.__();
}

/* ── Navegação ── */

class RouteSettings {
  final String? name;
  final Object? arguments;
  const RouteSettings({this.name, this.arguments});
}

abstract class Route {
  final RouteSettings settings;
  Route({RouteSettings? settings}) : settings = settings ?? const RouteSettings();
}

class MaterialPageRoute extends Route {
  final Widget Function(BuildContext) builder;
  MaterialPageRoute({required this.builder, super.settings});
}

class ModalRoute {
  final RouteSettings settings;
  ModalRoute.__(this.settings);
  static ModalRoute? of(BuildContext context) => __nativo('navegar.rota', [context]);
}

class NavigatorState {
  final BuildContext __contexto;
  NavigatorState.__(this.__contexto);
  Future<dynamic> push(Route route) => __nativo('navegar.empurrar', [__contexto, route, false]);
  Future<dynamic> pushReplacement(Route route) => __nativo('navegar.empurrar', [__contexto, route, true]);
  Future<dynamic> pushNamed(String routeName, {Object? arguments}) => __nativo('navegar.nomeada', [__contexto, routeName, arguments]);
  void pop([Object? result]) {
    __nativo('navegar.voltar', [__contexto, result]);
  }
  bool canPop() => __nativo('navegar.podeVoltar', [__contexto]);
}

class Navigator {
  static NavigatorState of(BuildContext context) => NavigatorState.__(context);
  static Future<dynamic> push(BuildContext context, Route route) => NavigatorState.__(context).push(route);
  static Future<dynamic> pushReplacement(BuildContext context, Route route) => NavigatorState.__(context).pushReplacement(route);
  static Future<dynamic> pushNamed(BuildContext context, String routeName, {Object? arguments}) =>
      NavigatorState.__(context).pushNamed(routeName, arguments: arguments);
  static void pop(BuildContext context, [Object? result]) {
    NavigatorState.__(context).pop(result);
  }
  static bool canPop(BuildContext context) => NavigatorState.__(context).canPop();
}
`;

export const HTTP = `
class Response {
  final String body;
  final int statusCode;
  Response(this.body, this.statusCode);
}

class ClientException {
  final String message;
  final Uri? uri;
  ClientException(this.message, [this.uri]);
  @override
  String toString() => 'ClientException: $message, uri=$uri';
}

Future<Response> get(Uri url, {Map<String, String>? headers}) => __nativo('http.get', [url]);
`;

export const SHARED_PREFERENCES = `
class SharedPreferences {
  SharedPreferences.__();
  static Future<SharedPreferences> getInstance() => __nativo('prefs.instancia', []);
  String? getString(String key) => __nativo('prefs.ler', [key, 'String']);
  int? getInt(String key) => __nativo('prefs.ler', [key, 'int']);
  double? getDouble(String key) => __nativo('prefs.ler', [key, 'double']);
  bool? getBool(String key) => __nativo('prefs.ler', [key, 'bool']);
  List<String>? getStringList(String key) => __nativo('prefs.ler', [key, 'List<String>']);
  bool containsKey(String key) => __nativo('prefs.tem', [key]);
  Future<bool> setString(String key, String value) => __nativo('prefs.gravar', [key, value]);
  Future<bool> setInt(String key, int value) => __nativo('prefs.gravar', [key, value]);
  Future<bool> setDouble(String key, double value) => __nativo('prefs.gravar', [key, value]);
  Future<bool> setBool(String key, bool value) => __nativo('prefs.gravar', [key, value]);
  Future<bool> setStringList(String key, List<String> value) => __nativo('prefs.gravar', [key, value]);
  Future<bool> remove(String key) => __nativo('prefs.tirar', [key]);
  Future<bool> clear() => __nativo('prefs.limpar', []);
}
`;

/**
 * O `permission_handler`: pedir a licença de notificar no Android 13 e no
 * iPhone. No pacote de verdade `request()` e `isGranted` são extensões;
 * aqui são membros, que se escrevem do mesmo jeito.
 */
export const PERMISSION_HANDLER = `
class PermissionStatus {
  final String __nome;
  const PermissionStatus.__(this.__nome);
  static const PermissionStatus denied = PermissionStatus.__('denied');
  static const PermissionStatus granted = PermissionStatus.__('granted');
  static const PermissionStatus permanentlyDenied = PermissionStatus.__('permanentlyDenied');
  static PermissionStatus __de(String nome) => nome == 'granted' ? granted : nome == 'permanentlyDenied' ? permanentlyDenied : denied;
  bool get isGranted => __nome == 'granted';
  bool get isDenied => __nome == 'denied';
  bool get isPermanentlyDenied => __nome == 'permanentlyDenied';
  @override
  String toString() => 'PermissionStatus.$__nome';
}

class Permission {
  final String __nome;
  const Permission.__(this.__nome);
  static const Permission notification = Permission.__('notification');
  Future<PermissionStatus> request() async => PermissionStatus.__de(await __nativo('permissao.pedir', [__nome]));
  Future<PermissionStatus> get status async => PermissionStatus.__de(await __nativo('permissao.estado', [__nome]));
}

Future<bool> openAppSettings() => __nativo('permissao.ajustes', []);
`;

/**
 * O `flutter_local_notifications`: a notificação local, com o canal do
 * Android criado pelo próprio pacote na primeira vez que ela aparece.
 */
export const NOTIFICACOES_LOCAIS = `
class AndroidInitializationSettings {
  final String defaultIcon;
  const AndroidInitializationSettings(this.defaultIcon);
}

class DarwinInitializationSettings {
  const DarwinInitializationSettings();
}

class InitializationSettings {
  final AndroidInitializationSettings? android;
  final DarwinInitializationSettings? iOS;
  const InitializationSettings({this.android, this.iOS});
}

class Importance {
  final int value;
  const Importance(this.value);
  static const Importance low = Importance(2);
  static const Importance defaultImportance = Importance(3);
  static const Importance high = Importance(4);
  static const Importance max = Importance(5);
}

class Priority {
  final int value;
  const Priority(this.value);
  static const Priority low = Priority(-1);
  static const Priority defaultPriority = Priority(0);
  static const Priority high = Priority(1);
  static const Priority max = Priority(2);
}

class AndroidNotificationDetails {
  final String channelId;
  final String channelName;
  final String? channelDescription;
  final Importance importance;
  final Priority priority;
  const AndroidNotificationDetails(this.channelId, this.channelName, {this.channelDescription, this.importance = Importance.defaultImportance, this.priority = Priority.defaultPriority});
}

class DarwinNotificationDetails {
  const DarwinNotificationDetails();
}

class NotificationDetails {
  final AndroidNotificationDetails? android;
  final DarwinNotificationDetails? iOS;
  const NotificationDetails({this.android, this.iOS});
}

class FlutterLocalNotificationsPlugin {
  Future<bool?> initialize(InitializationSettings initializationSettings) => __nativo('notif.inicializar', []);
  Future<void> show(int id, String? title, String? body, NotificationDetails? notificationDetails) => __nativo('notif.mostrar', [id, title, body]);
  Future<void> cancelAll() => __nativo('notif.cancelar', []);
}
`;
