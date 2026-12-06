/*
  Os programas que conferem o aparelho do Flutter — a licença de notificar,
  a notificação local e a largura da tela. Moram fora do teste porque duas
  travas os leem: a do simulador (`appFlutter.test.ts`) e a do Flutter de
  verdade (`flutterDeVerdade.test.ts`). Cada um é o `lib/main.dart` inteiro;
  o `pubspec.yaml` é o de `PUBSPEC_DO_APARELHO`.
*/

/** O `pubspec.yaml` com os dois pacotes do aparelho, nas versões que o CI confere. */
export const PUBSPEC_DO_APARELHO = `name: clube
description: O aplicativo do clube.
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: '>=3.5.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  permission_handler: ^11.3.1
  flutter_local_notifications: ^17.2.4

flutter:
  uses-material-design: true
`;

/** Pedir a licença, e só então mostrar a notificação. */
export const LEMBRETE_FLUTTER = `import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:permission_handler/permission_handler.dart';

final notificacoes = FlutterLocalNotificationsPlugin();

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await notificacoes.initialize(const InitializationSettings(
    android: AndroidInitializationSettings('@mipmap/ic_launcher'),
    iOS: DarwinInitializationSettings(),
  ));
  runApp(const MaterialApp(home: Lembrete()));
}

class Lembrete extends StatefulWidget {
  const Lembrete({super.key});

  @override
  State<Lembrete> createState() => _LembreteState();
}

class _LembreteState extends State<Lembrete> {
  String aviso = '';

  Future<void> lembrar() async {
    final status = await Permission.notification.request();
    if (!status.isGranted) {
      setState(() => aviso = 'Sem licença');
      return;
    }
    await notificacoes.show(
      1,
      'Reunião',
      'Sábado, 9h',
      const NotificationDetails(android: AndroidNotificationDetails('avisos', 'Avisos do clube')),
    );
    setState(() => aviso = 'Avisado');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          Text(aviso),
          ElevatedButton(onPressed: lembrar, child: const Text('Lembrar')),
        ],
      ),
    );
  }
}
`;

/** A largura da tela: de 600 para cima é tablet, e a tela muda de arranjo. */
export const ARRANJO_FLUTTER = `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Arranjo()));

class Arranjo extends StatelessWidget {
  const Arranjo({super.key});

  @override
  Widget build(BuildContext context) {
    final largura = MediaQuery.of(context).size.width;
    return Scaffold(
      body: Text(largura >= 600 ? 'Duas colunas' : 'Uma coluna'),
    );
  }
}
`;
