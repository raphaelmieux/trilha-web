import LaboratorioDeCompilador, { type Linguagem } from './LaboratorioDeCompilador';
import { interpretarC } from '../labs/terminalDoC';
import { LICOES_DA_CC_SI001, type LicaoDaCcSi001 } from '../labs/metasDaCcSi001';
import type { Vereda } from '../curriculum/veredas';

/** O laboratório da CC-SI001: o compilador é o gcc. */
const C: Linguagem = { compilador: 'gcc', nome: 'C', realce: 'c', fontes: /\.[ch]$/, extensao: '.c', interpretar: interpretarC };

export default function LaboratorioDeC({ licao, ...resto }: {
  vereda: Vereda;
  licao: { id: string; titulo: string; licao: LicaoDaCcSi001 };
  userId: string;
  aoVencer: () => Promise<void> | void;
  aoSair: () => void;
}) {
  return <LaboratorioDeCompilador {...resto} licao={licao} definicao={LICOES_DA_CC_SI001[licao.licao]} linguagem={C} />;
}
