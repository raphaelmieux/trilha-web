import { describe, it, expect, beforeAll } from 'vitest';
import { rodar, escreverArquivo, mudancas, type Maquina } from './terminal';
import { validarTerminal, mensagemDiz } from '../lib/terminalValidator';
import {
  RAIZ_DO_SISTEMA, VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA, commitsDoSistema, computadorDoSistema,
  mudancasPendentesDoSistema, readmeDoSistema,
} from './repositorioDoSistema';
import { programaDaEtapa, type LinguagemDoSistema } from './buscaDoSistema';
import { opcoesDeclaradas } from '../lib/leituraDoRepositorioDoSistema';
import { MEDIDAS_DE_REFERENCIA } from './referenciasDaCcSi005';
import { DADOS_DO_SISTEMA, DADOS_DA_PASTA, REGISTRO_VAZIO, type RegistroDoSistema } from './projetoDeSistema';
import { estadoInicialDoSistema, interpretarNoSistema, argumentosDaLinha } from './terminalDoSistema';
import { BUSCA_EM_PYTHON, MEDIR, PYTHON_TEMPO, PYTHON_MEMORIA, medirPython } from './medicaoDoSistema';
import { rodarFluxoPython, type PythonDoFluxo } from './fluxoDePython';
import { carregarPyodide } from './pyodideDeTeste';

/*
  O repositório da lição das versões da CC-SI005, nas três linguagens. O
  caminho é o da CC-BE006: um commit por mudança chega aos vinte e aos cinco
  dias, e o `git add .` chega aos cinco dias com dezesseis. O README é o do
  requisito 7 — compilação, uso e limitações —, com as opções lidas do
  código. E o MEDICAO.md da história traz números que o simulador e o Python
  de fato deram.
*/

const LINGUAGENS: LinguagemDoSistema[] = ['cpp', 'go', 'rust'];
const IDS = VERIFICACOES_DO_REPOSITORIO_DO_SISTEMA;

function sessao(linhas: string[], inicial: Maquina) {
  let maquina = inicial;
  for (const linha of linhas) maquina = rodar(maquina, linha).maquina;
  return maquina;
}

const verdes = (maquina: Maquina, ids = IDS) =>
  validarTerminal({ maquina, executados: [] }, ids).filter(r => r.passed).map(r => r.id);
const detalhe = (maquina: Maquina, id: string) => validarTerminal({ maquina, executados: [] }, [id])[0].detail;

const umPorArquivo = (l: LinguagemDoSistema) =>
  mudancasPendentesDoSistema(l).flatMap(m => [`git add ${m.arquivo}`, `git commit -m "${m.mensagem}"`]);

const comReadme = (l: LinguagemDoSistema, texto = readmeDoSistema(l)) => (m: Maquina) =>
  sessao(['git add README.md', 'git commit -m "Escreve a compilação, o uso e as limitações no README"'], escreverArquivo(m, 'README.md', texto));

const resolvido = (l: LinguagemDoSistema) => comReadme(l)(sessao(umPorArquivo(l), computadorDoSistema(l)));

describe.each(LINGUAGENS)('o repositório da busca em %s', l => {
  it('chega com quinze commits em quatro dias e cinco mudanças sem commit, em cinco arquivos', () => {
    const m = computadorDoSistema(l);
    const commits = commitsDoSistema(l);
    expect(commits).toHaveLength(15);
    expect(new Set(commits.map(c => c.data)).size).toBe(4);
    expect(commits.every(c => c.data! < m.hoje!)).toBe(true);
    const { modificados, novos, apagados } = mudancas(m);
    const pendentes = mudancasPendentesDoSistema(l).map(x => `${RAIZ_DO_SISTEMA}/${x.arquivo}`);
    expect(new Set(pendentes).size).toBe(5);
    expect([...modificados, ...novos, ...apagados].sort()).toEqual([...pendentes].sort());
  });

  it('cada commit muda alguma coisa, e o último guarda o programa da última lição', () => {
    const commits = commitsDoSistema(l);
    commits.forEach((c, i) => {
      if (i > 0) expect(JSON.stringify(c.arvore), c.mensagem).not.toBe(JSON.stringify(commits[i - 1].arvore));
    });
    const ultimo = commits[commits.length - 1].arvore;
    for (const [nome, texto] of Object.entries(programaDaEtapa(l, 'vazamentos'))) expect(ultimo[`${RAIZ_DO_SISTEMA}/${nome}`], nome).toBe(texto);
  });

  it('o executável não está em commit nenhum', () => {
    for (const c of commitsDoSistema(l)) {
      for (const caminho of Object.keys(c.arvore)) expect(caminho, c.mensagem).not.toMatch(/\/busca$|\/target\//);
    }
  });

  it('as mensagens da história e as da referência dizem o que mudou', () => {
    for (const c of commitsDoSistema(l)) expect(mensagemDiz(c.mensagem), c.mensagem).toBe(true);
    for (const x of mudancasPendentesDoSistema(l)) expect(mensagemDiz(x.mensagem), x.mensagem).toBe(true);
  });

  it('o programa da última lição lê as três opções, e é delas que o README é cobrado', () => {
    expect(opcoesDeclaradas(programaDaEtapa(l, 'vazamentos')).sort()).toEqual(['--arquivo', '--consultas', '--nome']);
  });

  it('nenhuma tarefa abre verde', () => {
    expect(verdes(computadorDoSistema(l))).toEqual([]);
  });

  it('um commit por mudança e o README escrito e versionado fecham a lição', () => {
    expect(verdes(resolvido(l))).toEqual(IDS);
  });

  it('git add . chega ao quinto dia sem chegar aos vinte, e junta assuntos', () => {
    const m = comReadme(l)(sessao(['git add .', 'git commit -m "Ajusta o código, os textos e os exemplos"'], computadorDoSistema(l)));
    const v = verdes(m);
    expect(v).toContain('cincoDias');
    expect(v).toContain('arvoreLimpa');
    expect(v).not.toContain('vinteCommits');
    expect(v).not.toContain('umAssuntoPorCommit');
  });

  it('o README que compila a versão de depuração não fecha a compilação', () => {
    const depuracao = { cpp: 'g++ -Wall -g -o busca busca.cpp', go: 'go run .', rust: 'cargo build' }[l];
    const otimizado = { cpp: 'g++ -Wall -g -O2 -o busca busca.cpp', go: 'go build', rust: 'cargo build --release' }[l];
    const texto = readmeDoSistema(l).replace(otimizado, depuracao);
    const m = comReadme(l, texto)(sessao(umPorArquivo(l), computadorDoSistema(l)));
    expect(verdes(m)).not.toContain('leiameDoSistemaCompila');
    expect(detalhe(m, 'leiameDoSistemaCompila')).toMatch(/otimizada/);
  });

  it('o README que esquece uma opção do código não fecha o uso', () => {
    const texto = readmeDoSistema(l).replace(/^- `--consultas`.*\n/m, '');
    const m = comReadme(l, texto)(sessao(umPorArquivo(l), computadorDoSistema(l)));
    expect(detalhe(m, 'leiameDoSistemaUso')).toMatch(/--consultas/);
  });

  it('"nenhuma" não é limitação, e uma só não basta', () => {
    const base = readmeDoSistema(l);
    const nenhuma = base.replace(/## Limitações\n\n[\s\S]*$/, '## Limitações\n\n- Nenhuma limitação conhecida até agora, que eu saiba.\n- O programa funciona bem com todos os arquivos.\n');
    expect(detalhe(comReadme(l, nenhuma)(computadorDoSistema(l)), 'leiameDoSistemaLimitacoes')).toMatch(/Todo programa/);
    const uma = base.replace(/## Limitações\n\n[\s\S]*$/, '## Limitações\n\n- O nome tem de ser escrito exatamente igual ao da ficha.\n');
    expect(verdes(comReadme(l, uma)(computadorDoSistema(l)))).not.toContain('leiameDoSistemaLimitacoes');
  });

  it('o README mexido depois do commit não é o que está versionado', () => {
    const m = escreverArquivo(resolvido(l), 'README.md', `${readmeDoSistema(l)}\nMais uma linha.\n`);
    expect(verdes(m)).not.toContain('leiameDoSistemaVersionado');
  });
});

/* O MEDICAO.md da história cita números: eles têm de ser os que se mediriam. */
describe('os números do MEDICAO.md da história', () => {
  let py: PythonDoFluxo;
  beforeAll(async () => { py = await carregarPyodide() as unknown as PythonDoFluxo; }, 300_000);

  it.each(LINGUAGENS)('em %s, são os que o simulador e o Python dão', l => {
    const dados = Object.fromEntries(DADOS_DA_PASTA.map(n => [n, DADOS_DO_SISTEMA[n]]));
    let arquivos: Record<string, string> = { ...programaDaEtapa(l, 'vazamentos'), ...dados, 'busca.py': BUSCA_EM_PYTHON };
    let estado = estadoInicialDoSistema(l);
    let registro: RegistroDoSistema = REGISTRO_VAZIO;
    for (const linha of [MEDIR[l].compilar, MEDIR[l].tempo, MEDIR[l].memoria, PYTHON_TEMPO, PYTHON_MEMORIA]) {
      if (linha.startsWith('python ')) {
        const a = argumentosDaLinha(linha);
        const r = rodarFluxoPython(py, { argumentos: ['busca.py', ...a], arquivos });
        registro = medirPython(registro, a, r.saida, r.codigo, arquivos['busca.py']);
        continue;
      }
      const r = interpretarNoSistema(linha, arquivos, estado, registro);
      estado = r.estado;
      registro = r.registro;
      if (r.arquivos) arquivos = r.arquivos;
    }
    const m = registro.medidas!;
    const ref = MEDIDAS_DE_REFERENCIA[l];
    /* O lado compilado mede passos, e sai igual em toda execução. */
    expect(m.tempos.slice(-1)[0].cargaUs).toBe(ref.cargaUs);
    expect(m.tempos.slice(-1)[0].consultasUs).toBe(ref.consultasUs);
    expect(Math.round(m.memorias.slice(-1)[0].bytes / 1024)).toBe(ref.kib);
    /* O Python mede o relógio, e o relógio é da máquina: no runner do CI, com os outros
       arquivos de teste correndo ao lado, a mesma busca levou de 2,5 a 7,7 vezes o tempo
       da história, e nem a razão entre carregar e consultar se segura — com a máquina
       ocupada ela foi de 4,2 a 14,3, porque a carga chega aos trancos. O que se segura é
       o sentido: máquina ocupada só deixa mais lento, então o Python não sai mais rápido
       que a metade da história, e continua mais lento que o lado compilado. */
    const p = MEDIDAS_DE_REFERENCIA.python;
    const pyT = m.temposDoPython.slice(-1)[0];
    expect(pyT.cargaUs).toBeGreaterThan(p.cargaUs / 2);
    expect(pyT.consultasUs).toBeGreaterThan(p.consultasUs / 2);
    expect(pyT.consultasUs).toBeGreaterThan(ref.consultasUs);
    expect(m.memoriasDoPython.slice(-1)[0].bytes / 1024).toBe(p.kib);
  }, 180_000);
});
