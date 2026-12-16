import type { ReactNode } from 'react';
import LaboratorioDoFluxoDeDados, { type LinguagemDoFluxo } from './LaboratorioDoFluxoDeDados';
import type { MotorDoFluxo } from '../labs/fluxoRuntime';
import { conferirComMotorR, LEITURA_R, motorDoR, type DefinicaoDosDadosNoR } from '../labs/fluxoNoR';
import { criarRscript } from '../labs/rscriptNoNavegador';
import { PROGRAMA_R } from '../labs/fluxoDoClubeR';
import type { MotorSqlJs } from '../labs/sqliteNoNode';
import type { Vereda } from '../curriculum/veredas';

/**
 * O laboratório do fluxo de dados da CC-BE006, em R: `Rscript fluxo.R` e o
 * testthat no R de verdade do webR. O R e os pacotes só baixam quando a
 * primeira execução pede.
 */
const R_DO_FLUXO: LinguagemDoFluxo = {
  terminal: 'r',
  leitura: LEITURA_R,
  passos: 'r',
  comandoDoFluxo: `Rscript ${PROGRAMA_R}`,
  rotuloDosTestes: 'testthat',
  leitorDoBanco: 'RSQLite',
  criarMotor: () => motorDoR(criarRscript()),
  conferir: conferirComMotorR,
  realce: nome => (/\.R$/i.test(nome) ? 'r' : nome.endsWith('.json') ? 'json' : 'texto'),
  nome: arquivo => (/\.R$/i.test(arquivo) ? 'R' : 'Texto'),
};

export default function LaboratorioDoFluxoEmR(props: {
  vereda: Vereda;
  licao: { id: string; titulo: string };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
  projeto: DefinicaoDosDadosNoR;
  /** Quem roda o R: o do navegador, ou o webR de teste nas travas. */
  motor?: MotorDoFluxo;
  carregarSqlite?: () => Promise<MotorSqlJs>;
  extra?: ReactNode;
}) {
  return <LaboratorioDoFluxoDeDados {...props} linguagem={R_DO_FLUXO} />;
}
