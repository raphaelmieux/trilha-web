// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Inbox, Send, Archive, Trash2, Star, OctagonAlert } from 'lucide-react';
import { CaixaDeEntrada, type MensagemNaCaixa, type PastaDaCaixa } from './caixaDeEntrada';
import { useCaixaDoCorreio } from './caixaDoCorreio';
import { JanelinhaDeEscrever } from './correio';

/*
  A caixa de entrada inteira, usada como se usa um correio.

  ── O que esta trava existe para pegar ───────────────────────────────────
  As peças de `correio.tsx` têm trava própria; esta confere como elas se
  ligam, que é o que os quatro laboratórios herdam de uma vez. A lista que não
  lembrava o que foi lido, a barra que não existia, a estrela que só avisava
  que não fazia parte do exercício — o "simulador pobre" —, se voltassem, não
  quebrariam tarefa nenhuma: as lições continuariam fechando. É aqui que eles
  reprovam.
*/

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const PASTAS: PastaDaCaixa[] = [
  { id: 'entrada', nome: 'Caixa de entrada', icone: Inbox },
  { id: 'estrela', nome: 'Com estrela', icone: Star },
  { id: 'enviados', nome: 'Enviados', icone: Send },
  { id: 'arquivados', nome: 'Arquivados', icone: Archive },
  { id: 'spam', nome: 'Spam', icone: OctagonAlert },
  { id: 'lixeira', nome: 'Lixeira', icone: Trash2 },
];

const PARTIDA: MensagemNaCaixa[] = [
  { id: 'onibus', deNome: 'Secretaria', de: 'secretaria@clube.org', assunto: 'Ônibus confirmado', corpo: 'Sai às 6h.', pasta: 'entrada', quando: '2026-06-23T09:00' },
  { id: 'escala', deNome: 'Direção', de: 'direcao@clube.org', assunto: 'Escala no mural', corpo: 'Já está afixada.', pasta: 'entrada', quando: '2026-06-22', anexos: ['escala.pdf'] },
  { id: 'diaria', deNome: 'Tesouraria', de: 'tesouraria@clube.org', assunto: 'Valor da diária', corpo: 'R$ 45.', pasta: 'entrada', quando: '2026-06-20' },
];

function Correio({ comJanelinha }: { comJanelinha?: boolean }) {
  const [mensagens, setMensagens] = useState(PARTIDA);
  const caixa = useCaixaDoCorreio();
  return (
    <CaixaDeEntrada
      mensagens={mensagens} pastas={PASTAS} caixa={caixa} hoje="2026-06-23"
      aoEscrever={() => {}}
      aoResponder={() => {}}
      aoMover={(ids, para) => setMensagens(ms => ms.map(m => (ids.includes(m.id) ? { ...m, pasta: para } : m)))}
    >
      {comJanelinha && (
        <JanelinhaDeEscrever aoDescartar={() => {}}>
          <input aria-label="Assunto" />
        </JanelinhaDeEscrever>
      )}
    </CaixaDeEntrada>
  );
}

let container: HTMLDivElement;
let root: Root;

function montar(no: React.ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(no));
}

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const todos = <T extends Element>(s: string) => [...container.querySelectorAll<T>(s)];
const porRotulo = (r: string) =>
  todos<HTMLElement>('[aria-label]').find(b => b.getAttribute('aria-label') === r);
const clicar = (e?: Element | null) => {
  expect(e, 'o alvo do clique não existe na tela').toBeTruthy();
  act(() => { e!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
};
const linha = (assunto: string) => todos<HTMLElement>('.co-linha')
  .find(l => l.textContent?.includes(assunto));
const abrir = (assunto: string) => clicar(porRotulo(`Abrir: ${assunto}`));
const pasta = (nome: string) => clicar(todos('button.co-pasta').find(b => b.textContent?.includes(nome)));
const tecla = (key: string, alvo: Element = document.body) =>
  act(() => { alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });

describe('o correio lembra o que foi lido', () => {
  it('a não lida sai marcada, e abrir a torna lida', () => {
    montar(<Correio />);
    expect(linha('Ônibus confirmado')!.dataset.lida).toBe('false');
    abrir('Ônibus confirmado');
    clicar(porRotulo('Voltar'));
    expect(linha('Ônibus confirmado')!.dataset.lida).toBe('true');
  });

  it('a lateral conta as não lidas da entrada, e o número cai ao ler', () => {
    montar(<Correio />);
    const entrada = () => todos('button.co-pasta').find(b => b.textContent?.includes('Caixa de entrada'))!;
    expect(entrada().textContent).toContain('3');
    abrir('Escala no mural');
    expect(entrada().textContent).toContain('2');
  });

  it('marcar como não lida volta à lista com a linha em negrito', () => {
    montar(<Correio />);
    abrir('Valor da diária');
    clicar(porRotulo('Marcar como não lida'));
    expect(linha('Valor da diária')!.dataset.lida).toBe('false');
  });

  it('a data de hoje sai em hora, e as outras em dia', () => {
    montar(<Correio />);
    expect(linha('Ônibus confirmado')!.querySelector('.co-quando')!.textContent).toBe('09:00');
    expect(linha('Escala no mural')!.querySelector('.co-quando')!.textContent).toBe('22 de jun.');
  });
});

describe('a barra de cima da lista', () => {
  it('a caixinha escolhe todas, e a barra troca pelos comandos da escolha', () => {
    montar(<Correio />);
    expect(porRotulo('Arquivar'), 'a barra sem escolha já mostrava Arquivar').toBeUndefined();
    clicar(porRotulo('Selecionar'));
    expect(container.textContent).toContain('3 selecionadas');
    clicar(porRotulo('Arquivar'));
    expect(todos('.co-linha')).toHaveLength(0);
    pasta('Arquivados');
    expect(todos('.co-linha')).toHaveLength(3);
  });

  it('o menu da caixinha escolhe pelas não lidas', () => {
    montar(<Correio />);
    abrir('Ônibus confirmado');
    clicar(porRotulo('Voltar'));
    clicar(porRotulo('Opções de seleção'));
    clicar(todos('button.co-menu-item').find(b => b.textContent?.includes('Não lidas')));
    expect(linha('Ônibus confirmado')!.getAttribute('aria-selected')).toBe('false');
    expect(linha('Valor da diária')!.getAttribute('aria-selected')).toBe('true');
  });

  it('o Desfazer devolve o que foi para a Lixeira', () => {
    montar(<Correio />);
    clicar(linha('Valor da diária')!.querySelector('input.co-linha-escolha'));
    clicar(porRotulo('Excluir'));
    expect(linha('Valor da diária')).toBeUndefined();
    expect(container.querySelector('.co-lanchinho')?.textContent).toContain('Lixeira');
    clicar(todos('button').find(b => b.textContent === 'Desfazer'));
    expect(linha('Valor da diária')).toBeDefined();
  });

  it('o contador diz quantas há', () => {
    montar(<Correio />);
    expect(container.querySelector('.co-barra-direita')?.textContent).toContain('1–3 de 3');
  });
});

describe('a estrela', () => {
  it('marca na linha e aparece na pasta Com estrela', () => {
    montar(<Correio />);
    clicar(porRotulo('Marcar com estrela: Escala no mural'));
    pasta('Com estrela');
    expect(todos('.co-linha')).toHaveLength(1);
    expect(linha('Escala no mural')).toBeDefined();
  });
});

describe('a mensagem aberta', () => {
  it('tem as setas para a vizinha, e a posição dela na lista', () => {
    montar(<Correio />);
    abrir('Escala no mural');
    expect(container.textContent).toContain('2 de 3');
    clicar(porRotulo('Mais antiga'));
    expect(container.querySelector('.co-assunto h2')?.textContent).toBe('Valor da diária');
    expect((porRotulo('Mais antiga') as HTMLButtonElement).disabled).toBe(true);
  });

  it('o "para mim" abre os detalhes do envio, com o domínio que enviou', () => {
    montar(<Correio />);
    abrir('Ônibus confirmado');
    expect(container.querySelector('.co-detalhes')).toBeNull();
    clicar(porRotulo('Mostrar detalhes'));
    expect(container.querySelector('.co-detalhes')?.textContent).toContain('clube.org');
  });

  it('arquivar a aberta volta à lista', () => {
    montar(<Correio />);
    abrir('Ônibus confirmado');
    clicar(porRotulo('Arquivar'));
    expect(container.querySelector('.co-leitura')).toBeNull();
    expect(linha('Ônibus confirmado')).toBeUndefined();
  });

  it('o anexo vem em cartão, com o nome inteiro', () => {
    montar(<Correio />);
    abrir('Escala no mural');
    expect(container.querySelector('.co-cartao-anexo')?.textContent).toContain('escala.pdf');
  });
});

describe('a pesquisa', () => {
  it('acha o que foi arquivado', () => {
    montar(<Correio />);
    abrir('Escala no mural');
    clicar(porRotulo('Arquivar'));
    const campo = porRotulo('Pesquisar no correio') as HTMLInputElement;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      setter.call(campo, 'mural');
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(linha('Escala no mural')?.textContent).toContain('Arquivados');
  });
});

describe('os atalhos de teclado', () => {
  it('j anda de linha, x escolhe, e e arquiva a escolha', () => {
    montar(<Correio />);
    tecla('j');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Abrir: Ônibus confirmado');
    tecla('j');
    tecla('x');
    expect(linha('Escala no mural')!.getAttribute('aria-selected')).toBe('true');
    tecla('e');
    expect(linha('Escala no mural')).toBeUndefined();
  });

  it('não valem dentro de um campo de texto', () => {
    /* O "e" de quem está escrevendo "enviei" arquivaria a mensagem aberta. */
    montar(<Correio comJanelinha />);
    abrir('Ônibus confirmado');
    tecla('e', porRotulo('Assunto')!);
    expect(container.querySelector('.co-assunto h2')?.textContent).toBe('Ônibus confirmado');
  });

  it('o ? mostra a lista de atalhos', () => {
    montar(<Correio />);
    tecla('?');
    expect(container.querySelector('[aria-label="Atalhos de teclado"][role="dialog"]')).not.toBeNull();
  });
});

describe('a janelinha de escrever', () => {
  it('minimiza e volta', () => {
    montar(<Correio comJanelinha />);
    const janela = () => container.querySelector<HTMLElement>('.co-janelinha')!;
    clicar(porRotulo('Minimizar'));
    expect(janela().dataset.modo).toBe('minimizada');
    clicar(porRotulo('Restaurar a janela'));
    expect(janela().dataset.modo).toBe('normal');
    clicar(porRotulo('Tela cheia'));
    expect(janela().dataset.modo).toBe('maximizada');
  });
});
