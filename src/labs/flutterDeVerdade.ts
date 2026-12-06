import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

/**
 * O `flutter analyze` de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `dartDeVerdade.ts`: o Flutter não vem com
 * a plataforma, o `ci.yml` o instala e liga `EXIGE_FLUTTER`, e aí a
 * conferência é obrigatória — `flutterDisponivel` reprova quando a variável
 * está ligada e o `flutter` não está, para a trava nunca passar por não ter
 * olhado.
 *
 * Ele confere a **análise**, e não a tela: rodar o aplicativo pediria um
 * aparelho. É o que importa aqui — a biblioteca do Flutter da plataforma é
 * escrita à mão, e a análise de verdade é o que garante que a lição não
 * ensina um widget, um parâmetro ou um `required` que o Flutter não tem.
 */

let disponivel: boolean | null = null;

export function flutterDisponivel(): boolean {
  if (disponivel !== null) return disponivel;
  try {
    execFileSync('flutter', ['--version'], { stdio: 'ignore', timeout: 120000 });
    disponivel = true;
  } catch {
    disponivel = false;
  }
  if (!disponivel && process.env.EXIGE_FLUTTER) {
    throw new Error('O Flutter de verdade precisa estar instalado no CI: é contra ele que a biblioteca da CC-MB002 é conferida. Veja o passo "Flutter" do ci.yml.');
  }
  return disponivel;
}

const PUBSPEC = `name: conferencia
publish_to: 'none'
environment:
  sdk: '>=3.5.0 <4.0.0'
dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.2
  shared_preferences: ^2.3.2
  permission_handler: ^11.3.1
  flutter_local_notifications: ^17.2.4
`;

/**
 * Analisa vários projetos de uma vez, cada um numa pasta de `lib/`, e
 * devolve os erros de cada um — só os erros: aviso e dica não impedem de
 * rodar, e o simulador também não os dá.
 */
export function analisarNoFlutter(projetos: Record<string, Record<string, string>>): Record<string, string[]> {
  const dir = mkdtempSync(join(tmpdir(), 'flutter-de-verdade-'));
  try {
    writeFileSync(join(dir, 'pubspec.yaml'), PUBSPEC);
    writeFileSync(join(dir, 'analysis_options.yaml'), 'analyzer:\n  errors:\n    unused_import: ignore\n');
    for (const [nome, arquivos] of Object.entries(projetos)) {
      for (const [arquivo, conteudo] of Object.entries(arquivos)) {
        if (!arquivo.startsWith('lib/')) continue;
        const destino = join(dir, 'lib', nome, arquivo.slice(4));
        mkdirSync(dirname(destino), { recursive: true });
        writeFileSync(destino, conteudo);
      }
    }
    execFileSync('flutter', ['pub', 'get'], { cwd: dir, stdio: 'pipe', timeout: 300000 });
    let saida = '';
    try {
      saida = execFileSync('flutter', ['analyze', '--no-pub', '--no-fatal-infos', '--no-fatal-warnings'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 });
    } catch (e) {
      saida = (e as { stdout?: string }).stdout ?? '';
    }
    const erros: Record<string, string[]> = Object.fromEntries(Object.keys(projetos).map(n => [n, []]));
    for (const linha of saida.split('\n')) {
      const m = /^\s*error • (.*) • lib\/([^/]+)\/(\S+):(\d+):(\d+) • (\S+)/.exec(linha);
      if (m) (erros[m[2]] ??= []).push(`${m[3]}:${m[4]}:${m[5]} ${m[1]} (${m[6]})`);
    }
    return erros;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
