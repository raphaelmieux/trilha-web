import LaboratorioDeCompilador, { type Linguagem } from './LaboratorioDeCompilador';
import { interpretarCpp } from '../labs/terminalDoCpp';
import { LICOES_DA_CC_SI002, type LicaoDaCcSi002 } from '../labs/metasDaCcSi002';
import type { Vereda } from '../curriculum/veredas';

/** O laboratório da CC-SI002: o mesmo Linux da CC-SI001, com o g++. */
const CPP: Linguagem = { compilador: 'g++', nome: 'C++', realce: 'cpp', fontes: /\.(cpp|hpp|h)$/, extensao: '.cpp', interpretar: interpretarCpp };

export default function LaboratorioDeCpp({ licao, ...resto }: {
  vereda: Vereda;
  licao: { id: string; titulo: string; licao: LicaoDaCcSi002 };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
}) {
  return <LaboratorioDeCompilador {...resto} licao={licao} definicao={LICOES_DA_CC_SI002[licao.licao]} linguagem={CPP} />;
}
