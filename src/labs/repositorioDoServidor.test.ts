import { describe, it, expect } from 'vitest';
import { rodar, escreverArquivo, mudancas, type Maquina } from './terminal';
import { validarTerminal, mensagemDiz } from '../lib/terminalValidator';
import {
  RAIZ_DO_PROJETO_DE_SERVIDOR, VERIFICACOES_DO_REPOSITORIO_DE_SERVIDOR, commitsDoProjetoDeServidor,
  computadorDoProjetoDeServidor, mudancasPendentesDoServidor, readmeDoProjetoDeServidor, segredosNoDisco,
  type LinguagemDoProjetoDeServidor,
} from './repositorioDoServidor';
import { projetoNodeDaEtapa } from './saidasApiNode';
import { projetoCsharpDaEtapa } from './saidasApiCsharp';
import { projetoJavaDaEtapa } from './saidasApiJava';
import { projetoPythonDaEtapa } from './fluxoDoClubePython';
import { projetoRDaEtapa } from './fluxoDoClubeR';
import { TOKEN_DO_CLUBE } from './associacaoGuardada';
import { ignorados } from './gitignore';
import { rotasDeclaradas, variaveisLidas } from '../lib/leituraDoRepositorioDeServidor';

/*
  O repositório da lição das versões da CC-BE006, nas cinco linguagens.

  Como nas Saídas da CC-MB005, o que se confere é o caminho: um commit por
  mudança chega aos vinte e aos cinco dias, e o `git add .` chega aos cinco
  dias com dezesseis. O README é o de quem roda o projeto do zero, com as
  rotas e as variáveis lidas do código. E o segredo nunca entra num commit:
  nem o da história, nem o do `git add -f`.
*/

const LINGUAGENS: LinguagemDoProjetoDeServidor[] = ['node', 'csharp', 'java', 'pandas', 'r'];
const ULTIMA_ETAPA: Record<LinguagemDoProjetoDeServidor, () => Record<string, string>> = {
  node: () => projetoNodeDaEtapa('testes'),
  csharp: () => projetoCsharpDaEtapa('testes'),
  java: () => projetoJavaDaEtapa('testes'),
  pandas: () => projetoPythonDaEtapa('testes'),
  r: () => projetoRDaEtapa('testes'),
};
const IDS = VERIFICACOES_DO_REPOSITORIO_DE_SERVIDOR;

function sessao(linhas: string[], inicial: Maquina) {
  let maquina = inicial;
  for (const linha of linhas) maquina = rodar(maquina, linha).maquina;
  return maquina;
}

const verdes = (maquina: Maquina, ids = IDS) =>
  validarTerminal({ maquina, executados: [] }, ids).filter(r => r.passed).map(r => r.id);
const detalhe = (maquina: Maquina, id: string) => validarTerminal({ maquina, executados: [] }, [id])[0].detail;

const umPorArquivo = (l: LinguagemDoProjetoDeServidor) =>
  mudancasPendentesDoServidor(l).flatMap(m => [`git add ${m.arquivo}`, `git commit -m "${m.mensagem}"`]);

const comReadme = (l: LinguagemDoProjetoDeServidor, texto = readmeDoProjetoDeServidor(l)) => (m: Maquina) =>
  sessao(['git add README.md', 'git commit -m "Escreve a instalação, as variáveis e as rotas no README"'], escreverArquivo(m, 'README.md', texto));

const resolvido = (l: LinguagemDoProjetoDeServidor) => comReadme(l)(sessao(umPorArquivo(l), computadorDoProjetoDeServidor(l)));

describe.each(LINGUAGENS)('o repositório do projeto em %s', l => {
  const raiz = RAIZ_DO_PROJETO_DE_SERVIDOR[l];

  it('chega com quinze commits em quatro dias e cinco mudanças sem commit, em cinco arquivos', () => {
    const m = computadorDoProjetoDeServidor(l);
    const commits = commitsDoProjetoDeServidor(l);
    expect(m.repo?.commits).toHaveLength(15);
    expect(new Set(commits.map(c => c.data)).size).toBe(4);
    expect(commits.every(c => c.data! < m.hoje!)).toBe(true);
    const { modificados, novos, apagados } = mudancas(m);
    const pendentes = mudancasPendentesDoServidor(l).map(x => `${raiz}/${x.arquivo}`);
    expect(new Set(pendentes).size).toBe(5);
    expect([...modificados, ...novos, ...apagados].sort()).toEqual([...pendentes].sort());
  });

  it('cada commit muda alguma coisa, e o último é o projeto da lição dos testes, sem o que está ignorado', () => {
    const commits = commitsDoProjetoDeServidor(l);
    commits.forEach((c, i) => {
      if (i === 0) return;
      expect(JSON.stringify(c.arvore), c.mensagem).not.toBe(JSON.stringify(commits[i - 1].arvore));
    });
    const final = ULTIMA_ETAPA[l]();
    const regras = ignorados(final['.gitignore']);
    const versionados = Object.keys(final).filter(n => !regras.some(r => r.test(n)));
    const ultimo = commits[commits.length - 1].arvore;
    for (const nome of versionados) expect(ultimo[`${raiz}/${nome}`], nome).toBe(final[nome]);
    for (const caminho of Object.keys(ultimo)) {
      const nome = caminho.slice(raiz.length + 1);
      if (!(nome in final)) expect(['README.md', 'requirements.txt', 'instalar.R', 'Clube/Clube.csproj', 'Clube.Testes/Clube.Testes.csproj'], nome).toContain(nome);
    }
  });

  it('o segredo não está em commit nenhum da história', () => {
    for (const c of commitsDoProjetoDeServidor(l)) {
      for (const [caminho, texto] of Object.entries(c.arvore)) {
        expect(caminho, c.mensagem).not.toMatch(/\.env$|\.Renviron$/);
        expect(texto.includes(TOKEN_DO_CLUBE), `${c.mensagem}: ${caminho}`).toBe(false);
        for (const v of Object.values(segredosNoDisco(l))) expect(texto.includes(v.split('=')[1].trim()), caminho).toBe(false);
      }
    }
  });

  it('as mensagens da história e as da referência dizem o que mudou', () => {
    for (const c of commitsDoProjetoDeServidor(l)) expect(mensagemDiz(c.mensagem), c.mensagem).toBe(true);
    for (const x of mudancasPendentesDoServidor(l)) expect(mensagemDiz(x.mensagem), x.mensagem).toBe(true);
  });

  it('nenhuma tarefa abre verde', () => {
    expect(verdes(computadorDoProjetoDeServidor(l))).toEqual([]);
  });

  it('um commit por mudança e o README escrito e versionado fecham a lição', () => {
    expect(verdes(resolvido(l))).toEqual(IDS);
  });

  it('git add . chega ao quinto dia sem chegar aos vinte, e junta assuntos', () => {
    const m = comReadme(l)(sessao(['git add .', 'git commit -m "Ajusta a versão, o log e os testes"'], computadorDoProjetoDeServidor(l)));
    const v = verdes(m);
    expect(v).toContain('cincoDias');
    expect(v).toContain('arvoreLimpaSemSegredo');
    expect(v).not.toContain('vinteCommits');
    expect(v).not.toContain('umAssuntoPorCommit');
  });

  it('o README mexido depois do commit não é o que está versionado', () => {
    const m = escreverArquivo(resolvido(l), 'README.md', `${readmeDoProjetoDeServidor(l)}\nMais uma linha.\n`);
    expect(verdes(m)).not.toContain('leiameDoServidorVersionado');
  });

  it('o README sem o comando que sobe o projeto não diz como rodar do zero', () => {
    const semUso = readmeDoProjetoDeServidor(l).replace(/## Uso\n\n[^\n]*\n/, '## Uso\n\nSuba o projeto.\n');
    expect(verdes(escreverArquivo(resolvido(l), 'README.md', semUso), ['leiameDoServidorDoZero'])).toEqual([]);
  });

  it('a variável que o código lê e o README esquece não fecha', () => {
    const [variavel] = variaveisLidas(Object.fromEntries(Object.entries(commitsDoProjetoDeServidor(l)[14].arvore).map(([c, t]) => [c.slice(raiz.length + 1), t])));
    expect(variavel).toBeTruthy();
    const sem = readmeDoProjetoDeServidor(l).split('\n').filter(x => !x.includes(variavel)).join('\n');
    const m = escreverArquivo(resolvido(l), 'README.md', sem);
    expect(verdes(m, ['leiameDoServidorVariaveis'])).toEqual([]);
    expect(detalhe(m, 'leiameDoServidorVariaveis')).toContain(variavel);
  });
});

describe('as rotas e as etapas saem do código', () => {
  const arquivosDe = (l: LinguagemDoProjetoDeServidor) => {
    const raiz = RAIZ_DO_PROJETO_DE_SERVIDOR[l];
    return Object.fromEntries(Object.entries(commitsDoProjetoDeServidor(l)[14].arvore).map(([c, t]) => [c.slice(raiz.length + 1), t]));
  };

  it('as três APIs declaram as mesmas sete rotas, cada uma do seu jeito', () => {
    const formas = (l: LinguagemDoProjetoDeServidor) => rotasDeclaradas(arquivosDe(l)).map(r => `${r.metodo} ${r.forma}`).sort();
    expect(formas('node')).toHaveLength(7);
    expect(formas('csharp')).toEqual(formas('node'));
    expect(formas('java')).toEqual(formas('node'));
  });

  it('o fluxo de dados não declara rota nenhuma, e o README dele descreve as etapas', () => {
    expect(rotasDeclaradas(arquivosDe('pandas'))).toEqual([]);
    expect(rotasDeclaradas(arquivosDe('r'))).toEqual([]);
  });

  it('as variáveis são as que cada código lê', () => {
    expect(variaveisLidas(arquivosDe('node'))).toEqual(['CHAVE_DA_API']);
    expect(variaveisLidas(arquivosDe('csharp'))).toEqual(['CHAVE_DA_API']);
    expect(variaveisLidas(arquivosDe('java'))).toEqual(['CHAVE_DA_API']);
    expect(variaveisLidas(arquivosDe('pandas'))).toEqual(['ASSOCIACAO_TOKEN']);
    expect(variaveisLidas(arquivosDe('r'))).toEqual(['ASSOCIACAO_TOKEN']);
  });

  it('a rota que o README esquece não fecha, e o detalhe diz qual', () => {
    const sem = readmeDoProjetoDeServidor('java').replace(/^- `DELETE .*\n/m, '');
    const m = escreverArquivo(resolvido('java'), 'README.md', sem);
    expect(verdes(m, ['leiameDoServidorRotas'])).toEqual([]);
    expect(detalhe(m, 'leiameDoServidorRotas')).toContain('DELETE');
  });

  it('a rota escrita só com o método e o caminho não diz o que faz', () => {
    const seco = readmeDoProjetoDeServidor('node').replace(/^- `GET \/saidas`:.*$/m, '- `GET /saidas`');
    expect(verdes(escreverArquivo(resolvido('node'), 'README.md', seco), ['leiameDoServidorRotas'])).toEqual([]);
  });

  it('o fluxo que esquece a etapa do relatório não fecha', () => {
    const sem = readmeDoProjetoDeServidor('r').replace(/^4\. .*\n/m, '');
    const m = escreverArquivo(resolvido('r'), 'README.md', sem);
    expect(verdes(m, ['leiameDoServidorRotas'])).toEqual([]);
    expect(detalhe(m, 'leiameDoServidorRotas')).toContain('relatório');
  });
});

describe('o segredo do Node fica no disco e fora do repositório', () => {
  const raiz = RAIZ_DO_PROJETO_DE_SERVIDOR.node;

  it('o .env está no disco, e o git status não o mostra', () => {
    const m = computadorDoProjetoDeServidor('node');
    expect(rodar(m, 'cat .env').saida).toContain('CHAVE_DA_API=');
    expect(rodar(m, 'git status').saida).not.toMatch(/^\t\.env$/m);
  });

  it('o git add -f leva o .env, e a árvore limpa recusa mesmo depois de apagá-lo', () => {
    let m = sessao([...umPorArquivo('node'), 'git add -f .env', 'git commit -m "Guarda a chave no repositório"'], computadorDoProjetoDeServidor('node'));
    m = comReadme('node')(m);
    expect(verdes(m)).not.toContain('arvoreLimpaSemSegredo');
    expect(detalhe(m, 'arvoreLimpaSemSegredo')).toContain('.env');
    m = sessao(['git rm .env', 'rm .env'], m);
    expect(verdes(m, ['arvoreLimpaSemSegredo'])).toEqual([]);
  });

  it('o valor da chave copiado para o README é o segredo por outra porta', () => {
    const valor = segredosNoDisco('node')['.env'].split('=')[1].trim();
    const m = escreverArquivo(resolvido('node'), 'README.md', `${readmeDoProjetoDeServidor('node')}\nA chave de teste é ${valor}.\n`);
    expect(verdes(m, ['leiameDoServidorVariaveis'])).toEqual([]);
    expect(Object.keys(computadorDoProjetoDeServidor('node').repo!.commits.slice(-1)[0].arvore)).not.toContain(`${raiz}/.env`);
  });
});

describe('o .Renviron do R', () => {
  it('o .gitignore do disco já o esconde, antes mesmo de ser commitado', () => {
    let m = computadorDoProjetoDeServidor('r');
    m = escreverArquivo(m, '.Renviron', `ASSOCIACAO_TOKEN=${TOKEN_DO_CLUBE}\n`);
    m = comReadme('r')(sessao(['git add .', 'git commit -m "Guarda as mudanças da noite"'], m));
    expect(verdes(m, ['arvoreLimpaSemSegredo'])).toEqual(['arvoreLimpaSemSegredo']);
  });

  it('o token escrito no .Renviron.example vai para o repositório por outra porta', () => {
    let m = computadorDoProjetoDeServidor('r');
    m = escreverArquivo(m, '.Renviron', `ASSOCIACAO_TOKEN=${TOKEN_DO_CLUBE}\n`);
    m = escreverArquivo(m, '.Renviron.example', `ASSOCIACAO_TOKEN=${TOKEN_DO_CLUBE}\n`);
    m = comReadme('r')(sessao(umPorArquivo('r'), m));
    expect(verdes(m, ['arvoreLimpaSemSegredo'])).toEqual([]);
    expect(detalhe(m, 'arvoreLimpaSemSegredo')).toContain('.Renviron.example');
  });

  it('criado depois de commitar o .gitignore novo, fica de fora', () => {
    let m = sessao(umPorArquivo('r'), computadorDoProjetoDeServidor('r'));
    m = escreverArquivo(m, '.Renviron', `ASSOCIACAO_TOKEN=${TOKEN_DO_CLUBE}\n`);
    m = comReadme('r')(m);
    expect(verdes(m)).toEqual(IDS);
  });
});
