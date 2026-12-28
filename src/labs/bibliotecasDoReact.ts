import react from '../../node_modules/react/umd/react.development.js?url';
import reactDom from '../../node_modules/react-dom/umd/react-dom.development.js?url';
import type { Biblioteca } from './paginaDeReact';

/**
 * O React que a prévia da CC-FE006 carrega: os arquivos de navegador dos
 * mesmos pacotes que constroem a plataforma, servidos junto com ela.
 *
 * A prévia é um `iframe` numa origem opaca, e um `<script src>` comum chega
 * lá sem pedir licença a ninguém — é o mesmo pedido que qualquer página faz a
 * uma biblioteca de outro endereço. O endereço vai inteiro, porque o
 * documento do `iframe` não tem endereço próprio de onde resolver um
 * caminho relativo.
 *
 * A ordem é a das dependências: o React antes do ReactDOM, e o roteador
 * depois dos dois. Só a tela importa este arquivo; as travas leem os mesmos
 * arquivos do disco (`bibliotecasNoNode.ts`).
 *
 * O roteador é o único que não sai pronto do pacote — na versão 7 ele deixa
 * de publicar o arquivo de navegador —, e `scripts/roteadorDoNavegador.mjs` o monta em
 * `public/react/` antes do servidor e da construção.
 */
const inteiro = (u: string) => new URL(u, window.location.href).href;

export const BIBLIOTECAS_DO_REACT: Biblioteca[] = [
  { nome: 'react.development.js', src: inteiro(react) },
  { nome: 'react-dom.development.js', src: inteiro(reactDom) },
  { nome: 'react-router-dom.js', src: inteiro(`${import.meta.env.BASE_URL}react/react-router-dom.js`) },
];
