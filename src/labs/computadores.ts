/**
 * Os computadores em que o terminal abre.
 *
 * Um `Record` sobre a união, pela razão do despacho de três telas do Word: o
 * terceiro computador não compila até alguém dizer de onde ele parte. Quem lê
 * esta tabela é o laboratório, que monta a lição, **e** a trava de "abre sem
 * nada feito" — escrita só no teste, a tela repetiria a escolha e as duas
 * divergiriam no primeiro computador novo.
 */

import { maquinaInicial, type Maquina } from './terminal';
import { computadorDoReadme, computadorDoVersionamento } from './repositorioDoAlmoxarifado';
import { computadorDaAgendaReadme, computadorDaAgendaVersionamento } from './repositorioDaAgenda';
import { computadorDasSaidas } from './repositorioDasSaidas';
import { computadorDoProjetoDeServidor } from './repositorioDoServidor';
import { computadorDoSistema } from './repositorioDoSistema';
import { computadorDoClubeVersionado } from './repositorioDoClube';

export type ComputadorDoTerminal = 'clube' | 'clube-versionado' | 'almoxarifado-versionamento' | 'almoxarifado-readme'
  | 'agenda-versionamento' | 'agenda-readme'
  | 'saidas-flutter' | 'saidas-android' | 'saidas-ios'
  | 'servidor-node' | 'servidor-csharp' | 'servidor-java' | 'servidor-pandas' | 'servidor-r'
  | 'sistema-cpp' | 'sistema-go' | 'sistema-rust';

export const COMPUTADORES: Record<ComputadorDoTerminal, () => Maquina> = {
  clube: maquinaInicial,
  'clube-versionado': computadorDoClubeVersionado,
  'almoxarifado-versionamento': computadorDoVersionamento,
  'almoxarifado-readme': computadorDoReadme,
  'agenda-versionamento': computadorDaAgendaVersionamento,
  'agenda-readme': computadorDaAgendaReadme,
  'saidas-flutter': () => computadorDasSaidas('flutter'),
  'saidas-android': () => computadorDasSaidas('android'),
  'saidas-ios': () => computadorDasSaidas('ios'),
  'servidor-node': () => computadorDoProjetoDeServidor('node'),
  'servidor-csharp': () => computadorDoProjetoDeServidor('csharp'),
  'servidor-java': () => computadorDoProjetoDeServidor('java'),
  'servidor-pandas': () => computadorDoProjetoDeServidor('pandas'),
  'servidor-r': () => computadorDoProjetoDeServidor('r'),
  'sistema-cpp': () => computadorDoSistema('cpp'),
  'sistema-go': () => computadorDoSistema('go'),
  'sistema-rust': () => computadorDoSistema('rust'),
};

export const computadorDaLicao = (licao: { computador?: ComputadorDoTerminal }): Maquina =>
  COMPUTADORES[licao.computador ?? 'clube']();
