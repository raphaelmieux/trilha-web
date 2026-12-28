/**
 * A prancha de referência do projeto de desenho vetorial da HM090: uma
 * fogueira com lenha, chamas e o céu, assinada.
 *
 * Mora fora dos testes porque duas travas a usam — a das regras e a que abre a
 * tela com o rascunho —, pela razão de `referenciasDaHm090.ts`.
 */

import type { Arte, Caminho, Objeto } from './design';
import { PRANCHA_DO_PROJETO } from './projetoVetorialDaHm090';

const canto = (x: number, y: number) => ({ x, y, entrada: null, saida: null, tipo: 'canto' as const });

/** Uma chama: a ponta e a base são nós de curva, com as alças puxadas pela caneta. */
export const CHAMA: Caminho = {
  id: 'chama', nome: 'Chama', tipo: 'caminho', x: 360, y: 260, largura: 80, altura: 120,
  contornos: [{
    fechado: true,
    nos: [
      { x: 400, y: 260, entrada: { x: 380, y: 300 }, saida: { x: 420, y: 300 }, tipo: 'suave' },
      { x: 440, y: 380, entrada: { x: 440, y: 340 }, saida: null, tipo: 'canto' },
      canto(360, 380),
    ],
  }],
  preenchimento: '#F28C28', traco: null,
};

const ret = (id: string, x: number, y: number, largura: number, altura: number, preenchimento: string): Objeto =>
  ({ id, nome: id, tipo: 'retangulo', x, y, largura, altura, preenchimento });
const elipse = (id: string, x: number, y: number, largura: number, altura: number, preenchimento: string): Objeto =>
  ({ id, nome: id, tipo: 'elipse', x, y, largura, altura, preenchimento });

export const OBJETOS_DO_PROJETO: Objeto[] = [
  ret('ceu', 0, 0, 800, 420, '#1B2A49'),
  ret('chao', 0, 420, 800, 180, '#3D5A3B'),
  elipse('lua', 620, 60, 80, 80, '#F4E9C1'),
  ret('lenha-1', 330, 380, 140, 24, '#6B3E26'),
  ret('lenha-2', 340, 400, 120, 22, '#5A3320'),
  elipse('brasa', 360, 390, 80, 20, '#C0392B'),
  elipse('pedra-1', 300, 400, 40, 28, '#7F8C8D'),
  elipse('pedra-2', 460, 400, 40, 28, '#7F8C8D'),
  CHAMA,
  {
    id: 'assinatura', nome: 'Assinatura', tipo: 'texto', texto: 'Ana Souza', x: 640, y: 560, largura: 140,
    familia: 'Arial', peso: 400, corpo: 16, entrelinha: 1.4, cor: '#FFFFFF', alinhamento: 'esquerda',
  },
];

export const ARTE_DO_PROJETO: Arte = {
  paleta: { fundo: null, texto: null, destaque: null, apoio: null, neutro: null },
  pranchas: [{ id: PRANCHA_DO_PROJETO, nome: 'Projeto de desenho vetorial', largura: 800, altura: 600, fundo: '#FFFFFF', objetos: OBJETOS_DO_PROJETO }],
};
