/**
 * A folha dos laboratórios de servidor: a pasta, o editor, o terminal
 * embaixo e o cliente de testes ao lado, e o arranjo em abas no celular.
 * O servidor de Node da CC-BE001 e o de .NET da CC-BE002 a vestem igual:
 * duas folhas seriam dois terminais diferentes na mesma plataforma.
 */
export const CSS_DO_SERVIDOR = `
.sv-abas { display: none; }
.sv-pasta { display: flex; flex-direction: column; flex: none; min-height: 0; }
.sv-pasta > .ide-lateral, .sv-pasta > :last-child { min-height: 0; }
.sv-criar { display: flex; flex-direction: column; gap: 4px; padding: 6px; border-top: 1px solid #2A2F3A; background: #1B1E24; }
.sv-criar button { display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 4px; padding: 5px 8px;
  font-size: 12px; background: #2A2F3A; color: #D7DCE6; cursor: pointer; text-align: left; }
.sv-centro { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.sv-codigo { flex: 1; min-height: 0; display: flex; }
.sv-codigo > .ide-codigo { flex: 1; min-width: 0; }
.sv-terminal { height: 230px; flex: none; display: flex; flex-direction: column; border-top: 1px solid #2A2F3A; background: #0C0F14; }
.sv-barra { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-bottom: 1px solid #1F242D; }
.sv-rotulo { font-size: 11px; text-transform: uppercase; letter-spacing: .04em; color: #8B93A7; }
.sv-estado { font-size: 11px; color: #8B93A7; margin-right: auto; }
.sv-ouvindo { color: #7FD08A; }
.sv-barra button { display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 4px; padding: 4px 9px;
  font-size: 12px; font-weight: 700; background: #2E7D32; color: #FFFFFF; cursor: pointer; }
.sv-barra button:disabled { opacity: .45; cursor: default; }
.sv-barra .sv-parar { background: #8E2B24; }
.sv-barra .sv-limpar { background: #2A2F3A; color: #D7DCE6; }
.sv-saida { flex: 1; min-height: 0; overflow: auto; margin: 0; padding: 6px 10px; color: #D7DCE6;
  font-family: ui-monospace, monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; }
.sv-nada { color: #8B93A7; }
.sv-prompt { color: #7FB685; }
.sv-erro { color: #F2A099; }
.sv-linha { display: flex; gap: 6px; align-items: center; padding: 5px 10px; border-top: 1px solid #1F242D;
  font-family: ui-monospace, monospace; font-size: 12px; }
.sv-linha input { flex: 1; min-width: 0; background: transparent; border: 0; outline: none; color: #D7DCE6; font: inherit; }
.sv-linha input::placeholder { color: #8B93A7; }
/* O navegador da página dinâmica, no lugar do cliente: mais largo, porque mostra uma página. */
.sv-site { width: 46%; min-width: 320px; flex: none; display: flex; flex-direction: column; border-left: 1px solid #2A2F3A; }
.sv-site > * { flex: 1; min-height: 0; }

@media (max-width: 900px) {
  .sv-abas { display: flex; border-bottom: 1px solid #2A2F3A; background: #1B1E24; }
  .sv-abas button { flex: 1; border: 0; background: none; color: #A8B0C2; padding: 8px; font-size: 13px; cursor: pointer;
    border-bottom: 2px solid transparent; }
  .sv-abas button[aria-selected="true"] { color: #FFFFFF; border-bottom-color: #2563EB; }
  .ide-corpo { flex-direction: column; overflow: auto; }
  .sv-pasta { display: none; }
  .ide[data-aba="codigo"] .sv-pasta { display: flex; }
  .ide[data-aba="codigo"] .sv-terminal, .ide[data-aba="codigo"] .sv-cliente, .ide[data-aba="codigo"] .sv-site { display: none; }
  .ide[data-aba="terminal"] .sv-codigo, .ide[data-aba="terminal"] .sv-cliente, .ide[data-aba="terminal"] .sv-site { display: none; }
  .ide[data-aba="cliente"] .sv-centro, .ide[data-aba="navegador"] .sv-centro { display: none; }
  .sv-codigo { min-height: 300px; }
  .ide[data-aba="terminal"] .sv-terminal { height: auto; flex: 1; min-height: 360px; }
  /* Mais específica que a do cliente, que vem depois no documento. */
  .ide .sv-cliente { width: 100%; border-left: 0; flex: 1; }
  .ide .sv-site { width: 100%; min-width: 0; border-left: 0; flex: 1; min-height: 480px; }
}
`;
