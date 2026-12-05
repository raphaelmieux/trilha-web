# Agentes e skills vindos do ECC

`agents/` e `skills/` são uma seleção do ECC (github.com/affaan-m/ECC), versão
2.2.3, commit `4adeee6`, copiados sem alteração. A licença é MIT — compatível
com a AGPL desta plataforma — e o aviso dela está em `LICENSE-ECC`.

Para atualizar, copie de novo os mesmos arquivos de uma versão nova, e leia o
que mudou antes: estes arquivos são instruções que toda sessão futura segue.

## O que entrou

Agentes: `code-reviewer`, `typescript-reviewer`, `react-reviewer`,
`security-reviewer`, `database-reviewer`, `silent-failure-hunter`, `tdd-guide`,
`build-error-resolver`, `react-build-resolver`, `a11y-architect`,
`pr-test-analyzer`, `type-design-analyzer`, `code-explorer` e `planner`.

Skills: `typescript-patterns`, `react-patterns`, `react-performance`,
`react-testing`, `vite-patterns`, `postgres-patterns`, `security-review`,
`accessibility`, `frontend-a11y`, `e2e-testing`, `verification-loop`,
`error-handling` e `coding-standards`.

## O que ficou de fora, e por quê

**As regras (`rules/`).** Elas entram em toda sessão como instrução, e
contradizem o `CLAUDE.md` em pontos que ele decidiu de propósito: commit no
formato `feat:` sem o porquê, cobertura mínima de 80%, busca obrigatória no
GitHub antes de qualquer implementação, clonar projeto-esqueleto. Quando as
duas falam, vale o `CLAUDE.md`, e por isso as regras não vieram.

**Os hooks.** São 28, rodando scripts Node do ECC em quase toda ação — antes e
depois de cada edição, de cada comando, no fim de cada resposta. Dependem da
árvore de scripts do ECC instalada, e mudariam o comportamento de toda sessão
sem nada no repositório dizendo o que fazem.

**`tdd-workflow`**, que procura os scripts do ECC em `~/.claude`;
**`database-migrations`**, escrita para Prisma e Drizzle, quando aqui a regra é
migration nova e idempotente em `supabase/migrations/`; e **`refactor-cleaner`**,
que baixa e roda `knip`, `depcheck` e `ts-prune` pelo `npx`.

Os demais agentes e skills são de outras linguagens e outros assuntos.

## Quando um deles discorda daqui

Os agentes e skills são genéricos, escritos em inglês, e não conhecem este
projeto. Onde algum disser outra coisa — comentário em inglês, migration
editada, `select('*')`, mensagem de commit sem o porquê —, vale o `CLAUDE.md`.
