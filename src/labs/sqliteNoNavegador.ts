import type { MotorSqlJs } from './sqliteNoNode';

let motor: Promise<MotorSqlJs> | null = null;

/**
 * O SQLite do navegador, baixado só quando alguma lição pede um banco: a
 * primeira lição não tem banco nenhum, e não precisa esperar um megabyte de
 * WebAssembly. Um carregamento só, para o worker do Node e para a tela do
 * .NET.
 */
export function carregarSqlite(): Promise<MotorSqlJs> {
  motor ??= Promise.all([
    import('sql.js'),
    import('../../node_modules/sql.js/dist/sql-wasm.wasm?url'),
  ]).then(([m, w]) => m.default({ locateFile: () => w.default }));
  return motor;
}
