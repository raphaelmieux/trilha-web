import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Os mesmos programas num projeto Android de verdade, para as travas
 * compararem.
 *
 * O Android e o Compose da plataforma estão escritos à mão em
 * `bibliotecasAndroid.ts`, e uma biblioteca escrita à mão erra calada: um
 * parâmetro que o Compose não tem, um `import` de um pacote errado, uma
 * função que lá é de extensão e aqui não. Por isso o CI compila cada solução
 * de referência, cada modelo de laboratório e cada exemplo da teoria com o
 * Gradle, o plugin do Android e o Compose de verdade — e confere que o que o
 * simulador recusa o Kotlin de verdade também recusa.
 *
 * Só existe para os testes, como o `kotlinDeVerdade.ts`. O `ci.yml` instala o
 * Gradle e liga `EXIGE_ANDROID`; com a variável ligada, a conferência é
 * obrigatória. Fora do CI ela é pulada: o build baixa centenas de megabytes
 * do repositório do Google, e o SDK do Android não está em toda máquina.
 *
 * Os programas compilam **num build só**, cada um no seu pacote — o Gradle
 * leva um minuto para acordar, e são dezenas. O `package` de cada arquivo é
 * trocado pelo do caso, na mesma linha, para o número da linha das mensagens
 * continuar o do programa.
 */

/* As versões que o Android Studio Ladybug põe num projeto novo, com o Kotlin da vereda. */
const AGP = '8.7.3';
const KOTLIN = '2.0.21';
const BOM_DO_COMPOSE = '2024.10.01';

export function androidDisponivel(): boolean {
  const gradle = spawnSync('gradle', ['--version'], { encoding: 'utf8', timeout: 120000 });
  const temSdk = !!(process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT);
  const ok = !gradle.error && gradle.status === 0 && temSdk;
  if (process.env.EXIGE_ANDROID && !ok) {
    throw new Error('O Gradle e o SDK do Android precisam estar no CI: é contra eles que o Android da CC-MB003 é conferido. Veja o passo "Android" do ci.yml.');
  }
  return ok && !!process.env.EXIGE_ANDROID;
}

/** Um programa: os arquivos dele, pelo nome, todos no pacote `br.clube.app`. */
export type ProgramaAndroid = Record<string, string>;

const PROJETO: Record<string, string> = {
  'settings.gradle.kts': `pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositories { google(); mavenCentral() }
}
rootProject.name = "conferencia"
include(":app")
`,
  'gradle.properties': `android.useAndroidX=true
org.gradle.jvmargs=-Xmx3g
kotlin.code.style=official
`,
  'build.gradle.kts': `plugins {
    id("com.android.application") version "${AGP}" apply false
    id("org.jetbrains.kotlin.android") version "${KOTLIN}" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "${KOTLIN}" apply false
}
`,
  'app/build.gradle.kts': `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "br.clube.conferencia"
    compileSdk = 35
    defaultConfig {
        applicationId = "br.clube.conferencia"
        minSdk = 24
        targetSdk = 35
    }
    buildFeatures { compose = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation(platform("androidx.compose:compose-bom:${BOM_DO_COMPOSE}"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
}
`,
  'app/src/main/AndroidManifest.xml': `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="Conferência" />
</manifest>
`,
};

export interface ResultadoDoAndroid {
  /** As linhas `e:` do compilador de cada programa, com o caminho reduzido ao nome do arquivo. */
  erros: string[][];
  /** A saída inteira do Gradle, para o relatório quando algo der errado fora dos programas. */
  saida: string;
  /**
   * O Gradle terminou com sucesso. É ele, e não a ausência de linhas `e:`, que diz que tudo compilou:
   * um build que falhasse antes de compilar — uma dependência que não baixou, um SDK que faltou —
   * não teria erro de programa nenhum, e o "nenhum erro" passaria por aprovação.
   */
  ok: boolean;
}

/** Compila todos os programas num build só, e devolve os erros de cada um. */
export function compilarNoAndroid(programas: ProgramaAndroid[]): ResultadoDoAndroid {
  const dir = mkdtempSync(join(tmpdir(), 'android-de-verdade-'));
  try {
    for (const [nome, texto] of Object.entries(PROJETO)) {
      mkdirSync(join(dir, nome, '..'), { recursive: true });
      writeFileSync(join(dir, nome), texto);
    }
    programas.forEach((p, i) => {
      const pasta = join(dir, 'app/src/main/java/caso', `c${i}`);
      mkdirSync(pasta, { recursive: true });
      for (const [nome, fonte] of Object.entries(p)) {
        writeFileSync(join(pasta, nome.split('/').pop()!), fonte.replace(/^package br\.clube\.app$/m, `package caso.c${i}`));
      }
    });
    let saida = '';
    let ok = true;
    try {
      saida = execFileSync('gradle', ['-p', dir, ':app:compileDebugKotlin', '--console=plain', '--no-daemon', '-q'],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 1500000 });
    } catch (e) {
      const x = e as { stdout?: string; stderr?: string };
      saida = `${x.stdout ?? ''}${x.stderr ?? ''}`;
      ok = false;
    }
    const erros: string[][] = programas.map(() => []);
    for (const linha of saida.split('\n')) {
      const m = /^e: file:\/\/.*\/caso\/c(\d+)\/([^/:]+):(\d+):(\d+) (.*)$/.exec(linha);
      if (m) erros[Number(m[1])].push(`${m[2]}:${m[3]}:${m[4]} ${m[5].split(`caso.c${m[1]}.`).join('')}`);
    }
    return { erros, saida, ok };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
