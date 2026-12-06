/**
 * As bibliotecas que o Dart da plataforma conhece além do núcleo, escritas
 * no próprio Dart.
 *
 * Escrever `Duration`, `Timer` ou o `Text` do Flutter em Dart, e não em
 * TypeScript, é o que deixa o analisador conferir quem as usa do mesmo jeito
 * que confere as classes de quem estuda: um parâmetro nomeado que não existe,
 * um `required` esquecido, o `build` que um `StatelessWidget` não implementou
 * — tudo sai pela mesma conta, com a mesma mensagem do compilador. Uma
 * tabela de tipos escrita à parte seria uma segunda fonte, e discordaria da
 * primeira no primeiro ajuste.
 *
 * O que não se escreve em Dart — o relógio, a rede, o disco, a tela — passa
 * por `__nativo`, que só estes arquivos podem chamar.
 *
 * Os nomes com dois sublinhados no começo são internos: quem estuda não os
 * escreve, e nenhum programa da vereda colide com eles.
 */

import { HTTP, MATERIAL, SHARED_PREFERENCES, PERMISSION_HANDLER, NOTIFICACOES_LOCAIS } from './bibliotecasFlutter';

const CORE = `
class Duration {
  final int __micro;
  const Duration({int days = 0, int hours = 0, int minutes = 0, int seconds = 0, int milliseconds = 0, int microseconds = 0})
      : __micro = ((((days * 24 + hours) * 60 + minutes) * 60 + seconds) * 1000 + milliseconds) * 1000 + microseconds;
  int get inMicroseconds => __micro;
  int get inMilliseconds => __micro ~/ 1000;
  int get inSeconds => __micro ~/ 1000000;
  int get inMinutes => __micro ~/ 60000000;
  int get inHours => __micro ~/ 3600000000;
  int get inDays => __micro ~/ 86400000000;
  @override
  String toString() {
    var micro = __micro;
    var sinal = '';
    if (micro < 0) {
      sinal = '-';
      micro = -micro;
    }
    final horas = micro ~/ 3600000000;
    final minutos = (micro ~/ 60000000) % 60;
    final segundos = (micro ~/ 1000000) % 60;
    final resto = micro % 1000000;
    return '$sinal$horas:\${minutos.toString().padLeft(2, '0')}:\${segundos.toString().padLeft(2, '0')}.\${resto.toString().padLeft(6, '0')}';
  }
}

class Uri {
  final String __texto;
  Uri.__(this.__texto);
  Uri.https(String authority, [String unencodedPath = '']) : __texto = 'https://$authority$unencodedPath';
  static Uri parse(String uri) => Uri.__(uri);
  @override
  String toString() => __texto;
}
`;

const ASYNC = `
class Timer {
  int __id = 0;
  Timer(Duration duration, void Function() callback) {
    __id = __nativo('timer.criar', [this, duration, callback, false]);
  }
  Timer.periodic(Duration duration, void Function(Timer) callback) {
    __id = __nativo('timer.criar', [this, duration, callback, true]);
  }
  void cancel() {
    __nativo('timer.cancelar', [__id]);
  }
  bool get isActive => __nativo('timer.ativo', [__id]);
}
`;

const CONVERT = `
dynamic jsonDecode(String source) => __nativo('json.decodificar', [source]);
String jsonEncode(Object? object) => __nativo('json.codificar', [object]);
`;

export const BIBLIOTECAS_DART: Record<string, string> = {
  'dart:core': CORE,
  'dart:async': ASYNC,
  'dart:convert': CONVERT,
  'package:flutter/material.dart': MATERIAL,
  'package:http/http.dart': HTTP,
  'package:shared_preferences/shared_preferences.dart': SHARED_PREFERENCES,
  'package:permission_handler/permission_handler.dart': PERMISSION_HANDLER,
  'package:flutter_local_notifications/flutter_local_notifications.dart': NOTIFICACOES_LOCAIS,
};

/** O nome do pacote de um `package:nome/arquivo.dart`. */
export function pacoteDe(uri: string): string | null {
  const m = /^package:([a-z0-9_]+)\//.exec(uri);
  return m ? m[1] : null;
}
