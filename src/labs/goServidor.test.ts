import { describe, it, expect } from 'vitest';
import { CASOS_HTTP_GO, type CasoHttpGo } from './casosDeGoHttp';
import { compilarGo } from './goSimulado';
import { ProcessoGo } from './goServidor';
import { goDisponivel, normalizarGo } from './goDeVerdade';
import { servirNoGo, normalizarServidor, normalizarResposta, type RespostaDoCaso } from './goHttpDeVerdade';

/**
 * O servidor do simulador de Go responde o que o `net/http` do Go 1.24.7
 * responde: o código, os cabeçalhos na ordem em que o Go os escreve, o
 * corpo, e o que o processo escreve no terminal — o pânico que o servidor
 * recupera, o `log.Fatal` que o derruba, o padrão de rota que não registra.
 * Os casos foram tirados do Go de verdade, e no CI ele é rodado de novo.
 */

function simular(c: CasoHttpGo) {
  const comp = compilarGo(c.pasta);
  if (!comp.ok) return { compilacao: normalizarGo(comp.texto), respostas: [], saida: '', erro: '', codigo: null };
  const p = new ProcessoGo(comp.programa!, { arquivos: c.pasta });
  const respostas: RespostaDoCaso[] = [];
  if (p.estado === 'ouvindo') {
    for (const ped of c.pedidos) {
      const r = p.pedir({ metodo: ped.metodo, caminho: ped.caminho, porta: 8080, cabecalhos: ped.cabecalhos ?? [], corpo: ped.corpo ?? '' });
      respostas.push(normalizarResposta('falha' in r ? { falha: r.falha === 'recusado' ? 'recusado' : 'caiu' } : { status: r.status, cabecalhos: r.cabecalhos, corpo: r.corpo }));
    }
  }
  const vivo = p.estado === 'ouvindo';
  return {
    compilacao: '', respostas,
    saida: p.x.saida, erro: normalizarServidor(p.x.erro),
    codigo: vivo ? null : p.resultado!.codigo,
  };
}

const esperado = (c: CasoHttpGo) => ({ compilacao: c.compilacao, respostas: c.respostas, saida: c.saida, erro: c.erro, codigo: c.codigo });

describe('o servidor do simulador de Go responde o que o Go responde', () => {
  it('tem casos de rota, de cabeçalho, de JSON, de pânico e de registro', () => {
    expect(CASOS_HTTP_GO.length).toBeGreaterThanOrEqual(10);
    expect(CASOS_HTTP_GO.some(c => c.erro.includes('http: panic serving'))).toBe(true);
    expect(CASOS_HTTP_GO.some(c => c.erro.includes('conflicts with pattern'))).toBe(true);
    expect(CASOS_HTTP_GO.some(c => c.respostas.some(r => 'status' in r && r.status === 405))).toBe(true);
    expect(CASOS_HTTP_GO.some(c => c.respostas.some(r => 'falha' in r && r.falha === 'recusado'))).toBe(true);
  });
  for (const c of CASOS_HTTP_GO) {
    it(c.nome, () => {
      expect(simular(c)).toEqual(esperado(c));
    });
  }
});

describe.runIf(goDisponivel())('o Go de verdade responde o que os casos dizem', () => {
  for (const c of CASOS_HTTP_GO) {
    it(c.nome, async () => {
      const r = await servirNoGo(c.pasta, c.pedidos);
      expect({ ...r, respostas: r.respostas.map(normalizarResposta) }).toEqual(esperado(c));
    }, 300000);
  }
});
