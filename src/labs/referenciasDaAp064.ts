import type { Arquivos } from './paginaViva';
import { SITE_INICIAL, adicionarBloco, mudarBloco, mudarEstilo, type Site } from './construtorDeSite';

/**
 * As soluções de referência dos laboratórios da AP064.
 *
 * Moram aqui, e não no currículo nem no teste: duas travas as usam — a que
 * confere as metas pelo motor e a que clica —, e gabarito no currículo fica a
 * um import de distância da tela.
 */

export const PAGINA_COM_VALIDACAO: Arquivos = {
  'index.html': `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Clube Pioneiros — Contato</title>
  <link rel="stylesheet" href="estilo.css">
  <script src="script.js" defer></script>
</head>
<body>
  <menu>
    <li><a href="#inicio">Início</a></li>
    <li><a href="#contato">Contato</a></li>
  </menu>
  <center>
    <h1>Clube Pioneiros</h1>
    <p>Reuniões aos sábados, às 14h.</p>
  </center>
  <form id="contato">
    <label for="nome">Nome</label>
    <input id="nome" name="nome" required>
    <label for="email">E-mail</label>
    <input type="email" id="email" name="email" required>
    <button type="submit">Enviar</button>
  </form>
  <footer>Rua das Acácias, 120 — Sobradinho, DF</footer>
</body>
</html>
`,
  'estilo.css': `body { font-family: sans-serif; margin: 0; }
menu { display: flex; gap: 16px; padding: 12px; margin: 0; list-style: none; background: #E8F0EC; }
form { max-width: 360px; margin: 16px auto; display: grid; gap: 6px; }
footer { background-color: #1B4D3E; color: #FFFFFF; padding: 12px; text-align: center; }
`,
  'script.js': `const form = document.querySelector('#contato');
form.addEventListener('submit', (evento) => {
  const email = document.querySelector('#email').value.trim();
  const valido = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
  if (!valido) {
    evento.preventDefault();
    alert('Confira o e-mail: ele precisa de um @ e de um ponto depois dele.');
    return;
  }
  evento.preventDefault();
  alert('Mensagem enviada. Obrigado!');
});
`,
};

/** Troca um arquivo da referência, para os enganos que as travas conferem. */
export const comArquivo = (base: Arquivos, nome: string, conteudo: string): Arquivos => ({ ...base, [nome]: conteudo });
/* ── O construtor visual ────────────────────────────────────────────────── */

/** A página do requisito 5 montada pelos gestos do construtor: os mesmos que a tela chama. */
export function siteDeReferencia(): Site {
  let s: Site = { ...SITE_INICIAL, titulo: 'Clube Pioneiros — Contato' };
  let id: number;
  [s, id] = adicionarBloco(s, 'menu', null);
  s = mudarBloco(s, id, { itens: [{ texto: 'Início', link: '#inicio' }, { texto: 'Contato', link: '#contato' }] });
  [s, id] = adicionarBloco(s, 'titulo', id);
  s = mudarBloco(s, id, { texto: 'Clube Pioneiros' });
  s = mudarEstilo(s, id, { alinhamento: 'centro' });
  [s, id] = adicionarBloco(s, 'formulario', id);
  s = mudarBloco(s, id, { conferirEmail: true, avisoFinal: 'Mensagem enviada. Obrigado!' });
  [s, id] = adicionarBloco(s, 'rodape', id);
  s = mudarBloco(s, id, { texto: 'Rua das Acácias, 120 — Sobradinho, DF' });
  s = mudarEstilo(s, id, { fundo: '#1B4D3E', texto: '#FFFFFF' });
  return s;
}
