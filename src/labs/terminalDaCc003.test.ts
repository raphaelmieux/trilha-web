import { describe, expect, it } from 'vitest';
import { rodar, saidaDeErro, escreverArquivo, resolver, achar, type Maquina } from './terminal';
import { computadorDaLicao } from './computadores';
import { validarTerminal } from '../lib/terminalValidator';
import { VEREDAS, licoesDaVereda, type LicaoDeVereda } from '../curriculum/veredas';

/*
  Cada laboratório de terminal da CC003 tem de poder ser vencido.

  As travas de vereda conferem que eles abrem sem nada feito e que toda
  verificação tem passo a passo; nenhuma conferia que o passo a passo leva ao
  fim. E não levava: os módulos 4, 5 e 6 abriam num computador sem
  repositório, e quem seguia "editar lista.py, git restore lista.py" ou "git
  remote add origin" recebia `fatal: não é um repositório git` em todos.

  A solução de referência é o caminho que o passo a passo descreve, digitado
  como a tela recebe: `editar` abre o painel e salvar grava o arquivo; o resto
  passa pelo motor, e só conta como executado o que não deu erro — o mesmo
  `saidaDeErro` da tela. As tarefas ficam verdes de vez, como lá. E nenhum
  comando da referência pode dar erro: a referência que tropeça e acaba verde
  por outro caminho esconde exatamente o passo que não funciona.
*/

type Gesto = string | { editar: string; texto: string };

function vencer(licao: LicaoDeVereda & { tipo: 'terminal' }, gestos: Gesto[]) {
  let maquina: Maquina = computadorDaLicao(licao);
  const executados: string[] = [];
  const feitas = new Set<string>();
  const erros: string[] = [];
  const conferir = () => {
    for (const r of validarTerminal({ maquina, executados }, licao.verificacoes)) if (r.passed) feitas.add(r.id);
  };
  for (const g of gestos) {
    if (typeof g !== 'string') {
      maquina = escreverArquivo(maquina, resolver(maquina.cwd, g.editar), g.texto);
    } else {
      const r = rodar(maquina, g);
      maquina = r.maquina;
      if (saidaDeErro(r.saida)) erros.push(`${g} → ${r.saida.split('\n')[0]}`);
      else executados.push(g);
    }
    conferir();
  }
  return { faltam: licao.verificacoes.filter(id => !feitas.has(id)), erros, maquina };
}

const cc003 = VEREDAS.find(v => v.code === 'CC003')!;
const licao = (id: string) => {
  const l = licoesDaVereda(cc003).find(x => x.id === id);
  if (!l || l.tipo !== 'terminal') throw new Error(`a CC003 não tem o laboratório de terminal ${id}`);
  return l;
};

const README = `# Lista de presença da unidade

- Guarda os nomes da unidade
- Imprime a lista na tela

Para rodar: \`python3 lista.py\`

[Documentação do Python](https://docs.python.org/pt-br/3/)
`;

const REFERENCIAS: Record<string, Gesto[]> = {
  'm1-lab': ['pwd', 'cd projeto-do-clube', 'ls', 'ls -a', 'cat leiame.txt', 'cd ~', 'cd projeto-do-clube'],
  'm2-lab': [
    'cd projeto-do-clube', 'mkdir provas', 'touch provas/teste.txt', 'cp leiame.txt provas/',
    'mv provas/teste.txt provas/presenca.txt', 'rm provas/presenca.txt', 'rm -r provas',
  ],
  'm3-lab': [
    'cd ~/projeto-do-clube', 'git init', 'git status', 'git add .', 'git commit -m "Cria o programa da lista de presença"',
    ...['Acrescenta a Duda à unidade', 'Escreve o nome da unidade antes da lista', 'Põe os nomes em ordem alfabética', 'Marca cada nome com um traço']
      .flatMap((mensagem, i): Gesto[] => [
        { editar: 'lista.py', texto: `nomes = ["Ana", "Bruno", "Clara"]\n# versão ${i + 2}\nfor n in nomes:\n    print(n)\n` },
        'git add lista.py', `git commit -m "${mensagem}"`,
      ]),
    'git log', 'git log --oneline',
  ],
  'm4-lab': [
    { editar: 'lista.py', texto: 'nomes = ["Ana"]\n' }, 'git status', 'git restore lista.py',
    'git checkout -b experimento', 'git branch',
    { editar: 'lista.py', texto: 'nomes = ["Ana", "Bruno", "Clara", "Duda"]\n\nfor n in nomes:\n    print(n)\nprint(len(nomes), "presentes")\n' },
    'git add .', 'git commit -m "Acrescenta a contagem de presentes"',
    'git checkout main', 'git merge experimento', 'cat lista.py', 'git log',
  ],
  'm5-lab': ['git remote add origin https://exemplo/clube.git', 'git remote -v', 'git push', 'git pull', 'cat leiame.txt'],
  'm6-lab': ['touch README.md', { editar: 'README.md', texto: README }, 'git add README.md', 'git commit -m "Escreve o README do projeto"'],
};

describe('os laboratórios de terminal da CC003 podem ser vencidos', () => {
  const terminais = licoesDaVereda(cc003).filter(l => l.tipo === 'terminal');

  it('todo laboratório de terminal tem uma referência, e toda referência tem laboratório', () => {
    expect(terminais.length).toBeGreaterThan(0);
    expect(Object.keys(REFERENCIAS).sort()).toEqual(terminais.map(l => l.id).sort());
  });

  it.each(Object.keys(REFERENCIAS))('a referência de %s fecha a lista, sem nenhum comando dar erro', id => {
    const { faltam, erros } = vencer(licao(id), REFERENCIAS[id]);
    expect(erros, 'a referência tropeçou').toEqual([]);
    expect(faltam, 'ficou tarefa por fazer').toEqual([]);
  });

  /*
    O repositório pronto é o do módulo 3, e não um atalho: a pessoa chega
    dentro da pasta do projeto, com cinco commits, nada por registrar, e a
    seta para cima vazia.
  */
  it('os módulos 4, 5 e 6 partem do repositório que o módulo 3 deixou', () => {
    for (const id of ['m4-lab', 'm5-lab', 'm6-lab']) {
      const m = computadorDaLicao(licao(id));
      expect(m.cwd, id).toBe('/home/desbravador/projeto-do-clube');
      expect(m.repo?.commits.length, id).toBe(5);
      expect(m.historico, id).toEqual([]);
      expect(rodar(m, 'git status').saida, id).not.toMatch(/fatal/);
      expect(achar(m.disco, '/home/desbravador/projeto-do-clube/lista.py'), id).not.toBeNull();
    }
  });
});
