// @vitest-environment jsdom
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import initSqlJs from 'sql.js';
import LaboratorioDeJava from './LaboratorioDeJava';
import type { Vereda, LicaoDeVereda } from '../curriculum/veredas';
import { LICOES_DA_CC_BE003, type LicaoDaCcBe003 } from '../labs/metasDaCcBe003';
import * as R from '../labs/referenciasDaCcBe003';
import { MODELO_CAIXA } from '../labs/modelosDaCcBe003';
import type { MotorSqlJs } from '../labs/sqliteNoNode';

/*
  O laboratório da CC-BE003, clicado.

  O motor é conferido em `metasDaCcBe003.test.ts`, e as referências contra o
  JDK e o Maven de verdade em `referenciasDaCcBe003.test.ts`. O que só a tela
  pode errar é o caminho até lá: os botões digitarem o comando, o `.class`
  aparecer na pasta depois do `javac`, a JVM rodar o compilado e não o que
  está no editor, a entrada chegar ao Scanner, e o banco do projeto Maven
  sobreviver de uma execução para a seguinte.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let SQL: MotorSqlJs;
beforeAll(async () => { SQL = (await initSqlJs()) as unknown as MotorSqlJs; });

const vereda = { id: 'ccbe003', code: 'CC-BE003', name: 'Java' } as unknown as Vereda;
const licaoDe = (licao: LicaoDaCcBe003): Extract<LicaoDeVereda, { tipo: 'java' }> => ({
  id: `lab-${licao}`, tipo: 'java', titulo: `Lição ${licao}`, resumo: '', licao,
  verificacoes: LICOES_DA_CC_BE003[licao].metas.map(m => m.id),
});

let container: HTMLDivElement;
let root: Root;

const assentar = async (ms = 20) => { await act(async () => { await new Promise(r => setTimeout(r, ms)); }); };
const desenhar = async (licao: LicaoDaCcBe003, aoVencer = vi.fn()) => {
  act(() => {
    root.render(
      <MemoryRouter>
        <LaboratorioDeJava vereda={vereda} licao={licaoDe(licao)} userId="teste" aoVencer={aoVencer} aoSair={() => {}}
          carregarSqlite={async () => SQL} />
      </MemoryRouter>,
    );
  });
  await assentar();
  return aoVencer;
};

const setar = (campo: HTMLInputElement | HTMLTextAreaElement, valor: string) => act(() => {
  const proto = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(campo, valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
});
const botao = (texto: RegExp) => [...container.querySelectorAll('button')].find(b => texto.test((b.textContent ?? '').trim()));
const clicar = async (b: Element | undefined | null) => {
  expect(b, 'botão não encontrado').toBeTruthy();
  await act(async () => { (b as HTMLElement).click(); });
  await assentar();
};
const editor = () => container.querySelector('textarea.ide-texto') as HTMLTextAreaElement;
const nomesDaPasta = () => [...container.querySelectorAll('.ide-arquivo .truncate')].map(x => x.textContent);
const abrir = (nome: string) => act(() => {
  const b = [...container.querySelectorAll('.ide-arquivo')].find(x => x.querySelector('.truncate')?.textContent === nome);
  expect(b, `arquivo ${nome} não está na pasta`).toBeTruthy();
  (b as HTMLButtonElement).click();
});
const escreverArquivo = (nome: string, texto: string) => { abrir(nome); setar(editor(), texto); };
const terminal = () => container.querySelector('.sv-saida')!.textContent ?? '';
const linhaDeComando = () => container.querySelector('input[aria-label="Linha de comando"]') as HTMLInputElement;
const digitar = async (comando: string) => {
  setar(linhaDeComando(), comando);
  await act(async () => { linhaDeComando().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  await assentar();
};
const entrada = (texto: string) => setar(container.querySelector('textarea[aria-label="Entrada do programa"]') as HTMLTextAreaElement, texto);
const concluir = () => botao(/Concluir a lição|Faltam/);
const comReferencia = (ref: Record<string, string>, l: LicaoDaCcBe003) => {
  for (const [n, t] of Object.entries(ref)) if (LICOES_DA_CC_BE003[l].editaveis.includes(n)) escreverArquivo(n, t);
};
const vencer = async (aoVencer: ReturnType<typeof vi.fn>) => {
  expect(concluir()?.textContent).toBe('Concluir a lição');
  await clicar(concluir());
  expect(aoVencer).toHaveBeenCalledTimes(1);
};

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('o laboratório de Java', () => {
  it('o javac recusa, depois deixa o .class na pasta, e a JVM roda o compilado', async () => {
    const aoVencer = await desenhar('jvm');
    expect(concluir()?.textContent).toBe(`Faltam ${LICOES_DA_CC_BE003.jvm.metas.length}`);

    await clicar(botao(/^javac Main\.java$/));
    expect(terminal()).toContain("Main.java:5: error: ';' expected");
    expect(nomesDaPasta()).not.toContain('Main.class');

    comReferencia(R.REF_JVM, 'jvm');
    await clicar(botao(/^javac Main\.java$/));
    expect(nomesDaPasta()).toContain('Main.class');
    await clicar(botao(/^java Main$/));
    expect(terminal()).toContain('Membros por unidade: 8');

    escreverArquivo('Main.java', R.REF_JVM['Main.java'].replace('Pioneiros', 'Estrela do Sul'));
    await digitar('java Main');
    /* A linha que o programa escreveu, e não a que o erro do javac citou do código. */
    expect(terminal().match(/^Bem-vindo ao Clube Pioneiros!$/gm)).toHaveLength(2);
    await digitar('javac Main.java');
    await digitar('java Main');
    expect(terminal()).toContain('Bem-vindo ao Clube Estrela do Sul!');
    await vencer(aoVencer);
  });

  it.each(['classes', 'heranca', 'interfaces'] as const)('%s fecha com a referência escrita na pasta', async l => {
    const ref = { classes: R.REF_CLASSES, heranca: R.REF_HERANCA, interfaces: R.REF_INTERFACES }[l];
    const aoVencer = await desenhar(l);
    comReferencia(ref, l);
    await vencer(aoVencer);
  });

  it('o compilador protege o campo privado, e o caixa fecha com os métodos', async () => {
    const aoVencer = await desenhar('encapsulamento');
    escreverArquivo('CaixaDaUnidade.java', MODELO_CAIXA.replace(/public (String|double)/g, 'private $1'));
    await digitar('javac Main.java');
    expect(terminal()).toContain('has private access in CaixaDaUnidade');
    comReferencia(R.REF_ENCAPSULAMENTO, 'encapsulamento');
    await vencer(aoVencer);
  });

  it('a entrada chega ao Scanner, e a idade por extenso derruba o programa até ser tratada', async () => {
    const aoVencer = await desenhar('excecoes');
    await digitar('javac Main.java');
    entrada('Caio\ndoze');
    await digitar('java Main');
    expect(terminal()).toContain('Exception in thread "main" java.lang.NumberFormatException: For input string: "doze"');

    escreverArquivo('Inscricao.java', R.REF_EXCECOES['Inscricao.java']);
    escreverArquivo('InscricaoRecusadaException.java', R.REF_EXCECOES['InscricaoRecusadaException.java']);
    await digitar('javac Main.java');
    expect(terminal()).toContain('unreported exception InscricaoRecusadaException');

    comReferencia(R.REF_EXCECOES, 'excecoes');
    await vencer(aoVencer);
  });

  it('sem a dependência o driver falta, e com ela o Maven baixa, mostra na árvore, roda e empacota', async () => {
    const aoVencer = await desenhar('maven');
    await clicar(botao(/^mvn compile exec:java$/));
    expect(terminal()).toContain('No suitable driver found for jdbc:sqlite:clube.db');

    comReferencia(R.REF_MAVEN, 'maven');
    await clicar(botao(/^dependency:tree$/));
    expect(terminal()).toContain('Downloading from central: https://repo.maven.apache.org/maven2/org/xerial/sqlite-jdbc/3.47.1.0/sqlite-jdbc-3.47.1.0.jar');
    expect(terminal()).toContain('\\- org.xerial:sqlite-jdbc:jar:3.47.1.0:compile');
    await clicar(botao(/^mvn compile exec:java$/));
    expect(terminal()).toContain('Unidade Falcão');
    await clicar(botao(/^mvn package$/));
    expect(terminal()).toContain('Building jar: /home/desbravador/clube/target/clube-1.0.jar');
    expect(nomesDaPasta()).toContain('target/clube-1.0.jar');
    await vencer(aoVencer);
  });

  it('o banco do projeto sobrevive de uma execução para a seguinte', async () => {
    const aoVencer = await desenhar('app');
    comReferencia(R.REF_APP, 'app');
    await clicar(botao(/^mvn compile exec:java$/));
    expect(terminal()).toContain('Beto (13)');
    expect(nomesDaPasta()).toContain('clube.db');
    entrada('Caio;11');
    await clicar(botao(/^mvn compile exec:java$/));
    expect(terminal()).toMatch(/Ana \(12\)\nBeto \(13\)\nCaio \(11\)/);
    await vencer(aoVencer);
  });

  it('recomeçar devolve os modelos e apaga o que o terminal deixou', async () => {
    await desenhar('jvm');
    comReferencia(R.REF_JVM, 'jvm');
    await digitar('javac Main.java');
    expect(nomesDaPasta()).toContain('Main.class');
    await clicar(botao(/Recomeçar do zero/));
    expect(nomesDaPasta()).not.toContain('Main.class');
    abrir('Main.java');
    expect(editor().value).toBe(LICOES_DA_CC_BE003.jvm.arquivos['Main.java']);
  });
});
