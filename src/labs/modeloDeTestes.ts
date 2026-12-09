/**
 * O que o `dotnet new xunit` escreve ao lado do teste. Mora fora de
 * `xunitDeVerdade.ts`, que só roda no Node, porque a tela do laboratório
 * também abre a pasta com ele.
 */
export const USINGS_DO_MODELO_DE_TESTES: Record<string, string> = { 'Clube.Testes/GlobalUsings.cs': 'global using Xunit;' };
