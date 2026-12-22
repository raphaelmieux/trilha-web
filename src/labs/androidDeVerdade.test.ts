import { describe, it, expect } from 'vitest';
import { androidDisponivel, compilarNoAndroid, type ProgramaAndroid } from './androidDeVerdade';
import { compilarAndroid, MANIFESTO, GRADLE } from './appAndroid';
import { LICOES_DA_CC_MB003, ATIVIDADE, projetoDoExemplo, type LicaoDaCcMb003 } from './metasDaCcMb003';
import { contextoDaReferencia } from './referenciasDaCcMb003';
import { VEREDAS, licoesDaVereda } from '../curriculum/veredas';
import * as APARELHO from './aparelhoAndroidDeExemplo';
import { ETAPAS_DO_APP } from './saidasDoClubeFlutter';
import { projetoAndroidDaEtapa } from './saidasDoClubeAndroid';

/*
  O Android da CC-MB003 conferido contra o Android de verdade, no CI.

  Três listas. O que tem de compilar: cada solução de referência, cada modelo
  de laboratório — a armadilha dele acontece rodando, e não compilando — e
  cada exemplo da teoria. E o que tem de ser recusado: os programas que o
  simulador recusa por um erro que a lição ensina. Se a biblioteca escrita à
  mão aceitar o que o Compose não aceita, ou recusar o que ele aceita, a
  lição ensina um Android que não existe.
*/

const soOKotlin = (p: Record<string, string>): ProgramaAndroid =>
  Object.fromEntries(Object.entries(p).filter(([k]) => k.endsWith('.kt')));

const ANDROID = (Object.keys(LICOES_DA_CC_MB003) as LicaoDaCcMb003[])
  .filter(l => !LICOES_DA_CC_MB003[l].console && !LICOES_DA_CC_MB003[l].caderno);

const vereda = VEREDAS.find(v => v.id === 'cc-mb003')!;
const exemplos = licoesDaVereda(vereda).flatMap(l => (l.tipo === 'teoria' ? l.topicos : [])).filter(t => t.exemploComo === 'android');

const CABECALHO = `package br.clube.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.*
`;

/** Os erros que as lições mostram: o simulador recusa, e o Kotlin de verdade também tem de recusar. */
const RECUSADOS: { nome: string; fonte: string }[] = [
  { nome: 'Composable fora do setContent', fonte: `${CABECALHO}
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Text("fora")
    }
}
` },
  { nome: 'remember dentro do onClick', fonte: `${CABECALHO}
@Composable
fun Tela() {
    Button(onClick = { val n = remember { 0 } }) { Text("x") }
}
` },
  { nome: 'texto onde se pede número', fonte: `${CABECALHO}
@Composable
fun Tela() {
    var n by remember { mutableStateOf(0) }
    n = "um"
    Text("$n")
}
` },
  { nome: 'Log sem import', fonte: `${CABECALHO}
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Log.d("Clube", "oi")
    }
}
` },
  { nome: 'nulo num String', fonte: `${CABECALHO}
@Composable
fun Tela() {
    val nome: String = null
    Text(nome)
}
` },
];

const comoProjeto = (fonte: string) => ({ [MANIFESTO]: projetoDoExemplo('')[MANIFESTO], [GRADLE]: projetoDoExemplo('')[GRADLE], [ATIVIDADE]: fonte });

describe('os programas que as travas mandam ao Android de verdade', () => {
  it('os recusados são recusados pelo simulador', () => {
    for (const r of RECUSADOS) expect(compilarAndroid(comoProjeto(r.fonte)).ok, r.nome).toBe(false);
  });

  it('há o que conferir — listas vazias aprovariam tudo caladas', () => {
    expect(ANDROID.length).toBe(7);
    expect(exemplos.length).toBeGreaterThanOrEqual(8);
  });
});

describe('o Android de verdade', () => {
  it('compila as referências, os modelos e os exemplos, e recusa os recusados', () => {
    if (!androidDisponivel()) return;
    const bons: [string, ProgramaAndroid][] = [
      ...ANDROID.map(l => [`referência de ${l}`, soOKotlin(contextoDaReferencia(l).arquivos)] as [string, ProgramaAndroid]),
      ...ANDROID.filter(l => !LICOES_DA_CC_MB003[l].assistente)
        .map(l => [`modelo de ${l}`, soOKotlin(LICOES_DA_CC_MB003[l].arquivos)] as [string, ProgramaAndroid]),
      ...exemplos.map(t => [`exemplo ${t.id}`, { [ATIVIDADE]: t.exemplo! }] as [string, ProgramaAndroid]),
      /* O aparelho: corrotinas, rede, JSON, notificação e largura, escritos à mão nas bibliotecas do simulador. */
      ...Object.entries(APARELHO).map(([n, fonte]) => [`o aparelho: ${n}`, { [ATIVIDADE]: fonte }] as [string, ProgramaAndroid]),
      /* As Saídas do clube, da CC-MB005: cada etapa, com o BackHandler e o weight sem import. */
      ...ETAPAS_DO_APP.map(e => [`as saídas, etapa ${e}`, soOKotlin(projetoAndroidDaEtapa(e))] as [string, ProgramaAndroid]),
    ];
    const r = compilarNoAndroid(bons.map(([, p]) => p));
    const diferencas: string[] = [];
    bons.forEach(([nome], i) => { if (r.erros[i].length) diferencas.push(`${nome}: ${r.erros[i][0]}`); });
    if (!diferencas.length && !r.ok) diferencas.push(`o build falhou fora dos programas: ${r.saida.split('\n').filter(l => /error|fail|What went wrong/i.test(l)).slice(0, 8).join(' | ')}`);

    const ruins = compilarNoAndroid(RECUSADOS.map(x => ({ [ATIVIDADE]: x.fonte })));
    // Um build que falha antes de compilar não escreve linha `e:` nenhuma, e cada
    // recusado pareceria aceito: aí o que se relata é o que derrubou o build.
    const semErro = RECUSADOS.filter((_, i) => !ruins.erros[i].length);
    if (semErro.length === RECUSADOS.length && !ruins.ok) {
      diferencas.push(`o build dos recusados falhou fora dos programas: ${ruins.saida.split('\n').filter(l => /error|fail|What went wrong|Exception/i.test(l)).slice(0, 8).join(' | ')}`);
    } else {
      for (const x of semErro) diferencas.push(`recusado que o Kotlin aceitou: ${x.nome}`);
    }

    if (diferencas.length) console.log(`::error title=Android de verdade::${diferencas.join('%0A')}`);
    expect(diferencas).toEqual([]);
  }, 1800000);
});
