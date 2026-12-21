import { describe, it, expect } from 'vitest';
import {
  PROJETO_DA_CC_SI003, RODADAS_DA_FERRAMENTA, cenariosDoServico, rodarFerramenta, servir, opcoesDoCodigo, rotasDoCodigo,
  type ModalidadeDoProjetoGo, type ContextoDoProjetoGo, type PedidoDoClienteGo,
} from './projetoDaCcSi003';
import { interpretarGo, estadoInicialGo, type EstadoDoGo, type ExecucaoDoGo } from './terminalDoGo';
import type { ProcessoGo } from './goServidor';
import { goDisponivel, rodarNoGo } from './goDeVerdade';
import { servirNoGo } from './goHttpDeVerdade';
import { GO_MOD } from './modelosDaCcSi003';
import * as R from './referenciasDaCcSi003';
import type { PastaGo } from './goSimulado';

/*
  O projeto da CC-SI003, conferido como a pessoa o faria: pelo terminal e,
  no serviço, pelo cliente de testes mandando pedidos ao processo de pé.

  Nenhuma tarefa abre verde, a solução de referência fecha todas, e cada
  caminho errado tem a sua trava: a lista escrita à mão, o arquivo que não
  vem da opção, o resumo em ordem alfabética, o panic no arquivo que falta, a
  primeira linha com defeito que derruba as outras; no serviço, a lista
  nunca criada que sai null, o http.Error sem return, a porta errada, as
  vagas que nunca acabam. E as referências rodam no Go 1.24.7 de verdade,
  com cada entrada e cada pedido que as tarefas usam.
*/

class Sessao {
  arquivos: PastaGo;
  estado: EstadoDoGo = estadoInicialGo();
  execucoes: ExecucaoDoGo[] = [];
  cliente: PedidoDoClienteGo[] = [];
  servidor: { p: ProcessoGo; fontes: string } | null = null;
  constructor(public modalidade: ModalidadeDoProjetoGo) {
    this.arquivos = { ...PROJETO_DA_CC_SI003[modalidade].arquivos };
  }
  digitar(linha: string): string {
    const r = interpretarGo(linha, { arquivos: this.arquivos, estado: this.estado });
    this.estado = r.estado;
    if (r.arquivos) this.arquivos = r.arquivos;
    if (r.execucao) this.execucoes.push(r.execucao);
    if (r.servidor) this.servidor = { p: r.servidor, fontes: r.execucao!.rodou! };
    return r.terminal.map(t => t.t).join('');
  }
  pedir(metodo: string, caminho: string, corpo = '') {
    const pedido = { metodo, caminho, porta: 8080, cabecalhos: [] as [string, string][], corpo };
    const resposta = this.servidor ? this.servidor.p.pedir(pedido) : { falha: 'recusado' as const, mensagem: 'connect ECONNREFUSED 127.0.0.1:8080' };
    this.cliente.push({ pedido, resposta, fontes: this.servidor?.fontes ?? null });
    return resposta;
  }
  ctrlC() { this.servidor?.p.parar(); this.servidor = null; }
  escrever(nome: string, texto: string) { this.arquivos = { ...this.arquivos, [nome]: texto }; }
  get ctx(): ContextoDoProjetoGo { return { arquivos: this.arquivos, execucoes: this.execucoes, cliente: this.cliente }; }
  feitas() { return Object.fromEntries(PROJETO_DA_CC_SI003[this.modalidade].metas.map(m => [m.id, m.feita(this.ctx)])); }
  motivo(id: string) { return PROJETO_DA_CC_SI003[this.modalidade].metas.find(m => m.id === id)!.motivo?.(this.ctx); }
}

function ferramentaPronta(main = R.REF_PROJETO_CLI, readme = R.REF_README_CLI) {
  const s = new Sessao('cli');
  s.digitar('go mod init clube');
  s.escrever('main.go', main);
  s.escrever('README.md', readme);
  s.digitar('go build');
  s.digitar('./clube -arquivo membros.csv');
  return s;
}

function servicoPronto(main = R.REF_PROJETO_HTTP, readme = R.REF_README_HTTP) {
  const s = new Sessao('http');
  s.digitar('go mod init clube');
  s.escrever('main.go', main);
  s.escrever('README.md', readme);
  s.digitar('go build');
  s.digitar('./clube');
  s.pedir('GET', '/unidades');
  return s;
}

describe('o projeto abre com tudo por fazer', () => {
  for (const m of ['cli', 'http'] as const) {
    it(m, () => {
      const s = new Sessao(m);
      expect(PROJETO_DA_CC_SI003[m].metas.filter(x => x.feita(s.ctx)).map(x => x.id)).toEqual([]);
      for (const x of PROJETO_DA_CC_SI003[m].metas) {
        expect(x.passos.length, x.id).toBeGreaterThan(0);
        expect(x.motivo?.(s.ctx), x.id).toBeTruthy();
      }
    });
  }
  it('as duas modalidades têm ids próprios', () => {
    const ids = [...PROJETO_DA_CC_SI003.cli.metas, ...PROJETO_DA_CC_SI003.http.metas].map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('a ferramenta de linha de comando', () => {
  it('a referência fecha tudo pelo terminal', () => {
    const s = ferramentaPronta();
    expect(s.feitas()).toEqual(Object.fromEntries(PROJETO_DA_CC_SI003.cli.metas.map(m => [m.id, true])));
    expect(s.digitar('./clube -arquivo faltando.csv')).toBe('erro: open faltando.csv: no such file or directory\n');
  });

  it('o binário velho não vale: mudou o código, go build de novo', () => {
    const s = ferramentaPronta();
    s.escrever('main.go', `${R.REF_PROJETO_CLI}\n// mexi\n`);
    expect(s.feitas()['cli-binario']).toBe(false);
    s.digitar('go build');
    expect(s.feitas()['cli-binario']).toBe(false);
    s.digitar('./clube -arquivo=membros.csv');
    expect(s.feitas()['cli-binario']).toBe(true);
  });

  it('a lista escrita à mão acerta o clube e erra o outro', () => {
    const decorada = `package main

import (
	"flag"
	"fmt"
)

func main() {
	flag.String("arquivo", "", "")
	flag.Parse()
	for _, l := range []string{"Ana (Águia, 12 anos)", "Bruno (Falcão, 13 anos)", "Carla (Águia, 11 anos)", "Davi (Tucano, 14 anos)", "Fernanda (Tucano, 12 anos)", "Gabriel (Falcão, 15 anos)", "total: 6"} {
		fmt.Println(l)
	}
}
`;
    const s = ferramentaPronta(decorada);
    expect(s.feitas()['cli-lista']).toBe(false);
    expect(s.motivo('cli-lista')).toContain('outro-clube.csv');
  });

  it('o arquivo escrito no código, e não lido da opção, erra o outro clube', () => {
    const s = ferramentaPronta(R.REF_PROJETO_CLI.replace('ler(*arquivo)', 'ler("membros.csv")'));
    expect(s.feitas()['cli-lista']).toBe(false);
    expect(s.feitas()['cli-sem-arquivo']).toBe(false);
  });

  it('o resumo em ordem alfabética erra o outro clube', () => {
    const alfabetica = R.REF_PROJETO_CLI.replace('"os"\n', '"os"\n\t"sort"\n').replace('\t\tfor _, u := range ordem {', '\t\tsort.Strings(ordem)\n\t\tfor _, u := range ordem {');
    const s = ferramentaPronta(alfabetica);
    expect(s.feitas()['cli-resumo']).toBe(false);
    // em bytes, "Águia" vem depois de "Tucano": a ordem alfabética do sort erra já no primeiro arquivo
    expect(s.motivo('cli-resumo')).toContain('-resumo');
  });

  it('o arquivo que falta não pode virar panic', () => {
    const s = ferramentaPronta(R.REF_PROJETO_CLI.replace('fmt.Fprintln(os.Stderr, "erro:", err)\n\t\tos.Exit(1)', 'panic(err)'));
    expect(s.feitas()['cli-sem-arquivo']).toBe(false);
    expect(s.motivo('cli-sem-arquivo')).toContain('panic');
  });

  it('o erro escrito na saída padrão não vale', () => {
    const s = ferramentaPronta(R.REF_PROJETO_CLI.replace('fmt.Fprintln(os.Stderr, "erro:", err)', 'fmt.Println("erro:", err)'));
    expect(s.feitas()['cli-sem-arquivo']).toBe(false);
  });

  it('a linha com defeito não pode derrubar as outras', () => {
    const derruba = R.REF_PROJETO_CLI.replace(
      'fmt.Fprintf(os.Stderr, "linha %d: idade inválida: %q\\n", linha, partes[2])\n\t\t\tcontinue',
      'return nil, fmt.Errorf("linha %d: idade inválida: %q", linha, partes[2])');
    const s = ferramentaPronta(derruba);
    expect(s.feitas()['cli-defeito']).toBe(false);
    expect(s.feitas()['cli-lista']).toBe(false);
  });

  it('o README cita cada opção do código', () => {
    const s = ferramentaPronta(R.REF_PROJETO_CLI, R.REF_README_CLI.replace('- `-resumo` conta quantos membros tem cada unidade.\n', ''));
    expect(s.feitas()['cli-readme']).toBe(false);
    expect(s.motivo('cli-readme')).toContain('-resumo');
    expect(opcoesDoCodigo(R.REF_PROJETO_CLI)).toEqual(['arquivo', 'unidade', 'resumo']);
  });
});

describe('o serviço HTTP', () => {
  it('a referência fecha tudo pelo terminal e pelo cliente de testes', () => {
    const s = servicoPronto();
    expect(s.feitas()).toEqual(Object.fromEntries(PROJETO_DA_CC_SI003.http.metas.map(m => [m.id, true])));
    const r = s.pedir('POST', '/inscricoes', '{"nome":"Ana","unidade":"Tucano","idade":12}');
    expect('status' in r && r.status).toBe(201);
  });

  it('o ./clube não volta para o prompt, e o go run diz signal: interrupt no Ctrl+C', () => {
    const s = new Sessao('http');
    s.digitar('go mod init clube');
    s.escrever('main.go', R.REF_PROJETO_HTTP);
    const r = interpretarGo('go run .', { arquivos: s.arquivos, estado: s.estado });
    expect(r.servidor?.porta).toBe(8080);
    expect(r.execucao?.ouvindo).toBe(8080);
    r.servidor!.parar();
  });

  it('a resposta de um servidor velho não vale', () => {
    const s = servicoPronto();
    s.escrever('main.go', `${R.REF_PROJETO_HTTP}\n// mexi\n`);
    expect(s.feitas()['http-de-pe']).toBe(false);
    expect(s.motivo('http-de-pe')).toContain('Ctrl+C');
    s.ctrlC();
    s.digitar('go build');
    s.digitar('./clube');
    s.pedir('GET', '/unidades');
    expect(s.feitas()['http-de-pe']).toBe(true);
  });

  it('sem ninguém de pé, o pedido é recusado e não conta', () => {
    const s = servicoPronto();
    s.ctrlC();
    s.cliente = [];
    const r = s.pedir('GET', '/unidades');
    expect('falha' in r && r.falha).toBe('recusado');
    expect(s.feitas()['http-de-pe']).toBe(false);
  });

  it('a lista nunca criada sai null, e o motivo diz por quê', () => {
    const s = servicoPronto(R.REF_PROJETO_HTTP.replace('inscricoes = []Inscricao{}', 'inscricoes []Inscricao'));
    expect(s.feitas()['http-inscreve']).toBe(false);
    expect(s.motivo('http-inscreve')).toContain('null');
  });

  it('o http.Error sem return inscreve mesmo assim', () => {
    const s = servicoPronto(R.REF_PROJETO_HTTP.replace(
      'http.Error(w, "nome vazio ou idade fora de 10 a 15 anos", http.StatusBadRequest)\n\t\treturn',
      'http.Error(w, "nome vazio ou idade fora de 10 a 15 anos", http.StatusBadRequest)'));
    expect(s.feitas()['http-recusa']).toBe(false);
  });

  it('a lista escrita no código erra o dados.go de outro clube', () => {
    const fixa = R.REF_PROJETO_HTTP.replace('responder(w, http.StatusOK, unidades)\n}', 'w.Header().Set("Content-Type", "application/json")\n\tw.Write([]byte(`[{"nome":"Águia","vagas":3},{"nome":"Falcão","vagas":2},{"nome":"Tucano","vagas":4}]` + "\\n"))\n}');
    const s = servicoPronto(fixa);
    expect(s.feitas()['http-lista']).toBe(false);
    expect(s.motivo('http-lista')).toContain('outro clube');
  });

  it('sem o Content-Type, o JSON não vale', () => {
    const s = servicoPronto(R.REF_PROJETO_HTTP.replace('\tw.Header().Set("Content-Type", "application/json")\n', ''));
    expect(s.feitas()['http-lista']).toBe(false);
    expect(s.motivo('http-lista')).toContain('Content-Type');
  });

  it('a porta errada não vale', () => {
    const s = servicoPronto(R.REF_PROJETO_HTTP.replace(':8080', ':3000'));
    expect(s.feitas()['http-lista']).toBe(false);
    expect(s.motivo('http-lista')).toContain('3000');
    expect(s.feitas()['http-de-pe']).toBe(false);
  });

  it('as vagas que nunca acabam', () => {
    const s = servicoPronto(R.REF_PROJETO_HTTP.replace('\tif unidades[i].Vagas == 0 {\n\t\thttp.Error(w, "sem vagas", http.StatusConflict)\n\t\treturn\n\t}\n', ''));
    expect(s.feitas()['http-vagas']).toBe(false);
    expect(s.motivo('http-vagas')).toContain('409');
  });

  it('o README cita cada rota do código', () => {
    const s = servicoPronto(R.REF_PROJETO_HTTP, R.REF_README_HTTP.replace('- GET /inscricoes — as inscrições feitas até agora.\n', ''));
    expect(s.feitas()['http-readme']).toBe(false);
    expect(s.motivo('http-readme')).toContain('GET /inscricoes');
    expect(rotasDoCodigo(R.REF_PROJETO_HTTP)).toEqual(['GET /unidades', 'GET /unidades/{nome}', 'POST /inscricoes', 'GET /inscricoes']);
  });

  it('cada cenário começa do zero', () => {
    const pasta = { 'go.mod': GO_MOD, ...PROJETO_DA_CC_SI003.http.arquivos, 'main.go': R.REF_PROJETO_HTTP };
    const um = servir(pasta, undefined, [{ metodo: 'POST', caminho: '/inscricoes', corpo: '{"nome":"Ana","unidade":"Tucano","idade":12}' }]);
    const dois = servir(pasta, undefined, [{ metodo: 'GET', caminho: '/inscricoes' }]);
    expect(um.subiu && dois.subiu).toBe(true);
    if (dois.subiu) expect('corpo' in dois.respostas[0] && dois.respostas[0].corpo).toBe('[]\n');
  });
});

describe.runIf(goDisponivel())('as referências do projeto no Go de verdade', () => {
  it('a ferramenta escreve o mesmo, com cada opção e cada arquivo', () => {
    const pasta = { 'go.mod': GO_MOD, ...PROJETO_DA_CC_SI003.cli.arquivos, 'main.go': R.REF_PROJETO_CLI };
    for (const r of RODADAS_DA_FERRAMENTA) {
      const sim = rodarFerramenta(pasta, r.args, r.extras)!;
      const go = rodarNoGo({ ...pasta, ...r.extras }, { args: r.args });
      expect({ saida: go.saida, erro: go.erro, codigo: go.codigo }, r.args.join(' ')).toEqual({ saida: sim.saida, erro: sim.erro, codigo: sim.codigo });
    }
  }, 300000);

  it('o serviço responde o mesmo, em cada cenário', async () => {
    const base = { 'go.mod': GO_MOD, 'main.go': R.REF_PROJETO_HTTP };
    for (const c of cenariosDoServico()) {
      const pasta = { ...base, 'dados.go': c.dados };
      const sim = servir(pasta, undefined, c.pedidos);
      expect(sim.subiu).toBe(true);
      if (!sim.subiu) continue;
      const go = await servirNoGo(pasta, c.pedidos.map(p => ({ ...p, cabecalhos: p.corpo !== undefined ? [['Content-Type', 'application/json'] as [string, string]] : [] })));
      const resumir = (r: { status: number; cabecalhos: [string, string][]; corpo: string } | { falha: string }) => ('falha' in r ? r : {
        status: r.status,
        tipo: r.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1],
        corpo: r.corpo,
      });
      expect(go.respostas.map(resumir), JSON.stringify(c.pedidos)).toEqual(sim.respostas.map(r => resumir('falha' in r ? { falha: r.falha } : r)));
    }
  }, 300000);
});
