import { useState } from 'react';
import type React from 'react';
import { Inbox } from 'lucide-react';
import {
  TopoDoCorreio, LateralDoCorreio, QuadroDoCorreio, BarraDaLista, ListaDoCorreio, LinhaDaLista,
  LeituraDaMensagem, DestinoDoLink, LanchinhoDoCorreio, AjudaDosAtalhos,
  type AnexoNaLeitura, type LinkDaMensagem,
} from './correio';
import {
  useAvisoDoCorreio, useAtalhosDoCorreio, atalhosDaLista, type AtalhosDoCorreio,
} from './comportamentoDoCorreio';
import { buscarNaCaixa, vizinha, type CaixaDoCorreio } from './caixaDoCorreio';

/*
 * A caixa de entrada inteira: a lateral, a lista com a barra, a mensagem
 * aberta, os atalhos e o aviso com Desfazer.
 *
 * ── Por que ela existe, além das peças de `correio.tsx` ──────────────────
 * As peças dizem como cada coisa se desenha; esta diz como elas se ligam — o
 * que abrir faz com a lida, o que a caixinha de cima escolhe, para onde o `j`
 * leva, o que volta com o Desfazer. São quarenta decisões pequenas, e quatro
 * laboratórios tomando cada uma do seu jeito dariam quatro correios. Aqui elas
 * são tomadas uma vez.
 *
 * ── O que o laboratório entrega ──────────────────────────────────────────
 * As mensagens, cada uma já com a pasta em que está — porque é o exercício
 * que sabe onde ela está: a AP044 guarda o arquivamento, a CC-ES007 guarda a
 * pasta no contexto, a CC-ES005 e a AP034 guardam na memória do correio. E o
 * que mover faz: `aoMover` é a única porta por onde uma mensagem muda de
 * pasta, e é por ela que o laboratório decide as consequências — denunciar
 * como spam, na CC-ES005, é também dar o veredito de golpe.
 *
 * O que ela guarda é só de tela: a pasta à vista, a mensagem aberta, o termo
 * da pesquisa. Para recomeçar, o laboratório troca a `key`.
 */

export interface MensagemNaCaixa {
  id: string;
  deNome: string;
  de: string;
  assunto: string;
  corpo: string;
  /** Em que pasta ela está agora. */
  pasta: string;
  quando?: string;
  para?: string[];
  cc?: string[];
  cco?: number;
  anexos?: AnexoNaLeitura[];
  links?: LinkDaMensagem[];
  /** Como a linha diz quem é — "Para: Ana" nos enviados. */
  naLista?: string;
}

export interface PastaDaCaixa {
  id: string;
  nome: string;
  icone: typeof Inbox;
}

/** O papel de cada pasta. Os nomes mudam de laboratório para laboratório. */
export interface PapeisDasPastas {
  entrada: string;
  arquivo: string;
  spam?: string;
  lixeira: string;
  enviados: string;
  /** A pasta que não existe: as mensagens com estrela, estejam onde estiverem. */
  estrela?: string;
}

const PAPEIS_PADRAO: PapeisDasPastas = {
  entrada: 'entrada', arquivo: 'arquivados', spam: 'spam',
  lixeira: 'lixeira', enviados: 'enviados', estrela: 'estrela',
};

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios.replace('#', String(n)));

export function CaixaDeEntrada({
  mensagens, pastas, caixa, papeis: papeisDados, aoMover, aoResponder, aoEncaminhar,
  aoEscrever, aoAbrir, aoAbrirAnexo, aoBuscar, comBusca = true, aoAbrirConfiguracoes,
  conta, hoje, rodapeDaMensagem, cabecalhoDaMensagem, direitaDaLinha, vazia, tela, aviso: avisoDado,
  children,
}: {
  mensagens: MensagemNaCaixa[];
  pastas: PastaDaCaixa[];
  caixa: CaixaDoCorreio;
  papeis?: Partial<PapeisDasPastas>;
  /** Move e devolve, se quiser, como desfazer — senão o Desfazer move de volta. */
  aoMover: (ids: string[], destino: string) => (() => void) | void;
  aoResponder?: (m: MensagemNaCaixa) => void;
  aoEncaminhar?: (m: MensagemNaCaixa) => void;
  aoEscrever?: () => void;
  aoAbrir?: (m: MensagemNaCaixa) => void;
  aoAbrirAnexo?: (m: MensagemNaCaixa, nome: string) => void;
  /** O termo e as mensagens que ele achou, para o laboratório que mede a busca. */
  aoBuscar?: (termo: string, achadas: MensagemNaCaixa[]) => void;
  comBusca?: boolean;
  aoAbrirConfiguracoes?: () => void;
  conta?: { nome: string; endereco: string };
  hoje?: string;
  rodapeDaMensagem?: (m: MensagemNaCaixa) => React.ReactNode;
  cabecalhoDaMensagem?: (m: MensagemNaCaixa) => React.ReactNode;
  direitaDaLinha?: (m: MensagemNaCaixa) => React.ReactNode;
  vazia?: (pasta: string) => string | undefined;
  /** Uma tela que toma o lugar da lateral e do quadro — as Configurações. */
  tela?: React.ReactNode;
  aviso?: ReturnType<typeof useAvisoDoCorreio>;
  /** O que mora por cima da janela: a janelinha de escrever. */
  children?: React.ReactNode;
}) {
  const papeis = { ...PAPEIS_PADRAO, ...papeisDados };
  const [pasta, setPasta] = useState(papeis.entrada);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [termo, setTermo] = useState('');
  const [destino, setDestino] = useState<string>();
  const avisoProprio = useAvisoDoCorreio();
  const aviso = avisoDado ?? avisoProprio;

  const ehLida = (m: MensagemNaCaixa) => m.pasta === papeis.enviados || caixa.ehLida(m.id);
  const naPasta = (p: string) => (p === papeis.estrela
    ? mensagens.filter(m => caixa.temEstrela(m.id) && m.pasta !== papeis.lixeira && m.pasta !== papeis.spam)
    : mensagens.filter(m => m.pasta === p));
  const buscando = comBusca && termo.trim().length > 0;
  const lista = buscando ? buscarNaCaixa(mensagens, termo, papeis) : naPasta(pasta);
  const ids = lista.map(m => m.id);
  const aberta = mensagens.find(m => m.id === abertaId) ?? null;
  const escolhidas = caixa.selecionadas(ids);
  const nomeDaPasta = (id: string) => pastas.find(p => p.id === id)?.nome ?? id;

  const destinos = (de: string) => pastas
    .filter(p => p.id !== papeis.estrela && p.id !== papeis.enviados && p.id !== de)
    .map(p => ({ id: p.id, nome: p.nome }));

  const abrir = (m: MensagemNaCaixa) => {
    setAbertaId(m.id);
    setDestino(undefined);
    if (!ehLida(m)) caixa.marcar([m.id], true);
    aoAbrir?.(m);
  };

  /**
   * Toda mudança de pasta passa por aqui, e é aqui que nasce o aviso com
   * Desfazer. O Desfazer devolve cada uma à pasta **dela**, e não a uma pasta
   * só: escolher três de pastas diferentes numa busca e excluir não pode
   * devolver as três à caixa de entrada.
   */
  const mover = (alvo: string[], para: string) => {
    if (!alvo.length) return;
    const antes = alvo.map(id => [id, mensagens.find(m => m.id === id)?.pasta ?? papeis.entrada] as const);
    const desfazerDoLab = aoMover(alvo, para);
    if (abertaId && alvo.includes(abertaId)) setAbertaId(null);
    const n = alvo.length;
    const texto = para === papeis.arquivo ? plural(n, 'Conversa arquivada.', '# conversas arquivadas.')
      : para === papeis.lixeira ? plural(n, 'Conversa movida para a Lixeira.', '# conversas movidas para a Lixeira.')
        : para === papeis.spam ? plural(n, 'Conversa denunciada como spam.', '# conversas denunciadas como spam.')
          : para === papeis.entrada ? plural(n, 'Conversa movida para a Caixa de entrada.', '# conversas movidas para a Caixa de entrada.')
            : plural(n, `Conversa movida para ${nomeDaPasta(para)}.`, `# conversas movidas para ${nomeDaPasta(para)}.`);
    aviso.avisar(texto, () => {
      if (desfazerDoLab) { desfazerDoLab(); return; }
      for (const [id, p] of antes) aoMover([id], p);
    });
  };

  const marcar = (alvo: string[], lida: boolean) => {
    if (!alvo.length) return;
    caixa.marcar(alvo, lida);
    aviso.avisar(lida
      ? plural(alvo.length, 'Conversa marcada como lida.', '# conversas marcadas como lidas.')
      : plural(alvo.length, 'Conversa marcada como não lida.', '# conversas marcadas como não lidas.'));
  };

  const estrela = (id: string) => caixa.alternarEstrela(id);

  /* A linha com o foco, para os atalhos que agem sobre "esta" na lista. */
  const focada = () => (document.activeElement?.closest('.co-linha') as HTMLElement | null)?.dataset.id;
  const alvoDaLista = () => (escolhidas.length ? escolhidas : [focada()].filter((x): x is string => !!x));

  const naLixeira = (p: string) => p === papeis.lixeira;
  const foraDaEntrada = (p: string) => p === papeis.arquivo || p === papeis.spam || p === papeis.lixeira;

  const vizinhaDe = (passo: 1 | -1) => {
    if (!aberta) return undefined;
    const id = vizinha(ids, aberta.id, passo);
    const m = id ? mensagens.find(x => x.id === id) : undefined;
    return m ? () => abrir(m) : undefined;
  };

  const atalhos: AtalhosDoCorreio = aberta
    ? {
      escrever: aoEscrever,
      voltar: () => setAbertaId(null),
      maisAntiga: vizinhaDe(1),
      maisRecente: vizinhaDe(-1),
      arquivar: aberta.pasta === papeis.entrada ? () => mover([aberta.id], papeis.arquivo) : undefined,
      excluir: naLixeira(aberta.pasta) ? undefined : () => mover([aberta.id], papeis.lixeira),
      denunciar: papeis.spam && aberta.pasta !== papeis.spam ? () => mover([aberta.id], papeis.spam!) : undefined,
      responder: aoResponder && (() => aoResponder(aberta)),
      encaminhar: aoEncaminhar && (() => aoEncaminhar(aberta)),
      estrela: () => estrela(aberta.id),
      marcarLida: () => caixa.marcar([aberta.id], true),
      marcarNaoLida: () => { caixa.marcar([aberta.id], false); setAbertaId(null); },
    }
    : {
      escrever: aoEscrever,
      ...atalhosDaLista(id => caixa.alternarSelecao(id)),
      arquivar: !foraDaEntrada(pasta) || buscando ? () => mover(alvoDaLista(), papeis.arquivo) : undefined,
      excluir: naLixeira(pasta) && !buscando ? undefined : () => mover(alvoDaLista(), papeis.lixeira),
      denunciar: papeis.spam ? () => mover(alvoDaLista(), papeis.spam!) : undefined,
      estrela: () => { const id = focada(); if (id) estrela(id); },
      marcarLida: () => marcar(alvoDaLista(), true),
      marcarNaoLida: () => marcar(alvoDaLista(), false),
    };
  const { ajuda, abrirAjuda, fecharAjuda } = useAtalhosDoCorreio(tela ? {} : atalhos);

  const contagem = (p: PastaDaCaixa) => {
    if (p.id === papeis.entrada || p.id === papeis.spam) {
      return { naoLidas: naPasta(p.id).filter(m => !ehLida(m)).length };
    }
    return {};
  };

  const posicao = aberta && ids.includes(aberta.id)
    ? { atual: ids.indexOf(aberta.id) + 1, total: ids.length }
    : undefined;

  const corpo = aberta
    ? (
      <LeituraDaMensagem
        assunto={aberta.assunto} deNome={aberta.deNome} de={aberta.de} corpo={aberta.corpo}
        quando={aberta.quando} para={aberta.para} cc={aberta.cc} cco={aberta.cco}
        eu={conta?.endereco}
        etiqueta={nomeDaPasta(aberta.pasta)}
        estrela={caixa.temEstrela(aberta.id)}
        anexos={aberta.anexos} links={aberta.links}
        aoAbrirAnexo={aoAbrirAnexo && (nome => aoAbrirAnexo(aberta, nome))}
        aoApontarLink={setDestino}
        posicao={posicao}
        acoes={{
          aoVoltar: () => setAbertaId(null),
          aoArquivar: aberta.pasta === papeis.entrada ? () => mover([aberta.id], papeis.arquivo) : undefined,
          aoRestaurar: foraDaEntrada(aberta.pasta) ? () => mover([aberta.id], papeis.entrada) : undefined,
          aoDenunciar: papeis.spam && aberta.pasta !== papeis.spam && aberta.pasta !== papeis.enviados
            ? () => mover([aberta.id], papeis.spam!) : undefined,
          aoExcluir: naLixeira(aberta.pasta) ? undefined : () => mover([aberta.id], papeis.lixeira),
          aoMarcarNaoLida: aberta.pasta === papeis.enviados ? undefined : () => {
            caixa.marcar([aberta.id], false);
            setAbertaId(null);
            aviso.avisar('Conversa marcada como não lida.');
          },
          destinos: aberta.pasta === papeis.enviados ? [] : destinos(aberta.pasta),
          aoMover: p => mover([aberta.id], p),
          aoResponder: aoResponder && (() => aoResponder(aberta)),
          aoEncaminhar: aoEncaminhar && (() => aoEncaminhar(aberta)),
          aoMarcarEstrela: () => estrela(aberta.id),
          aoMaisRecente: vizinhaDe(-1),
          aoMaisAntiga: vizinhaDe(1),
        }}
        rodape={rodapeDaMensagem?.(aberta)}
      >
        {cabecalhoDaMensagem?.(aberta)}
      </LeituraDaMensagem>
    )
    : (
      <ListaDoCorreio
        vazia={lista.length === 0
          ? (buscando ? `Nenhuma mensagem corresponde a "${termo.trim()}".` : (vazia?.(pasta) ?? 'Nada aqui.'))
          : undefined}
        barra={(
          <BarraDaLista
            caixa={caixa.caixaDeSelecao(ids)}
            aoSelecionar={k => caixa.selecionar(ids, k)}
            selecionadas={escolhidas.length}
            total={lista.length}
            algumaNaoLida={escolhidas.some(id => {
              const m = mensagens.find(x => x.id === id);
              return m ? !ehLida(m) : false;
            })}
            comandos={{
              aoAtualizar: () => aviso.avisar('Nenhuma mensagem nova.'),
              aoArquivar: () => mover(escolhidas, papeis.arquivo),
              aoRestaurar: !buscando && foraDaEntrada(pasta) ? () => mover(escolhidas, papeis.entrada) : undefined,
              aoDenunciar: papeis.spam && pasta !== papeis.spam ? () => mover(escolhidas, papeis.spam!) : undefined,
              aoExcluir: naLixeira(pasta) && !buscando ? undefined : () => mover(escolhidas, papeis.lixeira),
              aoMarcarLidas: lida => marcar(escolhidas, lida),
              aoMarcarTodasLidas: lista.some(m => !ehLida(m))
                ? () => marcar(lista.filter(m => !ehLida(m)).map(m => m.id), true) : undefined,
              destinos: destinos(buscando ? '' : pasta),
              aoMover: p => mover(escolhidas, p),
            }}
          />
        )}
      >
        {lista.map(m => (
          <LinhaDaLista
            key={m.id} id={m.id}
            de={m.naLista ?? m.deNome}
            assunto={m.assunto}
            previa={m.corpo.replace(/\s+/g, ' ').slice(0, 90)}
            quando={m.quando ?? ''} hoje={hoje}
            anexos={m.anexos?.map(a => (typeof a === 'string' ? a : a.nome))}
            lida={ehLida(m)}
            selecionada={escolhidas.includes(m.id)}
            aoSelecionar={() => caixa.alternarSelecao(m.id)}
            estrela={caixa.temEstrela(m.id)}
            aoEstrela={() => estrela(m.id)}
            etiqueta={buscando || pasta === papeis.estrela
              ? <span className="co-etiqueta">{nomeDaPasta(m.pasta)}</span> : undefined}
            direita={direitaDaLinha?.(m)}
            aoAbrir={() => abrir(m)}
            rapidas={{
              aoArquivar: m.pasta === papeis.entrada ? () => mover([m.id], papeis.arquivo) : undefined,
              aoExcluir: naLixeira(m.pasta) ? undefined : () => mover([m.id], papeis.lixeira),
              aoMarcarLida: m.pasta === papeis.enviados ? undefined : l => caixa.marcar([m.id], l),
            }}
          />
        ))}
      </ListaDoCorreio>
    );

  return (
    <div className="co-janela">
      <TopoDoCorreio
        busca={termo}
        aoBuscar={comBusca ? t => {
          setTermo(t);
          setAbertaId(null);
          if (t.trim()) aoBuscar?.(t, buscarNaCaixa(mensagens, t, papeis));
        } : undefined}
        aoAbrirConfiguracoes={aoAbrirConfiguracoes && (() => { setAbertaId(null); aoAbrirConfiguracoes(); })}
        aoAbrirAtalhos={abrirAjuda}
        conta={conta}
      />
      {tela ?? (
        <div className="co-corpo">
          <LateralDoCorreio
            pastas={pastas.map(p => ({ ...p, ...contagem(p) }))}
            atual={buscando ? '' : pasta}
            aoTrocar={id => { setPasta(id); setTermo(''); setAbertaId(null); }}
            aoEscrever={aoEscrever}
          />
          <QuadroDoCorreio>{corpo}</QuadroDoCorreio>
        </div>
      )}
      <DestinoDoLink para={destino} />
      {children}
      <LanchinhoDoCorreio aviso={aviso.aviso} aoFechar={aviso.fechar} />
      {ajuda && <AjudaDosAtalhos aoFechar={fecharAjuda} />}
    </div>
  );
}
