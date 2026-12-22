import { describe, it, expect } from 'vitest';
import { cargoRun } from './rustSimulado';
import { rustDisponivel, rodarNoRust, normalizarValgrind, CARGO_TOML } from './rustDeVerdade';
import { fichasDoCampori, csvDasFichas, nomesParaBuscar } from './fichasDoCampori';
import { BUSCA_EM_RUST as BUSCA } from './buscaEmRust';

const FICHAS = fichasDoCampori();
const ARQUIVOS = { 'fichas.csv': csvDasFichas(FICHAS), 'nomes.txt': nomesParaBuscar(FICHAS) };

/*
  O Valgrind do simulador de Rust contra o de verdade: os mesmos programas,
  com o memcheck e com o DHAT, comparados nos resumos e nos quadros do
  programa. É daqui que saem os tamanhos dos blocos que o heap do simulador
  conta (rustHeap.ts).
*/

interface Caso { nome: string; fonte: string; args?: string[]; arquivos?: Record<string, string>; ferramenta: 'memcheck' | 'memcheck-full' | 'dhat'; release?: boolean }

const main = (corpo: string, antes = '') => `${antes}fn main() {\n${corpo}\n}\n`;

export const CASOS_DO_VALGRIND_RUST: Caso[] = [
  { nome: 'vazio', fonte: main(''), ferramenta: 'memcheck' },
  { nome: 'println', fonte: main('    println!("oi");'), ferramenta: 'memcheck' },
  { nome: 'texto e vetor', fonte: main('    let s = String::from("abc");\n    let mut v: Vec<u64> = Vec::new();\n    for i in 0..5 {\n        v.push(i);\n    }\n    println!("{} {}", s, v.len());'), ferramenta: 'memcheck' },
  { nome: 'format com variável', fonte: main('    let n = 3;\n    let s = format!("membro {}", n);\n    let t = format!("{} anos", n * 4);\n    println!("{} {}", s, t);'), ferramenta: 'memcheck' },
  { nome: 'split e collect', fonte: main('    let v: Vec<&str> = "1;Ana;Falcão;10".split(\';\').collect();\n    let w: Vec<&str> = "a;b;c;d;e;f".split(\';\').collect();\n    println!("{} {}", v.len(), w.len());'), ferramenta: 'memcheck' },
  { nome: 'hashmap', fonte: main('    let mut m: HashMap<String, u32> = HashMap::new();\n    for i in 0..10 {\n        m.insert(format!("k{}", i), i);\n    }\n    println!("{}", m.len());', 'use std::collections::HashMap;\n\n'), ferramenta: 'memcheck' },
  { nome: 'args', fonte: main('    let a: Vec<String> = std::env::args().collect();\n    println!("{}", a.len());'), args: ['--arquivo', 'fichas.csv'], ferramenta: 'memcheck' },
  { nome: 'leak', fonte: main('    let mut nomes: Vec<&\'static str> = Vec::new();\n    for i in 0..3 {\n        let s = format!("membro {}", i);\n        nomes.push(s.leak());\n    }\n    println!("{}", nomes.len());'), ferramenta: 'memcheck-full' },
  { nome: 'forget', fonte: main('    let v = vec![1u64, 2, 3];\n    std::mem::forget(v);\n    println!("x");'), ferramenta: 'memcheck-full' },
  { nome: 'exit', fonte: main('    let v = vec![1u64, 2, 3];\n    let s = String::from("abc");\n    println!("{} {}", v.len(), s);\n    std::process::exit(1);'), ferramenta: 'memcheck-full' },
  { nome: 'busca memcheck', fonte: BUSCA, args: ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], arquivos: ARQUIVOS, ferramenta: 'memcheck' },
  { nome: 'busca nome memcheck', fonte: BUSCA, args: ['--arquivo', 'fichas.csv', '--nome', FICHAS[0].nome], arquivos: ARQUIVOS, ferramenta: 'memcheck' },
  { nome: 'busca dhat', fonte: BUSCA, args: ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], arquivos: ARQUIVOS, ferramenta: 'dhat' },
  { nome: 'busca dhat release', fonte: BUSCA, args: ['--arquivo', 'fichas.csv', '--consultas', 'nomes.txt'], arquivos: ARQUIVOS, ferramenta: 'dhat', release: true },
  { nome: 'dhat grande', fonte: main('    println!("x");\n    let b = vec![0u8; 100000];\n    println!("{}", b.len());'), ferramenta: 'dhat' },
];

function simular(c: Caso) {
  const pasta = { 'Cargo.toml': CARGO_TOML, 'src/main.rs': c.fonte };
  const perfil = c.release ? 'release' : 'debug';
  const r = cargoRun(pasta, {
    args: c.args, arquivos: c.arquivos, valgrind: c.ferramenta, programa: `./target/${perfil}/clube`, perfil: c.release ? 'release' : 'dev',
    limiteDePassos: 50_000_000,
  });
  return { saida: r.execucao?.saida ?? '', erro: normalizarValgrind(r.execucao?.erro ?? r.partes.map(p => p.texto).join('')), codigo: r.execucao?.codigo };
}

describe('o Valgrind do simulador de Rust escreve alguma coisa', () => {
  it('o memcheck do programa vazio', () => {
    const r = simular(CASOS_DO_VALGRIND_RUST[0]);
    expect(r.erro).toContain('HEAP SUMMARY');
    expect(r.erro).toContain('9 allocs, 8 frees, 2,620 bytes allocated');
  });
});

describe.runIf(rustDisponivel())('o Valgrind do simulador de Rust contra o de verdade', () => {
  for (const c of CASOS_DO_VALGRIND_RUST) {
    it(c.nome, () => {
      const v = rodarNoRust({ 'src/main.rs': c.fonte }, { args: c.args, arquivos: c.arquivos, valgrind: c.ferramenta, release: c.release });
      const s = simular(c);
      const semTempo = (t = '') => t.replace(/\d+ µs/g, 'N µs');
      expect(semTempo(s.saida)).toBe(semTempo(v.saida));
      // o pico do simulador espera a varredura: sai igual ou acima do de verdade, e no máximo 1 KiB ou 1% acima
      const pico = (t: string) => t.match(/At t-gmax: ([\d,]+) bytes in ([\d,]+) blocks/);
      const real = normalizarValgrind(v.erro ?? '');
      const [ps, pr] = [pico(s.erro), pico(real)];
      if (ps && pr) {
        const [bs, br] = [Number(ps[1].replace(/,/g, '')), Number(pr[1].replace(/,/g, ''))];
        expect(bs).toBeGreaterThanOrEqual(br);
        expect(bs - br).toBeLessThanOrEqual(Math.max(1024, br / 100));
      }
      const semPico = (t: string) => t.replace(/At t-gmax: [^\n]*/, 'At t-gmax: P');
      expect(semPico(s.erro)).toBe(semPico(real));
    }, 240000);
  }
});
