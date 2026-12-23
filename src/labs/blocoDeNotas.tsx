import { useEffect, useState } from 'react';
import { FileText, type LucideIcon } from 'lucide-react';
import { CARACTERES_PROIBIDOS, ROTULO_DO_TIPO, nomeAoSalvar, type TipoAoSalvar } from './salvarComo';

/*
 * O Bloco de Notas, e a barra de tarefas que o põe ao lado da planilha.
 *
 * ── Por que ele é arquivo à parte ────────────────────────────────────────
 * Pela razão do `digitalizador.tsx`, e não porque uma cópia esteja a caminho:
 * a arquitetura da casa separa o **programa** do **exercício**, e escrever um
 * editor de texto dentro do componente da lição faria daquele componente duas
 * coisas. O que é do programa mora aqui — a barra de menus, a régua de status,
 * a caixa de abrir —; o que é do exercício mora no laboratório.
 *
 * ── E por que há barra de tarefas ────────────────────────────────────────
 * O módulo 6 da CC-ES008 tem **dois** programas abertos ao mesmo tempo: a
 * planilha que exporta e o editor que mostra o que saiu. Empilhá-los em
 * cartões faria um acordeão que não existe em computador nenhum; existe área
 * de trabalho com janelas por cima e barra de tarefas embaixo. É a decisão do
 * laboratório de compactar da AP041, e está escrita lá.
 *
 * Ela é uma barra, e não uma área de trabalho inteira: não há ícone solto, não
 * há papel de parede e não há janela arrastável, porque a lição não pede nada
 * disso. O que ela precisa é do caminho de um programa ao outro, e é isso que
 * a barra de tarefas é.
 *
 * ── O arquivo abre só de leitura, e é decisão ────────────────────────────
 * O CSV é o **retrato** que saiu da planilha: a partir da exportação ele é
 * outra coisa, que não se refaz quando a planilha muda. Consertar dentro dele
 * é o que a CC-ES004 já nomeia no PDF — acaba-se com dois arquivos diferentes,
 * e o editável, que é o que vai ser usado no ano que vem, fica sendo o errado.
 * O conserto é na origem, e exportar de novo.
 *
 * E há o outro lado, que é do exercício: a lição do módulo 6 manda **provocar**
 * a aspa escrevendo um ponto e vírgula dentro de uma resposta. Num editor que
 * aceitasse digitação, digitar a aspa à mão fecharia a tarefa sem nada ter sido
 * provocado — é a família do "Figura 1" digitado da CC-ES002.
 *
 * ── E o documento sem título, que a AP063 escreve do zero ────────────────
 * O requisito 3 da AP063 pede uma página escrita **só** no Bloco de Notas, e
 * aí o programa precisa do que todo Bloco de Notas tem: escrever num documento
 * novo, "Sem título", e dar nome a ele na caixa Salvar como. Isso entra pela
 * presença de `aoSalvarComo`, pela regra de sempre: os laboratórios que só
 * abrem arquivos continuam abrindo só arquivos.
 */

export const CSS_DO_BLOCO_DE_NOTAS = `
/* A área de trabalho cresce dentro da moldura, e não por cima dela.

   Ela era position: absolute com inset zero, e o inset mede o bloco de
   contenção —
   que aqui é a tela inteira, e não o miolo da moldura. O resultado foi a área
   passando **por baixo** do painel de tarefas da plataforma: o Excel ocupava a
   largura toda, a barra de tarefas atravessava a tela, e o painel ficava
   escondido atrás dela. É a irmã do position: fixed que só mede a janela
   enquanto nenhum ancestral filtra, escrita no CLAUDE.md. */
.bn-area {
  flex: 1; min-height: 0; display: flex; flex-direction: column;
  background: #1F1D1B;
}
/* O palco é uma coluna, e não uma fileira, e a diferença não é enfeite.

   Numa fileira o eixo principal é o horizontal, e aí o item herda
   min-width: auto e se recusa a encolher abaixo do conteúdo: a grade do Excel
   é larga, e a janela saía trinta pixels mais larga que o palco, por baixo do
   painel de tarefas da plataforma. Numa coluna a largura é o eixo cruzado, e o
   item se estica para caber — que é exatamente o que a moldura já faz com a
   janela quando não há barra de tarefas. */
.bn-palco { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }

.bn-janela {
  flex: 1; min-width: 0; display: flex; flex-direction: column;
  background: #FFFFFF; color: #1B1B1B;
  font-family: "Segoe UI", system-ui, sans-serif; font-size: 13px;
}
.bn-titulo {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 10px; background: #F3F3F3; border-bottom: 1px solid #E1DFDD;
  font-size: 12px; color: #1B1B1B;
}
.bn-menus { display: flex; gap: 2px; padding: 2px 6px; border-bottom: 1px solid #E1DFDD; }
.bn-menu {
  padding: 3px 10px; border-radius: 3px; font-size: 12.5px;
  background: transparent; border: 1px solid transparent; color: #1B1B1B;
}
.bn-menu:hover { background: #EDEBE9; }
.bn-menu[aria-expanded="true"] { background: #E1DFDD; border-color: #C8C6C4; }
.bn-lista {
  position: absolute; z-index: 5; min-width: 200px;
  background: #FFFFFF; border: 1px solid #C8C6C4; border-radius: 4px;
  box-shadow: 0 6px 16px rgba(0,0,0,0.18); padding: 4px; display: flex; flex-direction: column;
}
.bn-item {
  text-align: left; padding: 6px 10px; border-radius: 3px; font-size: 12.5px;
  background: transparent; border: none; color: #1B1B1B; width: 100%;
}
.bn-item:hover { background: #EDEBE9; }
.bn-item:disabled { color: #A19F9D; }

/* O texto do arquivo. Monoespaçado porque é assim que um editor de texto
   simples mostra: é a fonte que deixa o ponto e vírgula e a aspa na mesma
   largura de tudo o mais, e é por elas que a lição pergunta. */
.bn-texto {
  flex: 1; min-height: 0; overflow: auto; margin: 0; padding: 10px 12px;
  font-family: Consolas, "Courier New", monospace; font-size: 12.5px; line-height: 1.55;
  white-space: pre; color: #1B1B1B; background: #FFFFFF;
}
.bn-vazio { color: #605E5C; font-style: italic; }
.bn-editavel { border: none; resize: none; outline: none; width: 100%; }

.bn-status {
  display: flex; align-items: center; gap: 14px;
  padding: 4px 12px; border-top: 1px solid #E1DFDD; background: #F3F3F3;
  /* 5,08:1 sobre #F3F3F3 — o cinza do Windows mede 2,6:1 e some numa régua de
     11px, que é o defeito do contador de folhas da CC-ES002. */
  color: #706E6C; font-size: 11px;
}

/* A barra de tarefas. Ela é do sistema, e não da janela: fica embaixo de tudo,
   atravessa a largura inteira, e é por ela que se troca de programa. */
.bn-tarefas {
  flex: none; display: flex; align-items: center; gap: 4px;
  height: 30px; padding: 0 6px; background: #1F1D1B; border-top: 1px solid #3B3835;
}
.bn-tarefa {
  display: flex; align-items: center; gap: 6px;
  height: 24px; padding: 0 10px; border-radius: 3px; font-size: 11.5px;
  background: transparent; border: 1px solid transparent; color: #E6E4E1;
}
.bn-tarefa:hover { background: #33302D; }
.bn-tarefa[aria-current="true"] { background: #3B3835; border-color: #55514D; }
`;

/* ── A barra de tarefas ───────────────────────────────────────────────────── */

export type ProgramaAberto = 'planilha' | 'texto';

/*
  Quais programas estão abertos é decisão do **exercício**, e por isso a lista
  mora no laboratório e não aqui: é a mesma divisão de `explorer.tsx` — o que é
  do programa fica na janela, o que é do exercício fica em quem a veste.
*/
export interface ProgramaNaBarra<T extends string> {
  id: T;
  nome: string;
  icone: LucideIcon;
}

/**
 * A barra de tarefas, com os programas que o laboratório abriu.
 *
 * A lista é **parâmetro**, e não os dois nomes escritos aqui dentro: a
 * CC-ES008 abre a planilha e o Bloco de Notas, e a CC-ES012 abre o construtor
 * de formulários e a planilha. Com os nomes fixos, a segunda vereda escreveria
 * a própria barra — e duas barras de tarefas divergem no primeiro ajuste, do
 * jeito que as cinco fileiras de abas do Excel divergiram no botão "+".
 */
export function BarraDeTarefas<T extends string>({ programas, atual, aoTrocar }: {
  programas: ProgramaNaBarra<T>[];
  atual: T;
  aoTrocar: (p: T) => void;
}) {
  return (
    <div className="bn-tarefas" role="toolbar" aria-label="Barra de tarefas">
      {programas.map(({ id, nome, icone: Icone }) => (
        <button
          key={id} type="button" className="bn-tarefa" aria-current={atual === id}
          onClick={() => aoTrocar(id)}
        >
          <Icone size={15} aria-hidden /> {nome}
        </button>
      ))}
    </div>
  );
}

/* ── A janela ─────────────────────────────────────────────────────────────── */

export interface ArquivoDeTexto {
  nome: string;
  conteudo: string;
}

export function BlocoDeNotas({ aberto, naPasta, aoAbrir, aoSalvar, aoSalvarComo, aoNovo, pasta = 'Downloads' }: {
  /** O arquivo aberto, ou `null` para a janela sem título, que é como ele abre. */
  aberto: ArquivoDeTexto | null;
  /** O que existe na pasta de downloads. Vazia, a caixa de abrir diz isso. */
  naPasta: ArquivoDeTexto[];
  aoAbrir: (nome: string) => void;
  /**
   * Salvar o que se escreveu. Com ele o arquivo se edita; sem ele, abre só de
   * leitura.
   *
   * É a regra da presença do setter, a do `aoBuscar` do Explorador. O CSV da
   * CC-ES008 abre só de leitura pelo motivo escrito no topo deste arquivo; o
   * SVG da CC-DG002 abre para escrever, porque mudar uma coordenada à mão **é**
   * o requisito 7 de lá. Um editor que aceitasse digitação no CSV fecharia
   * aquela tarefa sem nada ter sido provocado; um que recusasse no SVG tiraria
   * o único caminho até esta.
   */
  aoSalvar?: (nome: string, conteudo: string) => void;
  /**
   * Salvar com um nome escolhido na caixa Salvar como. Com ele, o documento sem
   * título se escreve, e o Ctrl+S nele abre a caixa, como no programa de verdade.
   * O nome que chega já passou pela regra do tipo (`nomeAoSalvar`).
   */
  aoSalvarComo?: (nome: string, conteudo: string) => void;
  /** Arquivo › Novo: começar de novo num documento sem título. */
  aoNovo?: () => void;
  /** O nome da pasta que a caixa de abrir mostra. */
  pasta?: string;
}) {
  const [menu, setMenu] = useState<string | null>(null);
  const [caixa, setCaixa] = useState(false);
  const [rascunho, setRascunho] = useState(aberto?.conteudo ?? '');
  /* A caixa Salvar como: aberta ou não, o nome digitado, o tipo, e o que ela
     está perguntando — um nome inválido, ou se substitui o que já existe. */
  const [salvandoComo, setSalvandoComo] = useState(false);
  const [nomeDigitado, setNomeDigitado] = useState('*.txt');
  const [tipo, setTipo] = useState<TipoAoSalvar>('txt');
  const [problema, setProblema] = useState('');
  const [substituir, setSubstituir] = useState<string | null>(null);
  /* O rascunho é do arquivo aberto: abrir outro, ou o mesmo salvo por fora,
     troca o que está no campo. */
  useEffect(() => { setRascunho(aberto?.conteudo ?? ''); }, [aberto?.nome, aberto?.conteudo]);
  const semTitulo = !aberto && !!aoSalvarComo;
  const editavel = (!!aoSalvar && !!aberto) || semTitulo;
  const mudado = editavel && rascunho !== (aberto?.conteudo ?? '');

  const abrirSalvarComo = () => {
    setMenu(null);
    /* Sem título, o campo vem com "*.txt" escolhido, que é o que o Windows
       propõe; com arquivo aberto, vem o nome dele. */
    setNomeDigitado(aberto ? aberto.nome : '*.txt');
    setTipo(aberto && !/\.txt$/i.test(aberto.nome) ? 'todos' : 'txt');
    setProblema(''); setSubstituir(null);
    setSalvandoComo(true);
  };
  const salvar = () => {
    if (semTitulo) { abrirSalvarComo(); return; }
    if (editavel && mudado && aoSalvar) aoSalvar(aberto!.nome, rascunho);
  };
  const confirmarSalvarComo = (sobrescrever = false) => {
    if (!aoSalvarComo) return;
    if (CARACTERES_PROIBIDOS.test(nomeDigitado.trim())) {
      setProblema('O nome do arquivo não é válido. Ele não pode ter nenhum destes caracteres: \\ / : * ? " < > |');
      return;
    }
    const nome = nomeAoSalvar(nomeDigitado, tipo);
    const jaExiste = naPasta.some(a => a.nome.toLowerCase() === nome.toLowerCase());
    if (jaExiste && !sobrescrever && nome !== aberto?.nome) { setSubstituir(nome); return; }
    aoSalvarComo(nome, rascunho);
    setSalvandoComo(false);
  };

  const linhas = (editavel ? rascunho : aberto?.conteudo ?? '').replace(/\n$/, '').split('\n');

  return (
    <div className="bn-janela" style={{ position: 'relative' }}>
      <div className="bn-titulo">
        <FileText size={15} aria-hidden />
        {/* O nome do arquivo no alto, como o programa de verdade mostra — e
            "Sem título" quando nada foi aberto, que é o que ele escreve. O
            asterisco é o aviso de que há o que salvar. */}
        <span>{mudado ? '*' : ''}{aberto ? aberto.nome : 'Sem título'} — Bloco de Notas</span>
      </div>

      <div className="bn-menus" style={{ position: 'relative' }}>
        <button
          type="button" className="bn-menu" aria-expanded={menu === 'arquivo'} aria-haspopup="menu"
          onClick={() => setMenu(m => (m === 'arquivo' ? null : 'arquivo'))}
        >
          Arquivo
        </button>
        {menu === 'arquivo' && (
          <>
            <div
              style={{ position: 'fixed', inset: 0, zIndex: 4 }}
              onPointerDown={() => setMenu(null)}
            />
            <div className="bn-lista" role="menu" style={{ left: 6, top: 28 }}>
              {aoNovo && (
                <button
                  type="button" className="bn-item" role="menuitem"
                  onClick={() => { setMenu(null); aoNovo(); }}
                >
                  Novo (Ctrl+N)
                </button>
              )}
              <button
                type="button" className="bn-item" role="menuitem"
                onClick={() => { setMenu(null); setCaixa(true); }}
              >
                Abrir…
              </button>
              {(aoSalvar || aoSalvarComo) && (
                <button
                  type="button" className="bn-item" role="menuitem" disabled={!semTitulo && !mudado}
                  onClick={() => { setMenu(null); salvar(); }}
                >
                  Salvar (Ctrl+S)
                </button>
              )}
              {aoSalvarComo && (
                <button
                  type="button" className="bn-item" role="menuitem" disabled={!editavel}
                  onClick={abrirSalvarComo}
                >
                  Salvar como… (Ctrl+Shift+S)
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {editavel
        ? (
          <textarea
            className="bn-texto bn-editavel" aria-label={`Conteúdo de ${aberto ? aberto.nome : 'Sem título'}`} spellCheck={false}
            value={rascunho} onChange={e => setRascunho(e.target.value)}
            onKeyDown={e => {
              const ctrl = e.ctrlKey || e.metaKey;
              const tecla = e.key.toLowerCase();
              if (ctrl && tecla === 's' && e.shiftKey && aoSalvarComo) { e.preventDefault(); abrirSalvarComo(); return; }
              if (ctrl && tecla === 's') { e.preventDefault(); salvar(); return; }
              if (ctrl && tecla === 'n' && aoNovo) { e.preventDefault(); aoNovo(); }
            }}
          />
        )
        : aberto
        ? (
          <pre className="bn-texto" aria-label={`Conteúdo de ${aberto.nome}`}>
            {aberto.conteudo}
          </pre>
        )
        : (
          <div className="bn-texto bn-vazio">
            Nenhum arquivo aberto. Use Arquivo → Abrir.
          </div>
        )}

      <div className="bn-status">
        <span>{aberto || semTitulo ? `${linhas.length} ${linhas.length === 1 ? 'linha' : 'linhas'}` : 'Ln 1, Col 1'}</span>
        <span>UTF-8</span>
        {/* Só de leitura, e a régua diz isso: o arquivo é o retrato que saiu da
            planilha, e consertar dentro dele deixaria a planilha e o arquivo
            discordando — é o PDF que congela, da CC-ES004. */}
        {aberto && !editavel && <span style={{ marginLeft: 'auto' }}>Somente leitura</span>}
        {editavel && <span style={{ marginLeft: 'auto' }}>{mudado ? 'Não salvo' : 'Salvo'}</span>}
      </div>

      {caixa && (
        <>
          <div
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', zIndex: 6 }}
            onPointerDown={() => setCaixa(false)}
          />
          <div
            role="dialog" aria-modal="true" aria-label="Abrir"
            style={{
              position: 'absolute', zIndex: 7, left: '50%', top: '50%',
              transform: 'translate(-50%, -50%)', width: 'min(380px, 88%)',
              background: '#FFFFFF', border: '1px solid #C8C6C4', borderRadius: 6,
              boxShadow: '0 12px 32px rgba(0,0,0,0.3)', padding: 14,
            }}
          >
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4, color: '#1B1B1B' }}>Abrir</h3>
            <p style={{ fontSize: 12, color: '#605E5C', marginBottom: 10 }}>{pasta}</p>
            {naPasta.length === 0
              ? (
                <p style={{ fontSize: 12.5, color: '#605E5C' }}>
                  A pasta está vazia. Exporte o arquivo antes.
                </p>
              )
              : naPasta.map(a => (
                <button
                  key={a.nome} type="button" className="bn-item"
                  onClick={() => { aoAbrir(a.nome); setCaixa(false); }}
                >
                  <FileText size={14} aria-hidden style={{ display: 'inline', marginRight: 6 }} />
                  {a.nome}
                </button>
              ))}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button
                type="button" className="bn-item" style={{ width: 'auto' }}
                onClick={() => setCaixa(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </>
      )}

      {salvandoComo && (
        <>
          <div
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.25)', zIndex: 6 }}
            onPointerDown={() => setSalvandoComo(false)}
          />
          <form
            role="dialog" aria-modal="true" aria-label="Salvar como"
            onSubmit={e => { e.preventDefault(); confirmarSalvarComo(); }}
            style={{
              position: 'absolute', zIndex: 7, left: '50%', top: '50%',
              transform: 'translate(-50%, -50%)', width: 'min(420px, 92%)',
              background: '#FFFFFF', border: '1px solid #C8C6C4', borderRadius: 6,
              boxShadow: '0 12px 32px rgba(0,0,0,0.3)', padding: 14, color: '#1B1B1B',
              display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5,
            }}
          >
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>Salvar como</h3>
            <p style={{ fontSize: 12, color: '#605E5C' }}>Este Computador › {pasta}</p>
            <label style={{ display: 'grid', gridTemplateColumns: '120px 1fr', alignItems: 'center', gap: 6 }}>
              <span>Nome do arquivo:</span>
              <input
                autoFocus value={nomeDigitado}
                onFocus={e => e.currentTarget.select()}
                onChange={e => { setNomeDigitado(e.target.value); setProblema(''); setSubstituir(null); }}
                style={{ border: '1px solid #8A8886', borderRadius: 3, padding: '4px 6px', background: '#FFFFFF', color: '#1B1B1B' }}
              />
            </label>
            <label style={{ display: 'grid', gridTemplateColumns: '120px 1fr', alignItems: 'center', gap: 6 }}>
              <span>Tipo:</span>
              <select
                value={tipo} onChange={e => { setTipo(e.target.value as TipoAoSalvar); setSubstituir(null); }}
                style={{ border: '1px solid #8A8886', borderRadius: 3, padding: '4px 6px', background: '#FFFFFF', color: '#1B1B1B' }}
              >
                <option value="txt">{ROTULO_DO_TIPO.txt}</option>
                <option value="todos">{ROTULO_DO_TIPO.todos}</option>
              </select>
            </label>
            <label style={{ display: 'grid', gridTemplateColumns: '120px 1fr', alignItems: 'center', gap: 6 }}>
              <span>Codificação:</span>
              <select
                value="UTF-8" onChange={() => undefined}
                style={{ border: '1px solid #8A8886', borderRadius: 3, padding: '4px 6px', background: '#FFFFFF', color: '#1B1B1B' }}
              >
                <option value="UTF-8">UTF-8</option>
              </select>
            </label>
            {problema && <p role="alert" style={{ color: '#A4262C' }}>{problema}</p>}
            {substituir && (
              <div role="alertdialog" aria-label="Confirmar Salvar como" style={{ border: '1px solid #C8C6C4', borderRadius: 4, padding: 8, background: '#FAF9F8' }}>
                <p>{substituir} já existe. Deseja substituí-lo?</p>
                <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 6 }}>
                  <button type="button" className="bn-item" style={{ width: 'auto' }} onClick={() => confirmarSalvarComo(true)}>Sim</button>
                  <button type="button" className="bn-item" style={{ width: 'auto' }} onClick={() => setSubstituir(null)}>Não</button>
                </div>
              </div>
            )}
            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="submit" className="bn-item" style={{ width: 'auto', border: '1px solid #8A8886' }}>Salvar</button>
              <button type="button" className="bn-item" style={{ width: 'auto' }} onClick={() => setSalvandoComo(false)}>Cancelar</button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
