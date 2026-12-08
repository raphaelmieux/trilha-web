import { AppAndroid, MANIFESTO, GRADLE, compilarAndroid, lerManifesto, type ProjetoAndroid, type OpcoesDoAndroid } from './appAndroid';
import { compilarKotlin, executarProgramaKotlin } from './kotlinSimulado';
import type { NoDeTela } from './appFlutter';
import { andamentoDaEscolha } from './andamentoDoConjunto';

/**
 * Os nove laboratórios da CC-MB003.
 *
 * ── Um projeto do Android Studio, de verdade ─────────────────────────────
 * Do segundo em diante, cada um abre o arranjo que o assistente de projeto
 * deixa: o manifesto, o `build.gradle.kts` do módulo e a `MainActivity.kt`
 * no pacote, e às vezes um `Dados.kt` com o que a tela mostra, só de
 * leitura. O manifesto se escreve, porque é lá que moram o nome do app e as
 * permissões — metade do requisito 2.3 e do 2.4.
 *
 * ── A tarefa se confere rodando o aplicativo ─────────────────────────────
 * É a regra da CC-MB002: cada meta abre o aplicativo do zero (`AppAndroid`),
 * toca, digita, gira o aparelho, manda para o segundo plano, deixa o sistema
 * encerrar o processo, responde à caixa de permissão, mexe no sensor do
 * emulador, e lê o que ficou na tela. Há muitos programas certos para a mesma
 * tela, e o que se confere é a tela.
 *
 * A **variante** troca o `Dados.kt` antes de abrir: quem escreveu as três
 * unidades à mão acerta a lição e erra a de quatro.
 *
 * ── Cada laboratório tem a sua armadilha, e ela acontece de verdade ──────
 * O contador sem `mutableStateOf`, que conta e não redesenha; o nome no
 * `remember`, que some ao girar; a câmera aberta com a permissão declarada e
 * não concedida, que derruba o app; o sensor registrado no `onCreate` e nunca
 * desregistrado, que acumula um ouvinte a cada rotação. Nenhuma é inventada
 * pela plataforma: saem do hospedeiro, como sairiam no aparelho.
 */

export type LicaoDaCcMb003 =
  | 'kotlin' | 'projeto' | 'interface' | 'estado' | 'ciclo'
  | 'permissao' | 'sensor' | 'comparar' | 'final';

/** O emulador criado no gerenciador de dispositivos. */
export interface Emulador { aparelho: string; api: number }

/** O que se escolheu no assistente de projeto novo. */
export interface Assistente { modelo: string; nome: string; pacote: string; minSdk: number }

export type Classificacao = 'vantagem' | 'desvantagem' | 'mito';

export interface ContextoDoAndroid {
  /** Os arquivos como estavam na última execução. */
  arquivos: ProjetoAndroid;
  /** O emulador em que se roda; nas lições que não o criam, ele já vem pronto. */
  emulador: Emulador | null;
  /** Os arquivos da última vez que o app chegou ao emulador, ou `null`. */
  rodadoNoEmulador: string | null;
  assistente: Assistente | null;
  caderno: Record<string, Classificacao | undefined>;
}

export interface MetaDeAndroid {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoAndroid) => boolean;
  motivo?: (ctx: ContextoDoAndroid) => string | undefined;
  /** Quanto já confere, nas tarefas de marcar um conjunto exato — ver `andamentoDoConjunto.ts`. */
  andamento?: (ctx: ContextoDoAndroid) => string;
  /** Uma dica por item errado, pedida na moldura — ver `dicasDaTarefa.ts`. */
  dicas?: (ctx: ContextoDoAndroid) => string[];
}

export interface DefinicaoDaLicaoDeAndroid {
  projeto: string;
  /** O que existe ao abrir. Na lição do projeto novo, nada: o assistente é que cria. */
  arquivos: ProjetoAndroid;
  editaveis: string[];
  abre: string;
  /** Sem emulador, sem celular: o terminal com o `kotlinc`, como no `dart run`. */
  console?: { entrada: string[] };
  /** O caderno da plataforma, sem projeto nenhum. */
  caderno?: boolean;
  /** A lição começa sem projeto e sem emulador. */
  assistente?: boolean;
  /** Os controles estendidos do emulador que a lição usa. */
  controles?: ('luz' | 'permissoes')[];
  metas: MetaDeAndroid[];
}

export const assinaturaDoProjeto = (p: ProjetoAndroid) => JSON.stringify(Object.keys(p).sort().map(k => [k, p[k]]));
export const projetoDaAssinatura = (s: string): ProjetoAndroid => Object.fromEntries(JSON.parse(s) as [string, string][]);

/* ────────────────────────────────────────────────────────────────────────
   Ferramentas das metas
   ──────────────────────────────────────────────────────────────────────── */

export const PACOTE = 'br.clube.app';
export const ATIVIDADE = 'app/src/main/java/br/clube/app/MainActivity.kt';
export const DADOS = 'app/src/main/java/br/clube/app/Dados.kt';

export const compila = (ctx: ContextoDoAndroid) => compilarAndroid(ctx.arquivos).ok;
const naoCompila = 'O projeto não compila: o erro está na aba Build.';

/** O aplicativo aberto do zero, com o projeto de agora (ou a variante). */
export function abrir(ctx: ContextoDoAndroid, opcoes: OpcoesDoAndroid & { dados?: string } = {}): AppAndroid | null {
  if (!compila(ctx)) return null;
  const projeto = opcoes.dados === undefined ? ctx.arquivos : { ...ctx.arquivos, [DADOS]: opcoes.dados };
  const app = new AppAndroid(projeto, opcoes);
  app.abrir();
  return app.estado === 'aberto' ? app : null;
}

const filhosDe = (n: NoDeTela): NoDeTela[] => Object.values(n.filhos).flatMap(f => (Array.isArray(f) ? f : f ? [f] : []));
export function nosDe(n: NoDeTela | null): NoDeTela[] {
  if (!n) return [];
  return [n, ...filhosDe(n).flatMap(nosDe)];
}
const textosDe = (n: NoDeTela | null) => nosDe(n).filter(x => x.tipo === 'Text').map(x => String(x.props.texto));

/** O título da barra do alto. */
export function tituloDaBarra(app: AppAndroid): string | null {
  const barra = nosDe(app.arvore()).find(n => n.tipo === 'AppBar');
  return barra ? textosDe(barra.filhos.title as NoDeTela | null)[0] ?? null : null;
}

/** Os textos da tela, fora a barra do alto e as caixas. */
export function textosDaTela(app: AppAndroid): string[] {
  const raiz = app.arvore()?.filhos.tela as NoDeTela | null;
  const barras = new Set(nosDe(raiz).filter(n => n.tipo === 'AppBar').flatMap(nosDe));
  return nosDe(raiz).filter(n => n.tipo === 'Text' && !barras.has(n)).map(n => String(n.props.texto));
}

/** Os cartões da tela, cada um com os textos de dentro. */
export const cartoes = (app: AppAndroid) => nosDe(app.arvore()).filter(n => n.tipo === 'Card').map(textosDe);

export const tocarTexto = (app: AppAndroid, texto: string) => {
  const id = app.acharTocavel(texto);
  if (!id) return false;
  app.tocar(id);
  return true;
};

const marcados = (app: AppAndroid) => nosDe(app.arvore()).filter(n => n.tipo === 'Checkbox').map(n => !!n.props.marcado);
const caixasDeMarcar = (app: AppAndroid) => app.tocaveis().filter(t => t.tipo === 'Checkbox');
const dialogoDoApp = (app: AppAndroid) => ((app.arvore()?.filhos.dialogos as NoDeTela[]) ?? []).find(d => !d.id.startsWith('sistema:')) ?? null;
/* Funções, e não leitura direta: depois de um `if` o TypeScript estreita o campo e não sabe que tocar o muda. */
const caixa = (app: AppAndroid) => app.dialogo?.k ?? null;
const ouvintes = (app: AppAndroid) => app.ouvintesRegistrados;
const logs = (app: AppAndroid, tag: string) => app.logcat.filter(l => l.tag === tag).map(l => l.texto);

const textoKotlin = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$')}"`;

/* ────────────────────────────────────────────────────────────────────────
   O projeto do Android Studio
   ──────────────────────────────────────────────────────────────────────── */

export const manifestoDoApp = (rotulo: string, permissoes: string[] = [], comAtividade = true) => `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
${permissoes.map(p => `\n    <uses-permission android:name="${p}" />\n`).join('')}
    <application
        android:allowBackup="true"
        android:label="${rotulo}"
        android:supportsRtl="true">${comAtividade ? `
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />

                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>` : ''}
    </application>

</manifest>
`;

export const gradleDoApp = (pacote: string, minSdk = 24) => `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "${pacote}"
    compileSdk = 35

    defaultConfig {
        applicationId = "${pacote}"
        minSdk = ${minSdk}
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.material3)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
}
`;

/** A `MainActivity.kt` que o modelo Empty Activity escreve. */
export const atividadeVazia = (pacote: string) => `package ${pacote}

import android.os.Bundle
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
        setContent {
            Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                Greeting(
                    name = "Android",
                    modifier = Modifier.padding(innerPadding)
                )
            }
        }
    }
}

@Composable
fun Greeting(name: String, modifier: Modifier = Modifier) {
    Text(
        text = "Hello $name!",
        modifier = modifier
    )
}
`;

/**
 * Os modelos que o assistente oferece, e o que cada um cria. O Android Studio
 * tem mais — os de tela em XML, o jeito antigo —, e eles ficam de fora porque
 * o simulador não desenha XML: oferecê-los criaria um projeto que não abre.
 */
export const MODELOS_DO_ASSISTENTE = [
  { id: 'empty', nome: 'Empty Activity', descricao: 'Uma atividade com uma tela em Compose.' },
  { id: 'none', nome: 'No Activity', descricao: 'Só o projeto, sem atividade nenhuma.' },
] as const;

export const NIVEIS_DE_API = [
  { api: 21, nome: 'API 21 ("Lollipop"; Android 5.0)', alcance: '99,6%' },
  { api: 24, nome: 'API 24 ("Nougat"; Android 7.0)', alcance: '98,6%' },
  { api: 29, nome: 'API 29 ("Q"; Android 10.0)', alcance: '90,9%' },
  { api: 34, nome: 'API 34 ("UpsideDownCake"; Android 14.0)', alcance: '41,4%' },
];

/** Cria os arquivos que o assistente cria. */
export function projetoDoAssistente(a: Assistente): ProjetoAndroid {
  const pasta = a.pacote.replace(/\./g, '/');
  const p: ProjetoAndroid = {
    [MANIFESTO]: manifestoDoApp(a.nome, [], a.modelo === 'empty'),
    [GRADLE]: gradleDoApp(a.pacote, a.minSdk),
  };
  if (a.modelo === 'empty') p[`app/src/main/java/${pasta}/MainActivity.kt`] = atividadeVazia(a.pacote);
  return p;
}

/** O projeto de um exemplo da teoria: a atividade dele, num projeto com o manifesto e o Gradle de sempre. */
export const projetoDoExemplo = (atividade: string): ProjetoAndroid => ({
  [MANIFESTO]: manifestoDoApp('Clube'), [GRADLE]: gradleDoApp(PACOTE), [ATIVIDADE]: atividade,
});

/** O pacote que o assistente propõe a partir do nome, como o Android Studio propõe. */
export const pacoteProposto = (nome: string) => `com.example.${nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '') || 'app'}`;

/* ────────────────────────────────────────────────────────────────────────
   Os dados das lições
   ──────────────────────────────────────────────────────────────────────── */

export const UNIDADES = [
  { nome: 'Águia', conselheiro: 'Tia Rute', pontos: 120 },
  { nome: 'Falcão', conselheiro: 'Tio Márcio', pontos: 95 },
  { nome: 'Tucano', conselheiro: 'Tia Lúcia', pontos: 110 },
];
export const UNIDADES_DA_VARIANTE = [
  { nome: 'Arara', conselheiro: 'Tio Samuel', pontos: 88 },
  { nome: 'Jaguar', conselheiro: 'Tia Cleide', pontos: 102 },
  { nome: 'Onça', conselheiro: 'Tio Ronaldo', pontos: 76 },
  { nome: 'Lobo', conselheiro: 'Tia Marta', pontos: 91 },
];
export const dadosDasUnidades = (us: typeof UNIDADES) => `package ${PACOTE}

// As unidades do clube, como a secretaria as manda.

data class Unidade(val nome: String, val conselheiro: String, val pontos: Int)

val unidades = listOf(
${us.map(u => `    Unidade(${textoKotlin(u.nome)}, ${textoKotlin(u.conselheiro)}, ${u.pontos}),`).join('\n')}
)
`;

export const MEMBROS = ['Ana Clara', 'Bia Souza', 'Caio Lima', 'Davi Rocha'];
export const MEMBROS_DA_VARIANTE = ['Elisa Prado', 'Felipe Dias', 'Gabi Nunes', 'Heitor Reis', 'Íris Melo'];
export const dadosDosMembros = (ms: string[]) => `package ${PACOTE}

// Os membros da unidade, da chamada da secretaria.

val membros = listOf(
${ms.map(m => `    ${textoKotlin(m)},`).join('\n')}
)
`;

const CABECALHO = `package ${PACOTE}
`;

/* ────────────────────────────────────────────────────────────────────────
   1. Do Dart ao Kotlin — o console
   ──────────────────────────────────────────────────────────────────────── */

export const PRINCIPAL_DO_CONSOLE = 'Main.kt';

export const KOTLIN = `// O quadro da gincana, em Kotlin
//
// Este programa não compila: o Kotlin confere tudo antes de rodar, como o
// Dart. Leia o erro no terminal e conserte.
//
// Depois:
//   1. escreva Unidade como data class;
//   2. para cada unidade, escreva uma linha assim:
//        Águia: 120 pts (Ouro)
//      com a medalha decidida por um when: 110 ou mais é Ouro, 100 ou mais
//      é Prata, o resto é Bronze;
//   3. depois do total, leia um nome com readlnOrNull() e escreva:
//        Tucano tem 110 pontos
//      e, se a unidade não existir — ou se não vier linha nenhuma:
//        Unidade não encontrada
//      Use ?. e ?: para isso, e não o !!.

class Unidade(val nome: String, val pontos: Int)

fun main() {
    val unidades = listOf(
        Unidade("Águia", 120),
        Unidade("Falcão", 95),
        Unidade("Tucano", 110),
    )
    val total = 0
    for (u in unidades) {
        total = total + u.pontos
    }
    println("Total: $total")
}
`;

/** Os nós de uma árvore lida, de qualquer forma: o que se procura é um `k` ou um modificador. */
function nosDaArvore(x: unknown, teste: (o: Record<string, unknown>) => boolean, achados: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(x)) { for (const y of x) nosDaArvore(y, teste, achados); return achados; }
  if (!x || typeof x !== 'object') return achados;
  const o = x as Record<string, unknown>;
  if (teste(o)) achados.push(o);
  for (const [k, v] of Object.entries(o)) if (k !== 'fonte') nosDaArvore(v, teste, achados);
  return achados;
}

export function lerConsole(ctx: ContextoDoAndroid) {
  const fonte = ctx.arquivos[PRINCIPAL_DO_CONSOLE] ?? '';
  const leitura = compilarKotlin({ [PRINCIPAL_DO_CONSOLE]: fonte });
  return { fonte, leitura, ok: !leitura.problemas.length };
}
const rodarConsole = (ctx: ContextoDoAndroid, entrada: string[]) =>
  executarProgramaKotlin({ [PRINCIPAL_DO_CONSOLE]: ctx.arquivos[PRINCIPAL_DO_CONSOLE] ?? '' }, PRINCIPAL_DO_CONSOLE, entrada);
const linhasDe = (s: string) => s.split('\n').filter(Boolean);

export const QUADRO = ['Águia: 120 pts (Ouro)', 'Falcão: 95 pts (Bronze)', 'Tucano: 110 pts (Ouro)', 'Total: 325'];

function metasDoKotlin(): MetaDeAndroid[] {
  const quadroCerto = (ctx: ContextoDoAndroid) => {
    const r = rodarConsole(ctx, ['Tucano']);
    return !r.erro && QUADRO.every((l, i) => linhasDe(r.saida)[i] === l);
  };
  return [
    {
      id: 'compila',
      titulo: 'O programa compila e roda',
      passos: [
        "Leia o erro no terminal: \"'val' cannot be reassigned\" quer dizer que um val não pode receber outro valor depois de criado.",
        'O total muda dentro do laço, então ele precisa ser var: troque val total = 0 por var total = 0.',
      ],
      feita: ctx => lerConsole(ctx).ok && !rodarConsole(ctx, []).erro,
    },
    {
      id: 'dataClass',
      titulo: 'Unidade é uma data class',
      passos: ['Escreva data antes de class: data class Unidade(val nome: String, val pontos: Int).',
        'A data class ganha de graça o toString, o equals e o copy — experimente println(unidades[0]).'],
      feita: ctx => {
        const { leitura, ok } = lerConsole(ctx);
        return ok && nosDaArvore(leitura.arquivos, o => o.nome === 'Unidade' && Array.isArray(o.modificadores) && (o.modificadores as string[]).includes('data')).length > 0;
      },
    },
    {
      id: 'quadro',
      titulo: 'O quadro mostra cada unidade com a medalha, decidida por um when',
      passos: [
        'Dentro do for, decida a medalha com um when sem argumento:',
        'val medalha = when { u.pontos >= 110 -> "Ouro"; u.pontos >= 100 -> "Prata"; else -> "Bronze" } — um ramo por linha.',
        'Escreva a linha com um modelo de texto: println("${u.nome}: ${u.pontos} pts ($medalha)").',
        'O println do total continua depois do laço.',
      ],
      feita: ctx => quadroCerto(ctx) && nosDaArvore(lerConsole(ctx).leitura.arquivos, o => o.k === 'quando').length > 0,
      motivo: ctx => (quadroCerto(ctx) ? 'O quadro está certo, mas a medalha não sai de um when.' : undefined),
    },
    {
      id: 'busca',
      titulo: 'A busca diz os pontos da unidade, ou que ela não existe',
      passos: [
        'Depois do total, leia: val procurado = readlnOrNull() — ela devolve String?, porque a entrada pode acabar.',
        'Procure: val achada = unidades.find { it.nome == procurado } — também anulável, porque pode não achar.',
        'Escreva com ?. e ?: : println(achada?.let { "${it.nome} tem ${it.pontos} pontos" } ?: "Unidade não encontrada").',
      ],
      feita: ctx => {
        const casos: [string[], string][] = [
          [['Tucano'], 'Tucano tem 110 pontos'], [['Falcão'], 'Falcão tem 95 pontos'],
          [['Arara'], 'Unidade não encontrada'], [[], 'Unidade não encontrada'],
        ];
        return casos.every(([entrada, esperado]) => {
          const r = rodarConsole(ctx, entrada);
          const linhas = linhasDe(r.saida);
          return !r.erro && linhas[linhas.length - 1] === esperado;
        });
      },
    },
    {
      id: 'semExclamacao',
      titulo: 'O nulo é tratado com ?. e ?:, sem o !!',
      passos: [
        'O !! diz ao compilador "confie em mim, não é nulo" — e, quando é, o programa cai com NullPointerException.',
        'Troque cada !! por ?. (só continua se não for nulo) e ?: (o valor quando é nulo).',
      ],
      feita: ctx => {
        const { leitura, ok } = lerConsole(ctx);
        if (!ok) return false;
        const bang = nosDaArvore(leitura.arquivos, o => o.k === 'posfixo' && o.op === '!!').length;
        const elvis = nosDaArvore(leitura.arquivos, o => o.k === 'elvis').length;
        return bang === 0 && elvis > 0 && !rodarConsole(ctx, []).erro;
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   2. O projeto, o manifesto e o emulador
   ──────────────────────────────────────────────────────────────────────── */

function metasDoProjeto(): MetaDeAndroid[] {
  const doAssistente = (ctx: ContextoDoAndroid) => ctx.assistente;
  return [
    {
      id: 'criou',
      titulo: 'O projeto Clube, com Empty Activity e o pacote br.clube.app',
      passos: [
        'Clique em New Project. Escolha o modelo Empty Activity: é ele que cria uma atividade com tela em Compose.',
        'Em Name escreva Clube. O Package name vem como com.example.clube — troque por br.clube.app: ele é o nome do app no mundo, e não muda depois de publicado.',
        'Em Minimum SDK deixe a API 24, e clique em Finish.',
      ],
      feita: ctx => { const a = doAssistente(ctx); return !!a && a.modelo === 'empty' && a.nome === 'Clube' && a.pacote === PACOTE; },
      motivo: ctx => {
        const a = doAssistente(ctx);
        if (!a) return undefined;
        if (a.modelo !== 'empty') return 'Sem a Empty Activity o projeto não tem tela nenhuma para abrir.';
        if (a.pacote !== PACOTE) return `O pacote ficou ${a.pacote}.`;
        return undefined;
      },
    },
    {
      id: 'emulador',
      titulo: 'Um emulador criado, e o app rodando nele',
      passos: [
        'Abra o Device Manager (o ícone de celular na barra) e clique em Create Virtual Device.',
        'Escolha um aparelho e uma imagem do sistema, e conclua.',
        'Com o emulador escolhido, clique em Run (o triângulo verde).',
      ],
      feita: ctx => !!ctx.emulador && ctx.rodadoNoEmulador === assinaturaDoProjeto(ctx.arquivos),
    },
    {
      id: 'rotulo',
      titulo: 'O nome do app embaixo do ícone é Clube Pioneiros',
      passos: [
        'O nome que aparece embaixo do ícone é o android:label da tag <application>, no AndroidManifest.xml.',
        'Troque android:label="Clube" por android:label="Clube Pioneiros", rode de novo e volte para a tela inicial do emulador.',
      ],
      feita: ctx => lerManifesto(ctx.arquivos[MANIFESTO] ?? '').rotulo === 'Clube Pioneiros' && ctx.rodadoNoEmulador === assinaturaDoProjeto(ctx.arquivos),
    },
    {
      id: 'saudacao',
      titulo: 'A tela diz Olá, desbravador!',
      passos: [
        'A tela é desenhada pela função Greeting, chamada dentro do setContent.',
        'Troque o texto para "Olá, $name!" e chame Greeting(name = "desbravador", ...).',
      ],
      feita: ctx => { const app = abrir(ctx); return !!app && app.textos().includes('Olá, desbravador!'); },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'logcat',
      titulo: 'O Logcat mostra "Atividade criada", com a tag Clube',
      passos: [
        'Logo depois do super.onCreate(savedInstanceState), escreva: Log.d("Clube", "Atividade criada").',
        'O Log vem de android.util.Log: acrescente import android.util.Log em cima.',
        'Rode, e procure a linha no Logcat, embaixo do emulador.',
      ],
      feita: ctx => { const app = abrir(ctx); return !!app && logs(app, 'Clube').includes('Atividade criada'); },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   3. A interface com componentes nativos
   ──────────────────────────────────────────────────────────────────────── */

export const INTERFACE = `${CABECALHO}
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Text

// O quadro das unidades
//
// Os dados estão em Dados.kt, na lista unidades. Monte a tela assim:
//
//   - um Scaffold com uma TopAppBar cujo título é: Unidades
//   - um OutlinedTextField com o rótulo Buscar, que filtra a lista pelo
//     começo do nome (digitar "Fal" deixa só o Falcão)
//   - uma LazyColumn com um Card por unidade; dentro do Card, o nome e,
//     embaixo, os pontos assim: 120 pts
//
// Monte os cartões a partir da lista unidades — e não escrevendo cada um.

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            Text("Unidades")
        }
    }
}
`;

const pontosDe = (n: number) => `${n} pts`;

function metasDaInterface(): MetaDeAndroid[] {
  const confere = (app: AppAndroid | null, us: typeof UNIDADES) => {
    if (!app) return false;
    const cs = cartoes(app);
    return cs.length === us.length && us.every(u => cs.some(c => c.includes(u.nome) && c.includes(pontosDe(u.pontos))));
  };
  return [
    {
      id: 'barra',
      titulo: 'A barra do alto diz Unidades',
      passos: [
        'Troque o Text do setContent por um Scaffold: Scaffold(topBar = { TopAppBar(title = { Text("Unidades") }) }) { padding -> ... }.',
        'A TopAppBar ainda é experimental no Material 3: em cima da classe, escreva @OptIn(ExperimentalMaterial3Api::class) — ou numa função sua, com a tela.',
      ],
      feita: ctx => { const app = abrir(ctx); return !!app && tituloDaBarra(app) === 'Unidades'; },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'cartoes',
      titulo: 'Um cartão por unidade, com o nome e os pontos',
      passos: [
        'Dentro do Scaffold, uma LazyColumn(modifier = Modifier.padding(padding)) { items(unidades) { u -> ... } }.',
        'Para cada u: Card(modifier = Modifier.fillMaxWidth().padding(8.dp)) { Column(Modifier.padding(16.dp)) { Text(u.nome); Text("${u.pontos} pts") } }.',
        'Escreva a partir da lista unidades: a verificação troca os dados por outros.',
      ],
      feita: ctx => confere(abrir(ctx), UNIDADES) && confere(abrir(ctx, { dados: dadosDasUnidades(UNIDADES_DA_VARIANTE) }), UNIDADES_DA_VARIANTE),
    },
    {
      id: 'rola',
      titulo: 'Os cartões estão numa lista que rola',
      passos: ['A Column desenha tudo de uma vez; a LazyColumn desenha só o que aparece e rola. Os cartões vão dentro da LazyColumn.'],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        const lista = nosDe(app.arvore()).find(n => n.tipo === 'ListView');
        return !!lista && nosDe(lista).filter(n => n.tipo === 'Card').length === UNIDADES.length;
      },
    },
    {
      id: 'busca',
      titulo: 'Digitar no Buscar deixa só as unidades que começam assim',
      passos: [
        'Guarde o texto: var busca by remember { mutableStateOf("") }.',
        'OutlinedTextField(value = busca, onValueChange = { busca = it }, label = { Text("Buscar") }).',
        'Na lista, use unidades.filter { it.nome.startsWith(busca, ignoreCase = true) }.',
      ],
      feita: ctx => {
        const caso = (dados: string | undefined, termo: string, sobra: string[]) => {
          const app = abrir(ctx, { dados });
          const campo = app?.campos().find(c => c.rotulo === 'Buscar');
          if (!app || !campo) return false;
          app.digitar(campo.id, termo);
          const cs = cartoes(app);
          return cs.length === sobra.length && sobra.every(n => cs.some(c => c.includes(n)));
        };
        return caso(undefined, 'Fal', ['Falcão']) && caso(undefined, 'tu', ['Tucano'])
          && caso(dadosDasUnidades(UNIDADES_DA_VARIANTE), 'J', ['Jaguar']) && caso(undefined, 'Z', []);
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   4. O estado
   ──────────────────────────────────────────────────────────────────────── */

export const ESTADO = `${CABECALHO}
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
import androidx.compose.runtime.*

// A chamada da unidade
//
// Marque alguém: a caixa marca, mas "Presentes" continua em 0. Descubra por
// quê, e conserte.
//
// Depois:
//   - o botão Limpar desmarca todo mundo e volta a contagem para 0;
//   - o botão Saiu, em cada linha, tira a pessoa da lista — e as marcas dos
//     outros não podem pular de pessoa quando alguém sai.

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Chamada() }
    }
}

@Composable
fun Chamada() {
    val lista = remember { membros.toMutableStateList() }
    var presentes = 0
    Column {
        Text("Presentes: $presentes")
        Button(onClick = { }) { Text("Limpar") }
        LazyColumn {
            items(lista) { nome ->
                var marcado by remember { mutableStateOf(false) }
                Row {
                    Checkbox(checked = marcado, onCheckedChange = {
                        marcado = it
                        if (it) presentes++ else presentes--
                    })
                    Text(nome)
                    TextButton(onClick = { lista.remove(nome) }) { Text("Saiu") }
                }
            }
        }
    }
}
`;

const contagem = (app: AppAndroid) => textosDaTela(app).find(t => t.startsWith('Presentes:')) ?? null;

function metasDoEstado(): MetaDeAndroid[] {
  return [
    {
      id: 'conta',
      titulo: 'Marcar duas pessoas mostra Presentes: 2',
      passos: [
        'var presentes = 0 é uma variável comum: muda, e o Compose não fica sabendo — nada é redesenhado.',
        'O jeito mais simples é guardar quem está marcado num estado só, em cima: val marcados = remember { mutableStateListOf<String>() }.',
        'A caixa fica checked = nome in marcados, e o onCheckedChange põe ou tira o nome de marcados. A contagem é marcados.size.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        const cx = caixasDeMarcar(app);
        if (cx.length < 3) return false;
        app.tocar(cx[0].id);
        app.tocar(caixasDeMarcar(app)[2].id);
        return contagem(app) === 'Presentes: 2' && marcados(app).filter(Boolean).length === 2;
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'limpar',
      titulo: 'Limpar desmarca todo mundo e volta para Presentes: 0',
      passos: ['Com as marcas num estado só, o Limpar fica: Button(onClick = { marcados.clear() }) { Text("Limpar") }.',
        'Com a marca guardada em cada linha, o botão de fora não alcança nenhuma: é por isso que o estado sobe.'],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        app.tocar(caixasDeMarcar(app)[0].id);
        app.tocar(caixasDeMarcar(app)[1].id);
        if (contagem(app) !== 'Presentes: 2') return false;
        return tocarTexto(app, 'Limpar') && contagem(app) === 'Presentes: 0' && marcados(app).every(m => !m);
      },
    },
    {
      id: 'saiu',
      titulo: 'Quando alguém sai, as marcas ficam com as pessoas certas',
      passos: [
        'Se cada linha guarda a própria marca, dê a ela a chave da pessoa: items(lista, key = { it }) { ... }.',
        'Sem a chave, o Compose liga o estado à posição: tirando a primeira, a marca da segunda vai parar na terceira.',
        'Ao tirar alguém marcado, tire-o também da contagem.',
      ],
      feita: ctx => {
        const caso = (dados: string | undefined, nomes: string[]) => {
          const app = abrir(ctx, { dados });
          if (!app) return false;
          app.tocar(caixasDeMarcar(app)[1].id);
          if (!tocarTexto(app, 'Saiu')) return false;
          const linhas = textosDaTela(app).filter(t => nomes.includes(t));
          const ms = marcados(app);
          return linhas[0] === nomes[1] && ms[0] === true && ms.slice(1).every(m => !m) && contagem(app) === 'Presentes: 1';
        };
        return caso(undefined, MEMBROS) && caso(dadosDosMembros(MEMBROS_DA_VARIANTE), MEMBROS_DA_VARIANTE);
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   5. O ciclo de vida
   ──────────────────────────────────────────────────────────────────────── */

export const CICLO = `${CABECALHO}
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.*

// A inscrição do acampamento
//
// Digite um nome e gire o aparelho: o nome some. Inscreva duas pessoas e
// gire: as inscrições somem também.
//
// Conserte, e mostre o ciclo de vida no Logcat:
//   1. em cada um dos seis métodos do ciclo — onCreate, onStart, onResume,
//      onPause, onStop e onDestroy —, escreva Log.d("Ciclo", "<nome dele>");
//   2. o nome digitado sobrevive a girar e ao sistema encerrar o app em
//      segundo plano;
//   3. as inscrições sobrevivem a girar, guardadas num ViewModel.

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Inscricao() }
    }
}

@Composable
fun Inscricao() {
    var nome by remember { mutableStateOf("") }
    val inscritos = remember { mutableStateListOf<String>() }
    Column {
        OutlinedTextField(value = nome, onValueChange = { nome = it }, label = { Text("Nome") })
        Button(onClick = { inscritos.add(nome); nome = "" }) { Text("Inscrever") }
        Text("Inscritos: \${inscritos.size}")
        for (i in inscritos) Text(i)
    }
}
`;

export const SEIS = ['onCreate', 'onStart', 'onResume', 'onPause', 'onStop', 'onDestroy'];
const campoNome = (app: AppAndroid) => app.campos().find(c => c.rotulo === 'Nome') ?? null;

function inscrever(app: AppAndroid, nome: string) {
  const c = campoNome(app);
  if (!c) return false;
  app.digitar(c.id, nome);
  return tocarTexto(app, 'Inscrever');
}

function metasDoCiclo(): MetaDeAndroid[] {
  return [
    {
      id: 'logs',
      titulo: 'O Logcat mostra os seis métodos do ciclo, com a tag Ciclo',
      passos: [
        'Sobrescreva cada método na MainActivity: override fun onStart() { super.onStart(); Log.d("Ciclo", "onStart") } — e o mesmo para os outros.',
        'O super vem sempre primeiro: sem ele, o Android derruba o app com SuperNotCalledException.',
        'Rode, gire o aparelho e veja a ordem no Logcat: girar passa pelos seis.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        app.girar();
        const l = logs(app, 'Ciclo');
        const esperado = ['onCreate', 'onStart', 'onResume', 'onPause', 'onStop', 'onDestroy', 'onCreate', 'onStart', 'onResume'];
        return JSON.stringify(l) === JSON.stringify(esperado);
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'nomeGira',
      titulo: 'O nome digitado sobrevive a girar o aparelho',
      passos: [
        'Girar destrói a atividade e cria outra: o remember vai junto.',
        'Troque remember por rememberSaveable no nome: ele guarda o valor no pacote que o Android entrega à atividade nova.',
        'O rememberSaveable vem de androidx.compose.runtime.saveable.rememberSaveable.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        const c = app && campoNome(app);
        if (!app || !c) return false;
        app.digitar(c.id, 'Davi');
        app.girar();
        return campoNome(app)?.valor === 'Davi';
      },
    },
    {
      id: 'nomeProcesso',
      titulo: 'O nome sobrevive ao sistema encerrar o app em segundo plano',
      passos: [
        'Com o app em segundo plano, o Android pode encerrar o processo para liberar memória — sem chamar método nenhum.',
        'Ao voltar, ele cria a atividade de novo com o mesmo pacote salvo: o rememberSaveable volta, e só ele.',
        'Teste: digite, toque em Início, clique em Encerrar processo e abra o app de novo.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        const c = app && campoNome(app);
        if (!app || !c) return false;
        app.digitar(c.id, 'Davi');
        app.inicio();
        app.encerrarProcesso();
        app.abrir();
        return app.estado === 'aberto' && campoNome(app)?.valor === 'Davi';
      },
    },
    {
      id: 'listaGira',
      titulo: 'As inscrições sobrevivem a girar, guardadas num ViewModel',
      passos: [
        'Crie class Inscricoes : ViewModel() { val nomes = mutableStateListOf<String>() }.',
        'Na função da tela, receba-o: fun Inscricao(vm: Inscricoes = viewModel()) — e use vm.nomes no lugar da lista.',
        'O ViewModel atravessa a rotação; a lista no rememberSaveable não dá: o Android não sabe salvar uma SnapshotStateList no pacote, e o app cai.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !inscrever(app, 'Ana') || !inscrever(app, 'Bia')) return false;
        app.girar();
        const t = app.estado === 'aberto' ? textosDaTela(app) : [];
        return t.includes('Inscritos: 2') && t.includes('Ana') && t.includes('Bia')
          && ctx.arquivos[ATIVIDADE]?.includes('ViewModel()') === true;
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   6. A permissão da câmera
   ──────────────────────────────────────────────────────────────────────── */

const CAMERA = 'android.permission.CAMERA';

export const PERMISSAO = `${CABECALHO}
import android.Manifest
import android.graphics.Bitmap
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.graphics.asImageBitmap

// A foto da ficha
//
// O manifesto já declara a câmera (o app vai ler crachás com ela, depois).
// Toque em Tirar foto: o app cai. Veja o erro no Logcat.
//
// Conserte:
//   1. peça a permissão da câmera antes de abri-la, e abra só se vier sim;
//   2. se vier não, a ficha diz, num Text, por que a foto faz falta — a
//      frase precisa ter a palavra câmera;
//   3. se a pessoa já negou uma vez, mostre antes um AlertDialog explicando,
//      com um botão Continuar que faz o pedido de novo.

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Ficha() }
    }
}

@Composable
fun Ficha() {
    var foto by remember { mutableStateOf<Bitmap?>(null) }
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicturePreview()) { foto = it }
    Column {
        Text("Davi Rocha — Unidade Falcão")
        foto?.let { Image(bitmap = it.asImageBitmap(), contentDescription = "Foto da ficha") }
        Button(onClick = { camera.launch(null) }) { Text("Tirar foto") }
    }
}
`;

const textoComCamera = (app: AppAndroid) => textosDaTela(app).some(t => /câmera/i.test(t) && !/^Tirar foto$/.test(t));

function metasDaPermissao(): MetaDeAndroid[] {
  return [
    {
      id: 'pedeEMostra',
      titulo: 'Permitir abre a câmera, e a foto aparece na ficha',
      passos: [
        'Crie um segundo lançador, para o pedido: val pedir = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> if (ok) camera.launch(null) }.',
        'O botão passa a chamar pedir.launch(Manifest.permission.CAMERA).',
        'Rode, toque em Tirar foto, escolha Durante o uso do app e tire a foto.',
        'Pedir de novo uma permissão já concedida volta sim na hora, sem caixa nenhuma: o mesmo código serve a quem já deu.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !tocarTexto(app, 'Tirar foto') || caixa(app) !== 'permissao') return false;
        app.responderPermissao('durante');
        if (caixa(app) !== 'camera') return false;
        app.tirarFoto();
        if (app.estado !== 'aberto' || !app.temImagem()) return false;
        /* Quem já concedeu vai direto: pedir de novo volta sim na hora, sem caixa. */
        const outra = abrir(ctx, { permissoes: new Map([[CAMERA, 'concedida']]) });
        return !!outra && tocarTexto(outra, 'Tirar foto') && caixa(outra) === 'camera';
      },
      motivo: ctx => {
        const app = abrir(ctx);
        if (!compila(ctx)) return naoCompila;
        if (!app) return undefined;
        tocarTexto(app, 'Tirar foto');
        return app.estado === 'travou' ? 'O app caiu ao tocar em Tirar foto: veja a SecurityException no Logcat.' : undefined;
      },
    },
    {
      id: 'negar',
      titulo: 'Negar não derruba o app, e a ficha diz por que a câmera faz falta',
      passos: [
        'No lançador do pedido, trate o não: if (ok) camera.launch(null) else aviso = "Sem a câmera, a ficha fica sem foto."',
        'Guarde aviso num estado e mostre-o num Text.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !tocarTexto(app, 'Tirar foto') || caixa(app) !== 'permissao') return false;
        app.responderPermissao('negar');
        return app.estado === 'aberto' && caixa(app) === null && textoComCamera(app);
      },
    },
    {
      id: 'explica',
      titulo: 'Depois de uma recusa, o app explica antes de pedir de novo',
      passos: [
        'Antes de pedir, pergunte ao Android se vale explicar: ActivityCompat.shouldShowRequestPermissionRationale(atividade, Manifest.permission.CAMERA).',
        'A atividade vem do LocalContext.current as Activity (import android.app.Activity).',
        'Se vier true, mostre um AlertDialog com o texto da explicação e um TextButton Continuar, que fecha a caixa e chama pedir.launch(...).',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !tocarTexto(app, 'Tirar foto') || caixa(app) !== 'permissao') return false;
        app.responderPermissao('negar');
        if (!tocarTexto(app, 'Tirar foto') || caixa(app) !== null || !dialogoDoApp(app)) return false;
        if (!tocarTexto(app, 'Continuar') || caixa(app) !== 'permissao') return false;
        app.responderPermissao('durante');
        if (caixa(app) !== 'camera') return false;
        app.tirarFoto();
        return app.temImagem();
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   7. O sensor de luz, e o disco
   ──────────────────────────────────────────────────────────────────────── */

export const SENSOR = `${CABECALHO}
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.*

// O luxímetro da barraca
//
// O app registra um ouvinte do sensor de luz, mas a leitura não chega à
// tela. Gire o aparelho algumas vezes e veja o contador de ouvintes, embaixo
// do emulador.
//
// Conserte e complete:
//   1. a tela mostra a leitura, e acompanha quando a luz muda nos controles
//      do emulador;
//   2. o app só escuta o sensor enquanto está na tela: registra no onResume
//      e desregistra no onPause;
//   3. embaixo da leitura, um Text diz Escuro (menos de 50 lx) ou Claro;
//   4. a maior leitura fica guardada no aparelho, em SharedPreferences, e
//      aparece assim, mesmo depois de fechar o app: Maior leitura: 900 lx

class MainActivity : ComponentActivity(), SensorEventListener {
    private lateinit var sensores: SensorManager
    private var luz by mutableStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        sensores = getSystemService(SENSOR_SERVICE) as SensorManager
        val sensor = sensores.getDefaultSensor(Sensor.TYPE_LIGHT)
        sensores.registerListener(this, sensor, SensorManager.SENSOR_DELAY_UI)
        setContent {
            Column {
                Text("Luz: $luz lx")
            }
        }
    }

    override fun onSensorChanged(event: SensorEvent?) {
        // Cada leitura nova chega aqui. A luz, em lux, é o primeiro
        // número de event.values.
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
}
`;

function metasDoSensor(): MetaDeAndroid[] {
  return [
    {
      id: 'leitura',
      titulo: 'A tela mostra a leitura do sensor, e acompanha a luz',
      passos: [
        'A leitura chega no onSensorChanged: event?.values?.get(0) é a luz em lux, num Float — e o event pode ser nulo.',
        'Guarde no estado: luz = event?.values?.get(0)?.toInt() ?: 0. Como luz é um mutableStateOf, a tela se redesenha sozinha.',
        'Rode e mexa na luz nos controles do emulador.',
      ],
      feita: ctx => {
        const app = abrir(ctx, { luz: 120 });
        if (!app || !textosDaTela(app).includes('Luz: 120 lx')) return false;
        app.mudarLuz(830);
        return textosDaTela(app).includes('Luz: 830 lx');
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'escuro',
      titulo: 'A tela diz Escuro abaixo de 50 lx, e Claro a partir daí',
      passos: ['Embaixo da leitura: Text(if (luz < 50) "Escuro" else "Claro").'],
      feita: ctx => {
        const app = abrir(ctx, { luz: 20 });
        if (!app || !textosDaTela(app).includes('Escuro') || textosDaTela(app).includes('Claro')) return false;
        app.mudarLuz(50);
        return textosDaTela(app).includes('Claro') && !textosDaTela(app).includes('Escuro');
      },
    },
    {
      id: 'semVazar',
      titulo: 'Girar não acumula ouvintes, e em segundo plano o app não escuta',
      passos: [
        'Tire o registerListener do onCreate: girar cria outra atividade, e cada uma registra mais um ouvinte, que nunca sai.',
        'Registre em override fun onResume() { super.onResume(); sensores.registerListener(...) }.',
        'Desregistre em override fun onPause() { super.onPause(); sensores.unregisterListener(this) }.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app) return false;
        app.girar(); app.girar();
        if (ouvintes(app) !== 1) return false;
        app.mudarLuz(400);
        if (app.leiturasPerdidas !== 0) return false;
        app.inicio();
        return ouvintes(app) === 0;
      },
    },
    {
      id: 'maior',
      titulo: 'A maior leitura fica guardada no aparelho, mesmo fechando o app',
      passos: [
        'No onCreate, abra as preferências: val prefs = getSharedPreferences("luxímetro", MODE_PRIVATE) — guarde em um campo.',
        'Guarde a maior num estado, que começa com o que está no disco: prefs.getInt("maior", 0).',
        'No onSensorChanged, se a leitura passar da maior, atualize o estado e grave: prefs.edit().putInt("maior", maior).apply().',
        'Mostre: Text("Maior leitura: $maior lx").',
      ],
      feita: ctx => {
        const disco = new Map();
        const app = abrir(ctx, { luz: 120, disco });
        if (!app) return false;
        app.mudarLuz(900); app.mudarLuz(200);
        if (!textosDaTela(app).includes('Maior leitura: 900 lx')) return false;
        app.fecharApp();
        app.luz = 30;
        app.abrir();
        return app.estado === 'aberto' && textosDaTela(app).includes('Maior leitura: 900 lx') && textosDaTela(app).includes('Luz: 30 lx');
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   8. Nativo ou multiplataforma — o caderno
   ──────────────────────────────────────────────────────────────────────── */

export interface Afirmacao { id: string; texto: string; verdade: Classificacao; porque: string }

/*
  As afirmações do caderno. As vantagens e as desvantagens são do nativo
  comparado ao multiplataforma, que é como o requisito 3 pergunta, e os mitos
  são o que se ouve e não é verdade — cada um com o porquê, que o caderno
  mostra depois de a pessoa classificar.
*/
export const AFIRMACOES: Afirmacao[] = [
  { id: 'v-novidade', verdade: 'vantagem', texto: 'Um recurso novo do Android pode ser usado no dia em que sai, sem esperar alguém adaptá-lo para outra ferramenta.', porque: 'No multiplataforma, o recurso novo chega quando o plugin da ferramenta o alcança.' },
  { id: 'v-api', verdade: 'vantagem', texto: 'O código chama a API do sistema direto, sem uma camada no meio.', porque: 'O multiplataforma passa por um canal entre a linguagem dele e a do sistema.' },
  { id: 'v-aparencia', verdade: 'vantagem', texto: 'Os componentes já seguem o jeito do Android que o usuário conhece.', porque: 'O Compose desenha os componentes do próprio Android, e não uma imitação deles.' },
  { id: 'v-tamanho', verdade: 'vantagem', texto: 'O aplicativo costuma ficar menor, porque não leva um motor de desenho junto.', porque: 'O Flutter leva o próprio motor dentro de cada aplicativo.' },
  { id: 'd-ios', verdade: 'desvantagem', texto: 'Para ter o mesmo app no iPhone, é preciso escrevê-lo de novo, em outra linguagem.', porque: 'O Kotlin com Compose roda no Android; o iPhone pede Swift.' },
  { id: 'd-equipe', verdade: 'desvantagem', texto: 'Manter duas versões custa o dobro de trabalho, ou duas equipes.', porque: 'Cada correção e cada novidade é feita duas vezes.' },
  { id: 'd-diferenca', verdade: 'desvantagem', texto: 'As versões dos dois sistemas tendem a ficar diferentes com o tempo.', porque: 'Uma novidade sai antes num, e uma correção esquecida fica só no outro.' },
  { id: 'd-prazo', verdade: 'desvantagem', texto: 'Lançar uma novidade nos dois sistemas leva mais tempo.', porque: 'É escrita, testada e publicada duas vezes.' },
  { id: 'm-camera', verdade: 'mito', texto: 'Aplicativo multiplataforma não consegue usar a câmera nem os sensores.', porque: 'Consegue, por plugins — a CC-MB002 guardou dados no aparelho assim.' },
  { id: 'm-loja', verdade: 'mito', texto: 'Só aplicativo nativo pode ser publicado na Play Store.', porque: 'A loja recebe um APK ou um AAB, e o Flutter gera os dois.' },
  { id: 'm-iphone', verdade: 'mito', texto: 'O aplicativo nativo de Android roda também no iPhone, sem mudança nenhuma.', porque: 'Nativo quer dizer de um sistema só.' },
  { id: 'm-lento', verdade: 'mito', texto: 'Aplicativo multiplataforma é sempre lento demais para ser usado.', porque: 'O Flutter compila para código de máquina; para a maior parte dos apps, a diferença não se percebe.' },
];

const QUANTAS: Record<Classificacao, number> = { vantagem: 3, desvantagem: 3, mito: 4 };

const FALTA: Record<Classificacao, string> = {
  vantagem: 'Falta vantagem: procure o que o nativo faz melhor que o multiplataforma, e que é verdade.',
  desvantagem: 'Falta desvantagem: procure o que o nativo custa a mais — em tempo, em gente ou em código.',
  mito: 'Falta mito: procure uma frase que se ouve por aí e que a CC-MB002 já desmentiu fazendo.',
};

function metasDoCaderno(): MetaDeAndroid[] {
  const de = (ctx: ContextoDoAndroid, c: Classificacao) => AFIRMACOES.filter(a => ctx.caderno[a.id] === c);
  /* "Há 4 marcadas como vantagem" dizia que sobrava, e não dizia nada de quem
     tinha marcado três e uma estava errada. Não é o conjunto exato: são quatro
     vantagens verdadeiras e a tarefa pede três, então a conta é de quantas
     foram marcadas e quantas delas não são o que a marca diz. */
  const conta = (ctx: ContextoDoAndroid, c: Classificacao) =>
    andamentoDaEscolha(de(ctx, c).map(a => a.verdade === c), QUANTAS[c], c);
  /* A afirmação, curta, para a dica dizer qual sem copiar o parágrafo. */
  const curta = (a: Afirmacao) => {
    const palavras = a.texto.split(' ');
    return palavras.length > 7 ? `${palavras.slice(0, 7).join(' ')}…` : a.texto;
  };
  /*
    As dicas pedidas na moldura — ver `dicasDaTarefa.ts`. A marcada fora do
    lugar diz por que não; o que falta diz o que procurar. O porquê de um mito
    só aparece quando ele foi posto como verdade, que é quando ele é o "por que
    não".
  */
  const dicas = (ctx: ContextoDoAndroid, c: Classificacao): string[] => {
    const marcadas = de(ctx, c);
    if (!marcadas.length) return [];
    const erradas = marcadas.filter(a => a.verdade !== c).map(a => {
      if (a.verdade === 'mito') return `"${curta(a)}": confira se isto é verdade. ${a.porque}`;
      if (c === 'mito') return `"${curta(a)}": isto acontece de verdade. Releia a afirmação inteira.`;
      return `"${curta(a)}" é verdade, mas releia: é o que o nativo faz melhor, ou o que ele cobra a mais?`;
    });
    const certas = marcadas.length - erradas.length;
    const resto = certas < QUANTAS[c]
      ? [FALTA[c]]
      : marcadas.length > QUANTAS[c] && !erradas.length ? [`A tarefa pede ${QUANTAS[c]}. Deixe só ${QUANTAS[c]}.`] : [];
    return [...erradas, ...resto];
  };
  return [
    {
      id: 'vantagens',
      titulo: 'Três vantagens do nativo, todas verdadeiras',
      passos: ['Marque Vantagem em exatamente três afirmações.', 'Vantagem é o que o nativo faz melhor que o multiplataforma — e é verdade.'],
      feita: ctx => { const v = de(ctx, 'vantagem'); return v.length === 3 && v.every(a => a.verdade === 'vantagem'); },
      andamento: ctx => conta(ctx, 'vantagem'),
      dicas: ctx => dicas(ctx, 'vantagem'),
    },
    {
      id: 'desvantagens',
      titulo: 'Três desvantagens do nativo, todas verdadeiras',
      passos: ['Marque Desvantagem em exatamente três afirmações.', 'Desvantagem é o que o nativo cobra a mais — e é verdade.'],
      feita: ctx => { const d = de(ctx, 'desvantagem'); return d.length === 3 && d.every(a => a.verdade === 'desvantagem'); },
      andamento: ctx => conta(ctx, 'desvantagem'),
      dicas: ctx => dicas(ctx, 'desvantagem'),
    },
    {
      id: 'mitos',
      titulo: 'Os quatro mitos marcados como Não é verdade',
      passos: ['Algumas afirmações se ouvem por aí e não são verdade. Marque-as como Não é verdade.'],
      feita: ctx => AFIRMACOES.filter(a => a.verdade === 'mito').every(a => ctx.caderno[a.id] === 'mito') && de(ctx, 'mito').length === 4,
      andamento: ctx => conta(ctx, 'mito'),
      dicas: ctx => dicas(ctx, 'mito'),
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   9. O aplicativo nativo
   ──────────────────────────────────────────────────────────────────────── */

export const FINAL = `${CABECALHO}
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Text

// O diário do acampamento
//
// Construa um aplicativo nativo inteiro, com o que a vereda ensinou:
//
//   - o nome embaixo do ícone é Diário do Clube;
//   - a barra do alto diz Diário;
//   - um OutlinedTextField com o rótulo Anotação e um botão Anotar, que põe
//     a anotação na lista e limpa o campo — anotação em branco não entra;
//   - a lista mostra as anotações, cada uma num Card, a mais nova em cima,
//     e em cima da lista um Text assim: 2 anotações (ou 1 anotação);
//   - as anotações sobrevivem a girar e a fechar o app — guarde-as no
//     aparelho, em SharedPreferences.

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            Text("Diário")
        }
    }
}
`;

const campoAnotacao = (app: AppAndroid) => app.campos().find(c => c.rotulo === 'Anotação') ?? null;
function anotar(app: AppAndroid, texto: string) {
  const c = campoAnotacao(app);
  if (!c) return false;
  app.digitar(c.id, texto);
  return tocarTexto(app, 'Anotar');
}
const textosDosCartoes = (app: AppAndroid) => cartoes(app).map(c => c.join(' '));

function metasDoFinal(): MetaDeAndroid[] {
  return [
    {
      id: 'nome',
      titulo: 'O ícone diz Diário do Clube, e a barra diz Diário',
      passos: ['O nome do ícone é o android:label do manifesto.', 'A barra é uma TopAppBar num Scaffold.'],
      feita: ctx => {
        if (lerManifesto(ctx.arquivos[MANIFESTO] ?? '').rotulo !== 'Diário do Clube') return false;
        const app = abrir(ctx);
        return !!app && tituloDaBarra(app) === 'Diário';
      },
      motivo: ctx => (compila(ctx) ? undefined : naoCompila),
    },
    {
      id: 'anota',
      titulo: 'Anotar põe a anotação na lista, a mais nova em cima, e limpa o campo',
      passos: [
        'Guarde as anotações numa lista de estado, e o texto do campo noutro estado.',
        'O Anotar põe o texto no começo da lista — add(0, texto) — e volta o campo para "".',
        'Mostre a lista numa LazyColumn, um Card por anotação.',
      ],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !anotar(app, 'Montamos as barracas') || !anotar(app, 'Fogueira às 20h')) return false;
        const cs = textosDosCartoes(app);
        return cs.length === 2 && cs[0].includes('Fogueira às 20h') && cs[1].includes('Montamos as barracas') && campoAnotacao(app)?.valor === '';
      },
    },
    {
      id: 'contagem',
      titulo: 'A contagem diz 1 anotação, 2 anotações',
      passos: ['Text(if (anotacoes.size == 1) "1 anotação" else "${anotacoes.size} anotações").'],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !anotar(app, 'Chegamos')) return false;
        if (!textosDaTela(app).includes('1 anotação')) return false;
        anotar(app, 'Almoço');
        return textosDaTela(app).includes('2 anotações');
      },
    },
    {
      id: 'vazia',
      titulo: 'Anotação em branco não entra',
      passos: ['No Anotar, só acrescente se o texto não estiver em branco: if (texto.isNotBlank()) { ... }.'],
      feita: ctx => {
        const app = abrir(ctx);
        if (!app || !anotar(app, 'Chegamos')) return false;
        anotar(app, '   ');
        return cartoes(app).length === 1;
      },
    },
    {
      id: 'guarda',
      titulo: 'As anotações sobrevivem a girar e a fechar o app',
      passos: [
        'Grave a lista no aparelho a cada anotação: prefs.edit().putString("anotacoes", lista.joinToString("\\n")).apply().',
        'Ao abrir, leia de volta: prefs.getString("anotacoes", "")!! — ou com ?: "" — e parta pelas quebras de linha.',
        'Girar também tem de manter: ler do disco ao criar a atividade já resolve.',
      ],
      feita: ctx => {
        const disco = new Map();
        const app = abrir(ctx, { disco });
        if (!app || !anotar(app, 'Montamos as barracas') || !anotar(app, 'Fogueira às 20h')) return false;
        app.girar();
        if (app.estado !== 'aberto' || cartoes(app).length !== 2) return false;
        app.fecharApp();
        app.abrir();
        const cs = textosDosCartoes(app);
        return app.estado === 'aberto' && cs.length === 2 && cs[0].includes('Fogueira às 20h');
      },
    },
  ];
}

/* ────────────────────────────────────────────────────────────────────────
   O registro
   ──────────────────────────────────────────────────────────────────────── */

const projetoCom = (rotulo: string, atividade: string, extras: ProjetoAndroid = {}, permissoes: string[] = []): ProjetoAndroid => ({
  [MANIFESTO]: manifestoDoApp(rotulo, permissoes), [GRADLE]: gradleDoApp(PACOTE), [ATIVIDADE]: atividade, ...extras,
});
const EDITAVEIS = [ATIVIDADE, MANIFESTO];

export const LICOES_DA_CC_MB003: Record<LicaoDaCcMb003, DefinicaoDaLicaoDeAndroid> = {
  kotlin: {
    projeto: 'gincana', abre: PRINCIPAL_DO_CONSOLE, editaveis: [PRINCIPAL_DO_CONSOLE], arquivos: { [PRINCIPAL_DO_CONSOLE]: KOTLIN },
    console: { entrada: ['Tucano'] }, metas: metasDoKotlin(),
  },
  projeto: { projeto: 'Clube', abre: ATIVIDADE, editaveis: [ATIVIDADE, MANIFESTO, GRADLE], arquivos: {}, assistente: true, metas: metasDoProjeto() },
  interface: {
    projeto: 'Clube', abre: ATIVIDADE, editaveis: EDITAVEIS,
    arquivos: projetoCom('Clube', INTERFACE, { [DADOS]: dadosDasUnidades(UNIDADES) }), metas: metasDaInterface(),
  },
  estado: {
    projeto: 'Clube', abre: ATIVIDADE, editaveis: EDITAVEIS,
    arquivos: projetoCom('Clube', ESTADO, { [DADOS]: dadosDosMembros(MEMBROS) }), metas: metasDoEstado(),
  },
  ciclo: { projeto: 'Clube', abre: ATIVIDADE, editaveis: EDITAVEIS, arquivos: projetoCom('Clube', CICLO), metas: metasDoCiclo() },
  permissao: {
    projeto: 'Clube', abre: ATIVIDADE, editaveis: EDITAVEIS, controles: ['permissoes'],
    arquivos: projetoCom('Clube', PERMISSAO, {}, [CAMERA]), metas: metasDaPermissao(),
  },
  sensor: { projeto: 'Clube', abre: ATIVIDADE, editaveis: EDITAVEIS, controles: ['luz'], arquivos: projetoCom('Clube', SENSOR), metas: metasDoSensor() },
  comparar: { projeto: 'Clube', abre: '', editaveis: [], arquivos: {}, caderno: true, metas: metasDoCaderno() },
  final: { projeto: 'Diario', abre: ATIVIDADE, editaveis: EDITAVEIS, arquivos: projetoCom('Clube', FINAL), metas: metasDoFinal() },
};

/** O contexto de quem acabou de abrir a lição: nada feito ainda. */
export function contextoInicial(licao: LicaoDaCcMb003): ContextoDoAndroid {
  const def = LICOES_DA_CC_MB003[licao];
  return {
    arquivos: def.arquivos, emulador: def.assistente ? null : { aparelho: 'Pixel 8', api: 35 },
    rodadoNoEmulador: null, assistente: null, caderno: {},
  };
}
