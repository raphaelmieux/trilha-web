/* O sql.js não traz tipos; o que se usa dele está descrito em `labs/sqliteNoNode.ts`. */
declare module 'sql.js' {
  import type { MotorSqlJs } from '../labs/sqliteNoNode';
  const initSqlJs: (opcoes?: { locateFile?: (arquivo: string) => string }) => Promise<MotorSqlJs>;
  export default initSqlJs;
}
