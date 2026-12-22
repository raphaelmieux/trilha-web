import { describe, it, expect } from 'vitest';
import { LICOES_DA_CC_SI004, trocarMain, type ContextoDoRust, type LicaoDaCcSi004 } from './metasDaCcSi004';
import { estadoInicialRust, interpretarRust, type EstadoDoRust, type ExecucaoDoRust, type PastaDoRust } from './terminalDoRust';
import {
  REF_CARGO, REF_POSSE, REF_OPTION, REF_RESULT, REF_TRACO, REF_VERIFICADOR, REF_EXPLICACAO, REF_LISTA, REF_COMPARACAO,
  REF_PROJETO, REF_README,
} from './referenciasDaCcSi004';
import { MODELO_CARGO } from './modelosDaCcSi004';

/**
 * As tarefas da CC-SI004: nenhuma abre verde, a referência levada pelo
 * terminal fecha todas, e cada caminho errado que a lição existe para recusar
 * deixa a tarefa dele vermelha.
 */

class Bancada {
  arquivos: PastaDoRust;
  estado: EstadoDoRust = estadoInicialRust();
  execucoes: ExecucaoDoRust[] = [];
  constructor(public licao: LicaoDaCcSi004) {
    // as lições partem do que a definição traz, e só a primeira chega sem o Cargo.toml
    this.arquivos = { ...LICOES_DA_CC_SI004[licao].arquivos };
  }
  digitar(linha: string, entrada = LICOES_DA_CC_SI004[this.licao].entrada) {
    const r = interpretarRust(linha, { arquivos: this.arquivos, estado: this.estado, entrada });
    this.estado = r.estado;
    if (r.arquivos) this.arquivos = r.arquivos;
    if (r.execucao) this.execucoes.push(r.execucao);
    return r;
  }
  escrever(nome: string, texto: string) { this.arquivos = { ...this.arquivos, [nome]: texto }; }
  get ctx(): ContextoDoRust { return { arquivos: this.arquivos, execucoes: this.execucoes }; }
  feitas() { return LICOES_DA_CC_SI004[this.licao].metas.filter(m => m.feita(this.ctx)).map(m => m.id); }
  falta() { return LICOES_DA_CC_SI004[this.licao].metas.filter(m => !m.feita(this.ctx)).map(m => `${m.id}: ${m.motivo?.(this.ctx) ?? ''}`); }
  feita(id: string) { return LICOES_DA_CC_SI004[this.licao].metas.find(m => m.id === id)!.feita(this.ctx); }
}

const LICOES = Object.keys(LICOES_DA_CC_SI004) as LicaoDaCcSi004[];

describe('as tarefas da CC-SI004', () => {
  it('são oito lições, e toda tarefa tem passo a passo', () => {
    expect(LICOES).toHaveLength(8);
    for (const l of LICOES) for (const m of LICOES_DA_CC_SI004[l].metas) expect(m.passos.length, `${l}/${m.id}`).toBeGreaterThan(0);
  });

  for (const l of LICOES) {
    it(`${l}: nenhuma tarefa abre feita`, () => {
      expect(new Bancada(l).feitas()).toEqual([]);
    });
  }
});

describe('a referência, pelo terminal, fecha cada lição', () => {
  it('cargo', () => {
    const b = new Bancada('cargo');
    b.digitar('cargo init');
    b.digitar('cargo build');
    b.escrever('src/main.rs', REF_CARGO);
    b.digitar('cargo build');
    b.digitar('./target/debug/clube');
    b.escrever('src/main.rs', REF_CARGO.replace('Clube Pioneiros', 'Clube Sentinelas'));
    b.digitar('./target/debug/clube');
    expect(b.falta()).toEqual([]);
  });

  it('cargo: o executável velho conta só quando o código mudou depois do build', () => {
    const b = new Bancada('cargo');
    b.digitar('cargo init');
    b.escrever('src/main.rs', REF_CARGO);
    b.digitar('cargo build');
    b.digitar('./target/debug/clube');
    expect(b.feita('executavel')).toBe(true);
    expect(b.feita('velho')).toBe(false);
    expect(b.feita('recusou')).toBe(false);
  });

  it('posse', () => {
    const b = new Bancada('posse');
    b.digitar('cargo build');
    b.escrever('src/main.rs', REF_POSSE);
    expect(b.falta()).toEqual([]);
  });

  it('posse: clonar a lista resolve o compilador e não a lição', () => {
    const b = new Bancada('posse');
    b.digitar('cargo build');
    b.escrever('src/main.rs', REF_POSSE.replace('mostrar(&lista);\n    inscrever', 'mostrar(&lista.clone());\n    inscrever'));
    expect(b.feita('emprestar')).toBe(false);
    expect(b.feita('mudar')).toBe(false);
  });

  it('posse: a saída escrita à mão acerta a entrada da lição e erra a de outro clube', () => {
    const b = new Bancada('posse');
    const main = 'fn main() {\n    let lista = vec![String::from("Ana"), String::from("Bia"), String::from("Caio")];\n    mostrar(&lista);\n    let mut l = lista;\n    inscrever(&mut l, "Diretor Paulo");\n    mostrar(&l);\n    encerrar(l);\n}\n';
    b.escrever('src/main.rs', trocarMain(REF_POSSE, main));
    expect(b.feita('emprestar')).toBe(false);
  });

  it('option', () => {
    const b = new Bancada('option');
    b.digitar('cargo run');
    b.escrever('src/main.rs', REF_OPTION);
    expect(b.falta()).toEqual([]);
  });

  it('option: o expect no lugar do unwrap continua podendo cair', () => {
    const b = new Bancada('option');
    b.escrever('src/main.rs', REF_OPTION.replace('match procurar(&lista, nome) {', 'match Some(procurar(&lista, nome).expect("membro")) {'));
    expect(b.feita('semUnwrap')).toBe(false);
  });

  it('result', () => {
    const b = new Bancada('result');
    b.digitar('cargo run');
    b.escrever('src/main.rs', REF_RESULT);
    expect(b.falta()).toEqual([]);
  });

  it('result: o match no lugar do ? fecha a saída e não a tarefa do ?', () => {
    const b = new Bancada('result');
    const semInterrogacao = REF_RESULT.replace(
      /let \(nome, idade\) = linha[^\n]*\n/,
      'let (nome, idade) = match linha.split_once(\';\') {\n        Some(p) => p,\n        None => return Err(String::from("falta o ponto e vírgula")),\n    };\n',
    ).replace(
      /let idade: u32 = idade[^\n]*\n/,
      'let idade: u32 = match idade.trim().parse() {\n        Ok(n) => n,\n        Err(_) => return Err(format!("idade inválida \\"{}\\"", idade.trim())),\n    };\n',
    );
    b.escrever('src/main.rs', semInterrogacao);
    expect(b.feita('ignorar')).toBe(true);
    expect(b.feita('interrogacao')).toBe(false);
  });

  it('traço', () => {
    const b = new Bancada('traco');
    b.digitar('cargo build');
    b.escrever('src/main.rs', REF_TRACO);
    expect(b.falta()).toEqual([]);
  });

  it('traço: cada impl se confere sem os outros', () => {
    const b = new Bancada('traco');
    const soMembro = REF_TRACO.replace(/impl Resumo for Unidade \{[\s\S]*?\n\}\n\nimpl fmt::Display for Unidade \{[\s\S]*?\n\}\n/, '');
    b.escrever('src/main.rs', soMembro);
    expect(b.feita('membro')).toBe(true);
    expect(b.feita('unidade')).toBe(false);
    expect(b.feita('display')).toBe(false);
  });

  it('traço: o resumo escrito à mão erra o clube do outro main', () => {
    const b = new Bancada('traco');
    b.escrever('src/main.rs', REF_TRACO.replace('format!("{}, {} anos", self.nome, self.idade)', 'if self.nome == "Ana" { String::from("Ana, 12 anos") } else { String::from("Bia, 11 anos") }'));
    expect(b.feita('membro')).toBe(false);
  });

  it('verificador', () => {
    const b = new Bancada('verificador');
    b.digitar('cargo check');
    b.escrever('src/main.rs', REF_VERIFICADOR);
    b.escrever('EXPLICACAO.md', REF_EXPLICACAO);
    expect(b.falta()).toEqual([]);
  });

  it('verificador: apagar a linha que dava erro não é consertar', () => {
    const b = new Bancada('verificador');
    b.escrever('src/main.rs', REF_VERIFICADOR.replace('    println!("Maior nome: {}", resultado);\n', ''));
    expect(b.feita('conserto')).toBe(false);
  });

  it('lista', () => {
    const b = new Bancada('lista');
    b.escrever('src/main.rs', REF_LISTA);
    b.escrever('COMPARACAO.md', REF_COMPARACAO);
    expect(b.falta()).toEqual([]);
  });

  it('lista: inserir, buscar e remover se conferem antes do Drop', () => {
    const b = new Bancada('lista');
    b.escrever('src/main.rs', REF_LISTA.replace(/impl Drop for No \{[\s\S]*?\n\}\n\n/, ''));
    expect(b.feitas()).toEqual(['inserir', 'buscar', 'remover']);
  });

  it('projeto', () => {
    const b = new Bancada('projeto');
    b.escrever('src/main.rs', REF_PROJETO);
    b.escrever('README.md', REF_README);
    b.digitar('cargo run -- membros.csv');
    expect(b.falta()).toEqual([]);
  });

  it('projeto: o resumo escrito à mão acerta o membros.csv e erra o de outro clube', () => {
    const b = new Bancada('projeto');
    b.escrever('src/main.rs', 'fn main() {\n    println!("Águia: 3 membros, média 12.00");\n    println!("Falcão: 2 membros, média 11.50");\n    println!("Tucano: 1 membros, média 12.00");\n}\n');
    expect(b.feita('resumo')).toBe(false);
  });

  it('projeto: o unwrap no arquivo cai, e a tarefa dos erros diz onde', () => {
    const b = new Bancada('projeto');
    b.escrever('src/main.rs', REF_PROJETO.replace(/let texto = match fs::read_to_string\(&args\[1\]\) \{[\s\S]*?\n {4}\};\n/, 'let texto = fs::read_to_string(&args[1]).unwrap();\n'));
    expect(b.feita('resumo')).toBe(true);
    expect(b.feita('erros')).toBe(false);
    expect(LICOES_DA_CC_SI004.projeto.metas.find(m => m.id === 'erros')!.motivo!(b.ctx)).toMatch(/pânico/);
  });

  it('só a primeira lição chega sem o Cargo.toml: é ela que ensina o cargo init', () => {
    expect(LICOES_DA_CC_SI004.cargo.arquivos['src/main.rs']).toBe(MODELO_CARGO);
    expect(LICOES_DA_CC_SI004.cargo.arquivos['Cargo.toml']).toBeUndefined();
    for (const l of LICOES.filter(x => x !== 'cargo')) expect(LICOES_DA_CC_SI004[l].arquivos['Cargo.toml'], l).toContain('name = "clube"');
  });
});
