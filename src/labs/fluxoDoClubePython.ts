import { TOKEN_DO_CLUBE, ENDERECO_DAS_INSCRICOES } from './associacaoGuardada';

/**
 * O fluxo de dados do clube em Python, etapa por etapa.
 *
 * Cada etapa é a referência de uma lição e a partida da seguinte, pela
 * decisão do almoxarifado da CC006 e da agenda da CC-FE007: mandar refazer a
 * coleta para poder tratar ensinaria que o trabalho anterior não conta.
 *
 * O fluxo é um arquivo só, `fluxo.py`, com uma função por passo e o
 * `if __name__ == '__main__':` em baixo — é ele que deixa o teste importar o
 * `tratar` sem disparar a coleta, e é por isso que o arquivo nasce com ele.
 */

export type EtapaDosDados = 'comeco' | 'coleta' | 'tratamento' | 'banco' | 'segredo' | 'falha' | 'testes';
const ORDEM: EtapaDosDados[] = ['comeco', 'coleta', 'tratamento', 'banco', 'segredo', 'falha', 'testes'];
const ja = (etapa: EtapaDosDados, desde: EtapaDosDados) => ORDEM.indexOf(etapa) >= ORDEM.indexOf(desde);

export const PROGRAMA_PYTHON = 'fluxo.py';
export const TESTE_PYTHON = 'test_fluxo.py';

function fluxo(etapa: EtapaDosDados): string {
  const tratamento = ja(etapa, 'tratamento');
  const banco = ja(etapa, 'banco');
  const segredo = ja(etapa, 'segredo');
  const falha = ja(etapa, 'falha');

  const imports = [
    'import json', falha ? 'import logging' : '', 'import os', banco ? 'import sqlite3' : '', segredo ? 'import sys' : '',
    tratamento ? 'import unicodedata' : '', falha ? 'import urllib.error' : '', 'import urllib.request',
  ].filter(Boolean);
  if (tratamento) imports.push('', 'import pandas as pd');

  const token = segredo
    ? `

def token():
    valor = os.environ.get('ASSOCIACAO_TOKEN')
    if not valor:
        sys.exit('Falta o token da associação: rode export ASSOCIACAO_TOKEN=... antes do python fluxo.py.')
    return valor
`
    : '';

  const buscar = segredo
    ? `def buscar_pagina(numero, chave):
    pedido = urllib.request.Request(f'{URL}?pagina={numero}', headers={'Authorization': f'Bearer {chave}'})
    with urllib.request.urlopen(pedido) as resposta:
        return json.load(resposta)`
    : `def buscar_pagina(numero):
    pedido = urllib.request.Request(f'{URL}?pagina={numero}', headers={'Authorization': f'Bearer {TOKEN}'})
    with urllib.request.urlopen(pedido) as resposta:
        return json.load(resposta)`;

  const arg = segredo ? ', chave' : '';
  const coletar = etapa === 'comeco'
    ? `def coletar() :
    return buscar_pagina(1)['inscricoes']`.replace('() :', '():')
    : `def coletar(${segredo ? 'chave' : ''}):
    primeira = buscar_pagina(1${arg})
    inscricoes = list(primeira['inscricoes'])
    for numero in range(2, primeira['total_paginas'] + 1):
        inscricoes.extend(buscar_pagina(numero${arg})['inscricoes'])
    return inscricoes`;

  const tratar = tratamento
    ? `


UNIDADES = ['Águia', 'Arara', 'Falcão', 'Onça', 'Tucano']


def chave_da_unidade(texto):
    sem_acento = unicodedata.normalize('NFD', texto).encode('ascii', 'ignore').decode()
    return sem_acento.strip().lower()


POR_CHAVE = {chave_da_unidade(u): u for u in UNIDADES}


def data_iso(texto):
    if '/' in texto:
        dia, mes, ano = texto.split('/')
        return f'{ano}-{mes}-{dia}'
    return texto


def tratar(inscricoes):
    df = pd.DataFrame(inscricoes).drop_duplicates(subset='id')
    df['unidade'] = df['unidade'].map(lambda u: POR_CHAVE[chave_da_unidade(u)])
    # A idade que falta continua faltando: Int64 guarda o vazio sem virar 12.0.
    df['idade'] = pd.to_numeric(df['idade']).astype('Int64')
    df['inscrito_em'] = df['inscrito_em'].map(data_iso)
    return df`
    : '';

  const guardar = banco
    ? `


def guardar(df):
    with sqlite3.connect('dados/clube.db') as conexao:
        # replace, e não append: rodar de novo troca a coleta, não soma outra.
        df.to_sql('inscricoes', conexao, if_exists='replace', index=False)


def publicar():
    with sqlite3.connect('dados/clube.db') as conexao:
        total = conexao.execute('SELECT COUNT(*) FROM inscricoes').fetchone()[0]
        pendentes = conexao.execute('SELECT COUNT(*) FROM inscricoes WHERE NOT pagou').fetchone()[0]
        por_unidade = conexao.execute(
            'SELECT unidade, COUNT(*) FROM inscricoes GROUP BY unidade ORDER BY unidade').fetchall()
    linhas = ['# Inscrições no campori', '', f'Total: {total} inscritos', f'Pagamento pendente: {pendentes}', '',
              '| Unidade | Inscritos |', '|---|---|']
    linhas += [f'| {unidade} | {quantos} |' for unidade, quantos in por_unidade]
    with open('relatorio.md', 'w', encoding='utf-8') as arquivo:
        arquivo.write('\\n'.join(linhas) + '\\n')`
    : '';

  const coletaNoMain = segredo ? 'coletar(token())' : 'coletar()';
  let main: string;
  if (falha) {
    main = `if __name__ == '__main__':
    chave = token()
    os.makedirs('logs', exist_ok=True)
    logging.basicConfig(filename='logs/fluxo.log', level=logging.INFO, encoding='utf-8',
                        format='%(asctime)s %(levelname)s %(message)s')
    try:
        inscricoes = coletar(chave)
    except urllib.error.URLError as erro:
        # URLError pega os dois: o 503 (HTTPError é filha dela) e a internet que caiu.
        logging.error('Coleta falhou: %s. O banco e o relatório ficaram como estavam.', erro)
        print(f'A associação não respondeu ({erro}). O banco e o relatório continuam os da última coleta.')
        sys.exit(1)
    salvar_brutas(inscricoes)
    df = tratar(inscricoes)
    df.to_csv('dados/inscricoes.csv', index=False)
    guardar(df)
    publicar()
    logging.info('Coleta ok: %d recebidas, %d inscrições depois do tratamento.', len(inscricoes), len(df))
    print(f'{len(df)} inscrições no banco, relatório publicado')`;
  } else if (banco) {
    main = `if __name__ == '__main__':
    inscricoes = ${coletaNoMain}
    salvar_brutas(inscricoes)
    df = tratar(inscricoes)
    df.to_csv('dados/inscricoes.csv', index=False)
    guardar(df)
    publicar()
    print(f'{len(df)} inscrições no banco, relatório publicado')`;
  } else if (tratamento) {
    main = `if __name__ == '__main__':
    inscricoes = coletar()
    salvar_brutas(inscricoes)
    df = tratar(inscricoes)
    df.to_csv('dados/inscricoes.csv', index=False)
    print(f'{len(inscricoes)} recebidas, {len(df)} depois do tratamento')`;
  } else {
    main = `if __name__ == '__main__':
    inscricoes = coletar()
    salvar_brutas(inscricoes)
    print(f'{len(inscricoes)} inscrições coletadas')`;
  }

  return `"""O fluxo de dados do clube: coleta as inscrições do campori na associação${tratamento ? ', trata' : ''}${banco ? ', guarda no banco e publica o relatório' : ''}."""
${imports.join('\n')}

URL = '${ENDERECO_DAS_INSCRICOES}'${segredo ? '' : `\nTOKEN = '${TOKEN_DO_CLUBE}'`}
${token}

${buscar}


${coletar}


def salvar_brutas(inscricoes):
    os.makedirs('dados', exist_ok=True)
    with open('dados/inscricoes_brutas.json', 'w', encoding='utf-8') as arquivo:
        json.dump(inscricoes, arquivo, ensure_ascii=False, indent=2)${tratar}${guardar}


${main}
`.replace(/\n{4,}/g, '\n\n\n');
}

const TESTES = `import unittest

from fluxo import chave_da_unidade, data_iso, tratar


def inscricao(**campos):
    base = {'id': 'PIO-9001', 'nome': 'Ana', 'idade': 12, 'unidade': 'Falcão', 'pagou': True, 'inscrito_em': '2027-03-05'}
    base.update(campos)
    return base


class TestTratamento(unittest.TestCase):
    def test_data_brasileira_vira_iso(self):
        self.assertEqual(data_iso('05/03/2027'), '2027-03-05')

    def test_data_iso_fica_como_esta(self):
        self.assertEqual(data_iso('2027-03-05'), '2027-03-05')

    def test_unidade_escrita_de_outro_jeito(self):
        self.assertEqual(chave_da_unidade(' FALCÃO '), chave_da_unidade('falcao'))
        df = tratar([inscricao(unidade=' FALCAO ')])
        self.assertEqual(df['unidade'].iloc[0], 'Falcão')

    def test_inscricao_repetida_conta_uma_vez(self):
        df = tratar([inscricao(), inscricao(), inscricao(id='PIO-9002')])
        self.assertEqual(len(df), 2)

    def test_idade_que_falta_continua_faltando(self):
        df = tratar([inscricao(idade=None), inscricao(id='PIO-9002', idade='13')])
        self.assertTrue(df['idade'].isna().iloc[0])
        self.assertEqual(df['idade'].iloc[1], 13)


if __name__ == '__main__':
    unittest.main()
`;

/** O projeto Python de uma etapa: o fluxo, o `.gitignore` e, nos testes, o arquivo de teste. */
export function projetoPythonDaEtapa(etapa: EtapaDosDados): Record<string, string> {
  const r: Record<string, string> = {
    [PROGRAMA_PYTHON]: fluxo(etapa),
    '.gitignore': ja(etapa, 'segredo') ? '__pycache__/\ndados/\nlogs/\n' : '__pycache__/\n',
  };
  if (ja(etapa, 'testes')) r[TESTE_PYTHON] = TESTES;
  return r;
}
