import type { ReactNode } from 'react';
import LaboratorioDoFluxoDeDados, { type LinguagemDoFluxo } from './LaboratorioDoFluxoDeDados';
import { motorNoNavegador, type MotorDoFluxo } from '../labs/fluxoRuntime';
import { conferirComMotor, LEITURA_PANDAS, type DefinicaoDosDadosNoPython } from '../labs/fluxoNoPython';
import { PROGRAMA_PYTHON } from '../labs/fluxoDoClubePython';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório do fluxo de dados da CC-BE006, em Python: `python fluxo.py`,
 * `python -m unittest` e o pandas de verdade no Pyodide, num worker.
 */
const PYTHON_DO_FLUXO: LinguagemDoFluxo = {
  terminal: 'python',
  leitura: LEITURA_PANDAS,
  passos: 'pandas',
  comandoDoFluxo: `python ${PROGRAMA_PYTHON}`,
  rotuloDosTestes: 'python -m unittest',
  leitorDoBanco: 'sqlite3',
  criarMotor: motorNoNavegador,
  conferir: conferirComMotor,
  realce: nome => (nome.endsWith('.py') ? 'python' : nome.endsWith('.json') ? 'json' : 'texto'),
  nome: arquivo => (arquivo.endsWith('.py') ? 'Python' : 'Texto'),
};

export default function LaboratorioDoFluxoEmPython(props: {
  vereda: Vereda;
  licao: { id: string; titulo: string };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  projeto: DefinicaoDosDadosNoPython;
  /** Quem roda o Python: o worker no navegador, o Pyodide de teste nas travas. */
  motor?: MotorDoFluxo;
  carregarSqlite?: () => Promise<MotorSqlJs>;
  extra?: ReactNode;
}) {
  return <LaboratorioDoFluxoDeDados {...props} linguagem={PYTHON_DO_FLUXO} />;
}
