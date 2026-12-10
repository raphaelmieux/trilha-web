// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import PlanilhaLab from './PlanilhaLab';
import PlanilhaAvancadaLab from './PlanilhaAvancadaLab';
import LaboratorioDePlanilha from '../components/LaboratorioDePlanilha';
import LaboratorioDeDados from '../components/LaboratorioDeDados';
import LaboratorioDaAnalise from '../components/LaboratorioDaAnalise';
import LaboratorioDaEstatistica from '../components/LaboratorioDaEstatistica';
import { CADERNOS_DA_CC_ES003 } from './cadernosDaCcEs003';
import { LICOES_DA_CC_ES008 } from './metasDaCcEs008';
import { LICOES_DA_CC_ES009 } from './metasDaCcEs009';
import { LICOES_DA_CC_ES010 } from './metasDaCcEs010';
import { CONTEUDO_DA_FEIRA, LICOES_DA_CC_ES012, contextoDe } from './metasDaCcEs012';
import { ControleNoExcel } from './projetoNaPlanilha';
import { AnaliseNoExcel } from './dadosNaPlanilha';
import { LICOES_DA_CC_ES013, contextoDe as contextoDaCcEs013 } from './metasDaCcEs013';
import type { LicaoDeVereda, Vereda } from '../curriculum/veredas';

/* O valor gravado pelo setter do próprio protótipo: a barra e o campo da célula
   são textarea (pelo Alt+Enter), e os diálogos continuam sendo input. */
const valorNativo = {
  call: (el: Element, v: string) =>
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v),
};

/*
  Os laboratórios de planilha teclam igual, e é isto que se confere aqui.

  ── O defeito que fez esta trava existir ─────────────────────────────────
  A seleção, a edição e o teclado estavam escritos duas vezes — uma em
  `PlanilhaLab`, outra em `LaboratorioDePlanilha` —, e as duas cópias já tinham
  divergido: a da AP043 tinha Ctrl+C, Ctrl+X e Ctrl+V, e a da CC-ES003 não
  tinha nenhum dos três. Quem aprendeu a copiar e colar na trilha chegava na
  vereda, apertava Ctrl+C, e nada acontecia — sem erro, sem aviso, e sem nada
  na tela dizendo que ali aquilo não existe. A plataforma passou a mostrar dois
  Excel, que é o defeito que `excel.tsx` existe para impedir um andar acima.

  `excel.tsx` guarda as peças **sem estado**; `useGradeDoExcel` passou a
  guardar o **gesto**. Só que gancho compartilhado não prova tela igual: cada
  laboratório ainda escolhe o que passa para a grade, e é fácil um deles
  esquecer o `aoTeclar` ou embrulhar um gesto de um jeito que o engula. Por
  isso a conferência é de fora, pelos mesmos cliques e pelas mesmas teclas.

  ── E a lista de laboratórios não é escrita à mão ────────────────────────
  Trava com lista escrita à mão para de conferir sozinha: o laboratório novo
  entra, ninguém o acrescenta, e a build segue verde conferindo os velhos —
  que é indistinguível de estar tudo certo. A lista sai do repositório: todo
  módulo de tela que importa `useGradeDoExcel` tem de estar na mesa abaixo.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* ── A mesa: montar cada laboratório e falar com ele pelas mesmas peças ───── */

let container: HTMLDivElement;
let root: Root;

function abrir(desenhar: () => React.ReactElement) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => { root.render(<MemoryRouter>{desenhar()}</MemoryRouter>); });
}

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const VEREDA = { code: 'CC-ES003' } as Vereda;

/**
 * Os laboratórios que usam o gancho, e como cada um se abre.
 *
 * A chave é o caminho do módulo a partir de `src/`, e é por ela que a
 * conferência de baixo cobra que nenhum tenha ficado de fora.
 */
const LABORATORIOS: Record<string, () => React.ReactElement> = {
  'labs/PlanilhaAvancadaLab.tsx': () => (
    <PlanilhaAvancadaLab
      specialtyCode="AP044" lessonCode="AP044.5-L2"
      lessonTitle="Filtrando e desenhando as inscrições"
      requirementCodes={['AP044-8.1']}
      userId="00000000-0000-0000-0000-000000000000" />
  ),
  'labs/PlanilhaLab.tsx': () => (
    <PlanilhaLab
      specialtyCode="AP043" lessonCode="AP043.5-L2"
      lessonTitle="Montando o orçamento do acampamento"
      requirementCodes={['AP043-5.1']}
      userId="00000000-0000-0000-0000-000000000000" />
  ),
  'components/LaboratorioDePlanilha.tsx': () => (
    <LaboratorioDePlanilha
      vereda={VEREDA}
      licao={{
        id: 'lab-arrumar',
        tipo: 'planilha',
        titulo: 'Lição de teste',
        resumo: '',
        caderno: 'arrumar',
        verificacoes: CADERNOS_DA_CC_ES003.arrumar.metas.map(m => m.id),
      } as Extract<LicaoDeVereda, { tipo: 'planilha' }>}
      aoVencer={async () => {}} aoSair={() => {}} />
  ),
  'components/LaboratorioDeDados.tsx': () => (
    <LaboratorioDeDados
      vereda={{ code: 'CC-ES008' } as Vereda}
      licao={{
        id: 'lab-conserto',
        tipo: 'dados',
        titulo: 'Lição de teste',
        resumo: '',
        licao: 'conserto',
        verificacoes: LICOES_DA_CC_ES008.conserto.metas.map(m => m.id),
      } as Extract<LicaoDeVereda, { tipo: 'dados' }>}
      aoVencer={async () => {}} aoSair={() => {}} />
  ),
  'components/LaboratorioDaAnalise.tsx': () => (
    <LaboratorioDaAnalise
      vereda={{ code: 'CC-ES009' } as Vereda}
      licao={{
        id: 'lab-centro',
        tipo: 'analise',
        titulo: 'Lição de teste',
        resumo: '',
        licao: 'centro',
        verificacoes: LICOES_DA_CC_ES009.centro.metas.map(m => m.id),
      } as Extract<LicaoDeVereda, { tipo: 'analise' }>}
      aoVencer={async () => {}} aoSair={() => {}} />
  ),
  'components/LaboratorioDaEstatistica.tsx': () => (
    <LaboratorioDaEstatistica
      vereda={{ code: 'CC-ES010' } as Vereda}
      licao={{
        id: 'lab-correlacao',
        tipo: 'estatistica',
        titulo: 'Lição de teste',
        resumo: '',
        licao: 'correlacao',
        verificacoes: LICOES_DA_CC_ES010.correlacao.metas.map(m => m.id),
      } as Extract<LicaoDeVereda, { tipo: 'estatistica' }>}
      aoVencer={async () => {}} aoSair={() => {}} />
  ),
  'labs/projetoNaPlanilha.tsx': () => (
    <ControleNoExcel
      ctx={contextoDe(LICOES_DA_CC_ES012.planilha.projeto)}
      mudar={() => {}} avisar={() => {}} conjunto={CONTEUDO_DA_FEIRA} />
  ),
  'labs/dadosNaPlanilha.tsx': () => (
    <AnaliseNoExcel
      ctx={contextoDaCcEs013(LICOES_DA_CC_ES013.grafia.projeto)}
      mudar={() => {}} avisar={() => {}} />
  ),
};

/* ── Os gestos, escritos uma vez e rodados em todos ────────────────────────── */

const grade = () => container.querySelector('.pl-grade-caixa')!;
const linha = (l: number) => container.querySelectorAll('.pl-grade tbody tr')[l];
const celula = (l: number, c: number) => linha(l).querySelectorAll('td')[c];
const nomeDaCaixa = () => container.querySelector('.pl-nome')!.textContent!.trim();
const campoDaCelula = () => container.querySelector<HTMLInputElement>('.pl-celula-entrada');

const apontar = (alvo: Element) => {
  act(() => {
    alvo.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  });
};

const teclar = (alvo: Element, key: string, extra: KeyboardEventInit = {}) => {
  act(() => { alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...extra })); });
};

/*
  Escrever tecla a tecla, e em quem está com o foco agora.

  `input.value = x` não chega ao React: ele guarda o último valor que ele mesmo
  pôs e descarta o evento quando os dois batem. Quem desfaz isso é o setter
  nativo do protótipo. E o campo em foco pode ter mudado no meio da digitação,
  que é um defeito que esta casa já teve — escreve-se em quem está com o foco,
  como o teclado faria.
*/
const digitar = (texto: string) => {
  for (const letra of texto) {
    act(() => {
      const setter = valorNativo;
      const campo = document.activeElement as HTMLInputElement;
      setter.call(campo, campo.value + letra);
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
};

/** Escreve na célula pelo gesto mais usado do Excel: digitar por cima dela. */
const escreverNaCelula = (l: number, c: number, texto: string) => {
  apontar(celula(l, c));
  teclar(grade(), texto[0]);
  digitar(texto.slice(1));
  teclar(campoDaCelula()!, 'Enter');
};

const lido = (l: number, c: number) => celula(l, c).textContent?.trim() ?? '';

/*
  Onde os gestos acontecem.

  A linha 8 fica abaixo do que os cadernos da AP043 e da CC-ES003 trazem
  escrito; na aba de respostas da CC-ES009 ela é um registro, e escrever ali
  mexe na base daquela lição. Nenhum dos dois casos muda o que se confere:
  cada gesto lê o que a célula trazia antes e compara com o que ela trouxe
  depois, então o que está na mesa é a **tecla**, e nunca a planilha aberta.

  Comparar com vazio funcionaria só no laboratório cuja célula nasce vazia —
  que é a trava passando por acaso, indistinguível de estar certa.
*/
const L = 8;

type Gesto = () => void;

const GESTOS: Record<string, Gesto> = {
  /*
    Data digitada vira data: o Excel completa o ano e mostra dd/mm/aaaa, e a
    célula guarda um número por dentro. Sem isso a data aparecia como 46334,
    ou ficava texto e não ordenava nem fazia conta.
  */
  'data digitada se completa e se mostra como data': () => {
    escreverNaCelula(L, 1, '1/3/26');
    expect(lido(L, 1)).toBe('01/03/2026');
    apontar(celula(L, 1));
    expect(container.querySelector<HTMLInputElement>('[aria-label="Barra de fórmulas"]')!.value,
      'a barra de fórmulas não mostra a data completada').toBe('01/03/2026');
  },

  'Ctrl+; escreve a data de hoje': () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-08T15:00:00Z'));
    try {
      apontar(celula(L, 2));
      teclar(grade(), ';', { ctrlKey: true, shiftKey: true });
      expect(campoDaCelula()?.value, 'Ctrl+; não abriu a célula com a data de hoje').toBe('08/11/2026');
      teclar(campoDaCelula()!, 'Enter');
      /* Coluna estreita mostra cerquilhas, como no Excel: quem diz o que
         ficou gravado é a barra de fórmulas. */
      expect(lido(L, 2)).toMatch(/^(08\/11\/2026|#+)$/);
      apontar(celula(L, 2));
      expect(container.querySelector<HTMLInputElement>('[aria-label="Barra de fórmulas"]')!.value).toBe('08/11/2026');
    } finally {
      vi.useRealTimers();
    }
  },

  'Ctrl+Shift+# mostra o número como data, e Ctrl+Shift+~ volta ao Geral': () => {
    escreverNaCelula(L, 3, '46334');
    apontar(celula(L, 3));
    teclar(grade(), '#', { ctrlKey: true, shiftKey: true, code: 'Digit3' });
    expect(lido(L, 3)).toBe('08/11/2026');
    teclar(grade(), 'Dead', { ctrlKey: true, shiftKey: true, code: 'Backquote' });
    expect(lido(L, 3), 'o Geral não mostrou o número que a data é').toBe('46334');
  },

  'a seleção segue o clique, e a caixa de nome diz onde ela está': () => {
    apontar(celula(L, 1));
    expect(nomeDaCaixa()).toBe(`B${L + 1}`);
    apontar(celula(L + 1, 2));
    expect(nomeDaCaixa()).toBe(`C${L + 2}`);
  },

  'digitar por cima da célula selecionada abre a edição com a tecla': () => {
    apontar(celula(L, 0));
    teclar(grade(), 'T');
    const campo = campoDaCelula();
    expect(campo, 'digitar sobre a célula não abriu a edição').not.toBeNull();
    expect(campo!.value, 'a primeira tecla não entrou no campo').toBe('T');
    digitar('ucano');
    expect(campoDaCelula()!.value, 'o campo perdeu teclas no meio da palavra').toBe('Tucano');
    teclar(campoDaCelula()!, 'Enter');
    expect(lido(L, 0)).toBe('Tucano');
  },

  'Esc desiste, e o blur que vem atrás não grava por baixo dele': () => {
    const antes = lido(L, 0);
    apontar(celula(L, 0));
    teclar(grade(), 'X');
    digitar('yz');
    teclar(campoDaCelula()!, 'Escape');
    act(() => { campoDaCelula()?.blur(); });
    expect(lido(L, 0), 'Esc não desfez a escrita').toBe(antes);
  },

  'as setas andam, Enter desce e Tab anda de lado': () => {
    apontar(celula(L, 1));
    teclar(grade(), 'ArrowDown');
    expect(nomeDaCaixa(), 'a seta para baixo não andou').toBe(`B${L + 2}`);
    teclar(grade(), 'ArrowRight');
    expect(nomeDaCaixa(), 'a seta para a direita não andou').toBe(`C${L + 2}`);
    teclar(grade(), 'Enter');
    expect(nomeDaCaixa(), 'o Enter não desceu').toBe(`C${L + 3}`);
    teclar(grade(), 'Tab');
    expect(nomeDaCaixa(), 'o Tab não andou de lado').toBe(`D${L + 3}`);
  },

  /*
    Este é o gesto que estava num laboratório e não no outro, e é por ele que
    esta trava existe.
  */
  'Ctrl+C e Ctrl+V levam o conteúdo de uma célula para outra': () => {
    escreverNaCelula(L, 0, 'Falcão');
    apontar(celula(L, 0));
    teclar(grade(), 'c', { ctrlKey: true });
    apontar(celula(L + 2, 0));
    teclar(grade(), 'v', { ctrlKey: true });
    expect(lido(L + 2, 0), 'o Ctrl+V não colou nada').toBe('Falcão');
    expect(lido(L, 0), 'o Ctrl+C levou o original junto').toBe('Falcão');
  },

  /* No Excel o recortado só sai da origem quando é colado: recortar e
     desistir não pode custar o dado. */
  'Ctrl+X marca a origem, e o Ctrl+V a move para o destino': () => {
    escreverNaCelula(L, 0, 'Águia');
    apontar(celula(L, 0));
    teclar(grade(), 'x', { ctrlKey: true });
    expect(lido(L, 0), 'o Ctrl+X esvaziou a origem antes de colar').toBe('Águia');
    expect(celula(L, 0).className, 'a origem recortada sem a borda tracejada').toContain('pl-copiado');
    apontar(celula(L + 2, 0));
    teclar(grade(), 'v', { ctrlKey: true });
    expect(lido(L + 2, 0), 'o Ctrl+V não colou o que foi recortado').toBe('Águia');
    expect(lido(L, 0), 'colar o recortado não esvaziou a origem').toBe('');
    expect(container.querySelector('.pl-copiado-cima'), 'a borda ficou depois de mover').toBeNull();
  },

  'Esc tira a borda tracejada do que foi copiado': () => {
    escreverNaCelula(L, 0, 'Arara');
    apontar(celula(L, 0));
    teclar(grade(), 'c', { ctrlKey: true });
    expect(container.querySelector('.pl-copiado-cima'), 'copiar não desenhou a borda').not.toBeNull();
    teclar(grade(), 'Escape');
    expect(container.querySelector('.pl-copiado-cima'), 'o Esc não tirou a borda').toBeNull();
  },

  /* Quem usa Excel copia e cola pelo botão direito antes de saber os
     atalhos. Um laboratório sem esse menu fazia o clique direito abrir o
     menu do navegador, com "Salvar página como" no lugar de Colar. */
  'o botão direito numa célula abre Recortar, Copiar e Colar, e eles agem': () => {
    escreverNaCelula(L, 0, 'Jaguar');
    act(() => {
      celula(L, 0).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
    });
    const menu = () => container.querySelector('.pl-contexto');
    expect(menu(), 'o botão direito não abriu menu da planilha').not.toBeNull();
    const item = (nome: string) => [...menu()!.querySelectorAll<HTMLElement>('[role="menuitem"]')]
      .find(b => b.textContent?.includes(nome));
    for (const nome of ['Recortar', 'Copiar', 'Colar']) expect(item(nome), `faltou ${nome}`).toBeDefined();
    act(() => item('Copiar')!.click());
    expect(menu(), 'o menu ficou aberto depois de agir').toBeNull();
    apontar(celula(L + 2, 0));
    act(() => {
      celula(L + 2, 0).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 40, clientY: 60 }));
    });
    act(() => item('Colar')!.click());
    expect(lido(L + 2, 0), 'o Colar do menu não colou').toBe('Jaguar');
  },

  /* A lista de funções é o que faz alguém descobrir que é MÉDIA e não
     MEDIA, e o Tab a escreve com o parêntese aberto. */
  'escrever o começo de uma função abre a lista, e o Tab a completa': () => {
    apontar(celula(L, 3));
    teclar(grade(), '=');
    digitar('so');
    const lista = () => document.querySelector('.pl-ajuda-lista');
    expect(lista(), 'a lista de funções não abriu').not.toBeNull();
    expect([...lista()!.querySelectorAll('[role="option"]')].map(o => o.textContent))
      .toEqual(expect.arrayContaining([expect.stringContaining('SOMA')]));
    teclar(campoDaCelula()!, 'Tab');
    expect(campoDaCelula()!.value, 'o Tab não completou a função').toBe('=SOMA(');
    expect(nomeDaCaixa(), 'o Tab da lista andou de célula em vez de completar').toBe(`D${L + 1}`);
    const dica = document.querySelector('.pl-ajuda-dica');
    expect(dica?.textContent, 'a dica de sintaxe não apareceu').toContain('SOMA(');
    expect(dica?.textContent).toContain(';');
    teclar(campoDaCelula()!, 'Escape');
  },

  /* A função de procura de hoje é o PROCX, e é ele que o Tab escreve. Em
     ordem alfabética o PROCV vinha primeiro, e quem aprendia pelo atalho
     aprendia a função antiga em toda planilha da plataforma. */
  'a procura que a lista oferece primeiro é o PROCX, e o PROCV se diz antigo': () => {
    apontar(celula(L, 3));
    teclar(grade(), '=');
    digitar('proc');
    const opcoes = [...document.querySelectorAll('.pl-ajuda-lista [role="option"]')].map(o => o.textContent);
    expect(opcoes, 'a lista não trouxe as duas procuras').toEqual([expect.stringContaining('PROCX'), expect.stringContaining('PROCV')]);
    teclar(campoDaCelula()!, 'ArrowDown');
    expect(document.querySelector('.pl-ajuda-descricao')?.textContent, 'o PROCV não diz que é antigo').toMatch(/antiga.*PROCX/);
    teclar(campoDaCelula()!, 'ArrowUp');
    teclar(campoDaCelula()!, 'Tab');
    expect(campoDaCelula()!.value, 'o Tab não escreveu o PROCX').toBe('=PROCX(');
    teclar(campoDaCelula()!, 'Escape');

    /* Quem escreve o nome inteiro de memória nunca abre a lista: a dica de
       sintaxe é o lugar em que ele fica sabendo. */
    apontar(celula(L, 3));
    teclar(grade(), '=');
    digitar('procv(');
    expect(document.querySelector('.pl-ajuda-dica')?.textContent, 'a dica do PROCV não sugere o PROCX')
      .toMatch(/antiga.*prefira o PROCX/);
    teclar(campoDaCelula()!, 'Escape');
    apontar(celula(L, 3));
    teclar(grade(), '=');
    digitar('procx(');
    expect(document.querySelector('.pl-ajuda-dica')?.textContent, 'o PROCX se disse antigo').not.toMatch(/antiga/);
    teclar(campoDaCelula()!, 'Escape');
  },

  'Ctrl+Z desfaz o que acabou de ser escrito, e Ctrl+Y traz de volta': () => {
    const antes = lido(L, 0);
    escreverNaCelula(L, 0, 'Tucano');
    expect(lido(L, 0)).toBe('Tucano');
    teclar(grade(), 'z', { ctrlKey: true });
    expect(lido(L, 0), 'o Ctrl+Z não desfez a escrita').toBe(antes);
    teclar(grade(), 'y', { ctrlKey: true });
    expect(lido(L, 0), 'o Ctrl+Y não refez a escrita').toBe('Tucano');
  },

  /*
    O derramamento é do motor e mora em toda planilha: a fórmula escrita numa
    célula ocupa as de baixo, a barra mostra em cinza a fórmula que veio de
    cima, e escrever no caminho tranca em #DESPEJAR! sem apagar nada.
  */
  'a matriz derrama, a barra mostra a fórmula em cinza, e escrever no caminho tranca': () => {
    apontar(celula(L + 1, 1));
    teclar(grade(), 'Delete');
    escreverNaCelula(L, 1, '={7;8}');
    expect(lido(L, 1)).toBe('7');
    expect(lido(L + 1, 1), 'a matriz não derramou na célula de baixo').toBe('8');
    apontar(celula(L + 1, 1));
    const barra = container.querySelector<HTMLTextAreaElement>('[aria-label="Barra de fórmulas"]')!;
    expect(barra.value, 'a barra não mostra a fórmula de onde o valor veio').toBe('={7;8}');
    expect(barra.style.color, 'a fórmula de outra célula não saiu em cinza').not.toBe('');
    expect(celula(L, 1).className, 'a faixa derramada ficou sem borda').toMatch(/pl-derrame-cima/);
    escreverNaCelula(L + 1, 1, 'x');
    expect(lido(L, 1), 'escrever no caminho não trancou o derramamento').toBe('#DESPEJAR!');
    expect(lido(L + 1, 1)).toBe('x');
  },

  /* Encaixar uma função na outra e esquecer de fechar é o erro de digitação
     mais comum de fórmula; o Excel fecha ao confirmar, e aqui também. */
  'os parênteses esquecidos se fecham ao confirmar': () => {
    escreverNaCelula(L, 2, '=MÁXIMO(SEQUÊNCIA(3;1;5');
    expect(lido(L, 2), 'a fórmula de parêntese aberto não calculou').toBe('7');
    apontar(celula(L, 2));
    expect(container.querySelector<HTMLTextAreaElement>('[aria-label="Barra de fórmulas"]')!.value)
      .toBe('=MÁXIMO(SEQUÊNCIA(3;1;5))');
  },

  'Delete limpa a célula selecionada': () => {
    escreverNaCelula(L, 0, 'Pioneiros');
    apontar(celula(L, 0));
    teclar(grade(), 'Delete');
    expect(lido(L, 0), 'o Delete não limpou a célula').toBe('');
  },

  'a barra de fórmulas grava no Enter, e nunca ao perder o foco': () => {
    /* O que a célula trazia escrito é de cada caderno; o que se confere é que
       ela continua com isso depois do blur. Comparar com vazio funcionaria só
       no laboratório cuja célula nasce vazia — que é a trava passando por
       acaso, indistinguível de estar certa. */
    const antes = lido(L, 0);
    apontar(celula(L, 0));
    const campo = container.querySelector<HTMLInputElement>('.pl-entrada')!;
    act(() => {
      campo.focus();
      campo.dispatchEvent(new FocusEvent('focus', { bubbles: true }));
    });
    act(() => {
      const setter = valorNativo;
      setter.call(campo, 'Semeadores');
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    });
    /* Sair da barra é desistir: um onBlur que grava transforma um clique
       acidental numa alteração que ninguém pediu. */
    act(() => { campo.blur(); });
    expect(lido(L, 0), 'sair da barra gravou sem ninguém mandar').toBe(antes);

    act(() => {
      campo.focus();
      campo.dispatchEvent(new FocusEvent('focus', { bubbles: true }));
      const setter = valorNativo;
      setter.call(campo, 'Semeadores');
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    });
    teclar(campo, 'Enter');
    expect(lido(L, 0), 'o Enter da barra não gravou').toBe('Semeadores');
  },

  /*
    Inserir e Editar: quem começou digitando anda com a seta, quem abriu com F2
    anda dentro do texto. Sem a diferença, preencher uma coluna inteira pedia
    um Enter por célula, e corrigir uma letra no meio era impossível.
  */
  'no modo Inserir a seta grava e anda; no modo Editar ela fica no texto': () => {
    apontar(celula(L, 1));
    teclar(grade(), 'Q');
    teclar(campoDaCelula()!, 'ArrowDown');
    expect(lido(L, 1), 'a seta não gravou o que se digitou').toBe('Q');
    expect(nomeDaCaixa(), 'a seta não desceu depois de gravar').toBe(`B${L + 2}`);
    teclar(grade(), 'F2');
    expect(campoDaCelula(), 'o F2 não abriu a edição').not.toBeNull();
    teclar(campoDaCelula()!, 'ArrowDown');
    expect(campoDaCelula(), 'no modo Editar a seta saiu da célula').not.toBeNull();
  },

  /* Apontar: a fórmula esperando referência, e o clique escrevendo o nome. */
  'escrevendo uma fórmula, clicar noutra célula escreve o nome dela': () => {
    apontar(celula(L, 0));
    teclar(grade(), '=');
    apontar(celula(L + 1, 1));
    expect(campoDaCelula()?.value, 'o clique não escreveu a referência').toBe(`=B${L + 2}`);
    apontar(celula(L + 1, 2));
    expect(campoDaCelula()?.value, 'o segundo clique não trocou a referência apontada').toBe(`=C${L + 2}`);
    digitar('+');
    apontar(celula(L + 2, 2));
    expect(campoDaCelula()?.value).toBe(`=C${L + 2}+C${L + 3}`);
    teclar(campoDaCelula()!, 'Escape');
  },

  'F4 gira o cifrão da referência: A1, $A$1, A$1, $A1': () => {
    apontar(celula(L, 0));
    teclar(grade(), '=');
    digitar('B2');
    teclar(campoDaCelula()!, 'F4');
    expect(campoDaCelula()?.value).toBe('=$B$2');
    teclar(campoDaCelula()!, 'F4');
    expect(campoDaCelula()?.value).toBe('=B$2');
    teclar(campoDaCelula()!, 'F4');
    expect(campoDaCelula()?.value).toBe('=$B2');
    teclar(campoDaCelula()!, 'F4');
    expect(campoDaCelula()?.value).toBe('=B2');
    teclar(campoDaCelula()!, 'Escape');
  },

  'depois de uma sequência de Tabs, o Enter volta à coluna de onde ela saiu': () => {
    apontar(celula(L, 1));
    teclar(grade(), 'Tab');
    teclar(grade(), 'Tab');
    expect(nomeDaCaixa()).toBe(`D${L + 1}`);
    teclar(grade(), 'Enter');
    expect(nomeDaCaixa(), 'o Enter não voltou à coluna do primeiro Tab').toBe(`B${L + 2}`);
  },

  'Ctrl+Home vai a A1, e Ctrl+seta para na borda da grade quando não há dado': () => {
    apontar(celula(L, 1));
    teclar(grade(), 'Home', { ctrlKey: true });
    expect(nomeDaCaixa()).toBe('A1');
    apontar(celula(L + 5, 0));
    teclar(grade(), 'ArrowDown', { ctrlKey: true });
    expect(Number(nomeDaCaixa().slice(1)), 'Ctrl+seta para baixo não saltou').toBeGreaterThan(L + 6);
  },

  /*
    Alt+Enter quebra a linha dentro da célula, e confirmar liga a quebra de
    texto sozinho. Antes ele confirmava e descia, e um campo de uma linha
    jogaria a quebra fora de qualquer jeito — a barra aberta e confirmada
    devolvia a célula com uma linha só.
  */
  'Alt+Enter quebra a linha dentro da célula, e a barra guarda as duas': () => {
    apontar(celula(L, 1));
    teclar(grade(), 'A');
    digitar('na');
    teclar(campoDaCelula()!, 'Enter', { altKey: true });
    expect(campoDaCelula(), 'Alt+Enter saiu da célula em vez de quebrar a linha').not.toBeNull();
    digitar('Clara');
    teclar(campoDaCelula()!, 'Enter');
    expect(celula(L, 1).classList.contains('pl-quebra'), 'a quebra de texto não ligou sozinha').toBe(true);
    apontar(celula(L, 1));
    expect(container.querySelector<HTMLTextAreaElement>('[aria-label="Barra de fórmulas"]')!.value).toBe('Ana\nClara');
  },

  'Quebrar Texto Automaticamente liga e desliga na célula escolhida': () => {
    apontar(celula(L, 1));
    const botao = () => container.querySelector<HTMLButtonElement>('button[aria-label="Quebrar Texto Automaticamente"]')!;
    expect(container.querySelectorAll('button[aria-label="Quebrar Texto Automaticamente"]'),
      'o botão falta na guia Início, ou aparece duas vezes').toHaveLength(1);
    act(() => { botao().click(); });
    expect(celula(L, 1).classList.contains('pl-quebra')).toBe(true);
    expect(botao().getAttribute('aria-pressed')).toBe('true');
    act(() => { botao().click(); });
    expect(celula(L, 1).classList.contains('pl-quebra')).toBe(false);
  },
};

/* ── A conferência ─────────────────────────────────────────────────────────── */

describe.each(Object.keys(LABORATORIOS))('%s tecla como os outros', caminho => {
  for (const [nome, gesto] of Object.entries(GESTOS)) {
    it(nome, () => {
      abrir(LABORATORIOS[caminho]);
      gesto();
    });
  }
});

describe('a lista de laboratórios sai do repositório', () => {
  /** Todo módulo de tela que importa o gancho, varrendo `src/`. */
  const quemUsaOGancho = () => {
    const achados: string[] = [];
    const varrer = (pasta: string, prefixo: string) => {
      for (const item of readdirSync(join('src', pasta), { withFileTypes: true })) {
        const relativo = prefixo ? `${prefixo}/${item.name}` : item.name;
        if (item.isDirectory()) { varrer(join(pasta, item.name), relativo); continue; }
        if (!item.name.endsWith('.tsx') && !item.name.endsWith('.ts')) continue;
        if (item.name.includes('.test.')) continue;
        if (item.name === 'gradeDoExcel.ts') continue;
        const fonte = readFileSync(join('src', pasta, item.name), 'utf8');
        /* Quem usa o gancho é quem o chama. Importar só o tipo — como a janela
           de excel.tsx importa o da ajuda de fórmula — não faz de ninguém um
           laboratório. */
        if (/useGradeDoExcel\(/.test(fonte)) achados.push(relativo);
      }
    };
    varrer('.', '');
    return achados.sort();
  };

  it('nenhum laboratório de planilha fica de fora da mesa', () => {
    const usam = quemUsaOGancho();
    /* A guarda contra o vazio de sempre: uma varredura que não achasse nada
       deixaria a trava verde por não ter conferido laboratório nenhum. */
    expect(usam.length, 'a varredura não achou quem usa o gancho').toBeGreaterThanOrEqual(3);
    expect(usam).toEqual(Object.keys(LABORATORIOS).sort());
  });

  it('e cada um da mesa passa por todos os gestos', () => {
    expect(Object.keys(GESTOS).length).toBeGreaterThanOrEqual(8);
  });
});
