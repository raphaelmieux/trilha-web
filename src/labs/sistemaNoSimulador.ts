import { compilarCpp, executarProgramaCpp } from './cppSimulado';
import { compilarGo, executarGo } from './goSimulado';
import { cargoRun } from './rustSimulado';
import { argumentoNaLinhaDoValgrind } from './linhaDoValgrind';
import type { LinguagemDoSistema } from './buscaDoSistema';
import type { RodarSistema, ExecucaoDoSistema } from './projetoDeSistema';

/**
 * Como cada linguagem compila e roda a busca da CC-SI005 nos simuladores:
 * o que a conferência chama, e o que o terminal do laboratório chama também,
 * para os dois verem o mesmo programa.
 *
 * O limite de passos é o das lições que demoram de propósito: a busca que
 * olha ficha por ficha, com 200 nomes em quatro mil fichas, são oitocentas
 * mil comparações, e o limite padrão a pararia como laço sem fim.
 */
const LIMITE = 5e8;

const rodarCpp: RodarSistema = (programa, c, dados) => {
  const comp = compilarCpp(programa, ['busca.cpp'], {});
  if (!comp.ok || !comp.programa) return { compilou: false, compilacao: comp.texto, saida: '', erro: '', codigo: 1 };
  const r = executarProgramaCpp(comp.programa, {
    args: c.args, programa: './busca', arquivos: { ...programa, ...dados }, saidaEhTerminal: false,
    valgrind: c.ferramenta === 'memcheck', leakCheckFull: true, dhat: c.ferramenta === 'dhat',
    comando: ['./busca', ...c.args].map(argumentoNaLinhaDoValgrind).join(' '), limiteDePassos: LIMITE,
  });
  return { compilou: true, compilacao: comp.texto, saida: r.saida, erro: r.erro, codigo: r.codigo };
};

const rodarGo: RodarSistema = (programa, c, dados) => {
  const comp = compilarGo(programa);
  if (!comp.ok || !comp.programa) return { compilou: false, compilacao: comp.texto, saida: '', erro: '', codigo: 1, foraDoSimulador: comp.foraDoSimulador };
  const r = executarGo(comp.programa, { args: c.args, arquivos: { ...programa, ...dados }, programa: './busca', limitePassos: LIMITE });
  return { compilou: true, compilacao: '', saida: r.saida, erro: r.erro, codigo: r.codigo, foraDoSimulador: r.foraDoSimulador };
};

const rodarRust: RodarSistema = (programa, c, dados) => {
  const r = cargoRun(programa, {
    pacote: 'busca', args: c.args, arquivos: { ...programa, ...dados }, programa: './target/debug/busca',
    valgrind: c.ferramenta === 'memcheck' ? 'memcheck-full' : c.ferramenta, limiteDePassos: LIMITE,
    comando: ['./target/debug/busca', ...c.args].map(argumentoNaLinhaDoValgrind).join(' '),
  });
  if (!r.compilou) return { compilou: false, compilacao: r.compilacao.texto, saida: '', erro: '', codigo: 101, foraDoSimulador: r.foraDoSimulador };
  const e: ExecucaoDoSistema = { compilou: true, compilacao: '', saida: r.execucao?.saida ?? '', erro: r.execucao?.erro ?? '', codigo: r.codigo, foraDoSimulador: r.foraDoSimulador };
  return e;
};

export const RODAR_NO_SIMULADOR: Record<LinguagemDoSistema, RodarSistema> = { cpp: rodarCpp, go: rodarGo, rust: rodarRust };
