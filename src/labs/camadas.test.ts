import { describe, it, expect } from 'vitest';
import { CSS_EXCEL } from './excel';
import { CSS_POWERPOINT } from './powerpoint';
import { CSS_WINDOWS } from './windows';
import { CSS_DA_NUVEM } from './nuvem';
import { CSS_DO_CORREIO } from './correio';
import { CAMADA_DA_PLATAFORMA } from './camadas';
import { CSS_DA_JANELA_DO_NAVEGADOR } from './navegador';
import { CSS_DAS_PAGINAS } from './paginasDoNavegador';
import { CSS_DO_EDITOR_DE_DESIGN } from './editorDeDesign';
import { CSS_DO_EDITOR_DE_FOTO } from './editorDeFoto';
import { CSS_DO_DIAGRAMADOR } from './diagramador';
import { CSS_DO_ANIMADOR } from './editorDeAnimacao';
import { CSS_DO_EDITOR_DE_VIDEO } from './editorDeVideo';

/*
  O menu de contexto fica acima da plataforma.

  No celular a bolha de tarefas ocupa a metade de baixo da tela, e o menu da
  célula ou da linha do Explorador abria atrás dela: os itens de cima à
  vista, Excluir e Propriedades escondidos. Nada estoura — o menu abre, e
  quem procura o item que falta conclui que ele não existe.

  A conta se faz na folha de cada programa, e não na constante: é a folha que
  o navegador lê, e um número escrito à mão numa delas voltaria a esconder o
  menu sem mudar a constante.
*/

const CASOS: [string, string, string][] = [
  ['Excel', CSS_EXCEL, '.pl-contexto'],
  ['Excel', CSS_EXCEL, '.pl-veu'],
  ['PowerPoint', CSS_POWERPOINT, '.pp-contexto'],
  ['PowerPoint', CSS_POWERPOINT, '.pp-veu'],
  ['Windows', CSS_WINDOWS, '.win-menu'],
  ['nuvem', CSS_DA_NUVEM, '.nv-menu'],
  ['correio', CSS_DO_CORREIO, '.co-menu'],
  ['correio', CSS_DO_CORREIO, '.co-veu'],
  ['navegador', CSS_DA_JANELA_DO_NAVEGADOR, '.nav-info'],
  ['navegador', CSS_DAS_PAGINAS, '.rd-painel'],
  ['navegador', CSS_DAS_PAGINAS, '.rd-veu'],
  ['editor de design', CSS_DO_EDITOR_DE_DESIGN, '.dz-dialogo'],
  /* A barra de menus da suíte de criação: o menu desce até três quartos da
     tela, e no celular a metade de baixo é da bolha. */
  ['editor de design', CSS_DO_EDITOR_DE_DESIGN, '.dz-menu'],
  ['editor de foto', CSS_DO_EDITOR_DE_FOTO, '.ft-menu'],
  ['diagramador', CSS_DO_DIAGRAMADOR, '.dg-menu'],
  ['animador', CSS_DO_ANIMADOR, '.an-menu'],
  ['animador', CSS_DO_ANIMADOR, '.an-fundo-do-dialogo'],
  ['editor de vídeo', CSS_DO_EDITOR_DE_VIDEO, '.vd-menu'],
  ['editor de vídeo', CSS_DO_EDITOR_DE_VIDEO, '.vd-fundo-do-dialogo'],
];

function camadaDe(css: string, seletor: string): number | null {
  const i = css.search(new RegExp(`${seletor.replace('.', '\\.')}\\s*\\{`));
  if (i < 0) return null;
  const bloco = css.slice(i, css.indexOf('}', i));
  const m = /z-index:\s*(\d+)/.exec(bloco);
  return m ? Number(m[1]) : null;
}

describe('o menu que acabou de abrir não fica atrás da bolha de tarefas', () => {
  it.each(CASOS)('%s: %s', (_programa, css, seletor) => {
    const z = camadaDe(css, seletor);
    expect(z, `${seletor} sem z-index na folha`).not.toBeNull();
    expect(z!).toBeGreaterThan(CAMADA_DA_PLATAFORMA);
  });
});
