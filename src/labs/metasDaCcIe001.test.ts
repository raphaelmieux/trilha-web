import { describe, it, expect } from 'vitest';
import { novoTerminal, digitar } from './bashSimulado';
import { gravar } from './bashSistema';
import { passarTempo } from './bashCron';
import { LICOES_DA_CC_IE001, DIA, type ContextoDoBash, type LicaoDaCcIe001 } from './metasDaCcIe001';
import { REFERENCIAS_DA_CC_IE001, RESUMO_DE_REFERENCIA, BACKUP_DE_REFERENCIA, type PassoDaReferencia } from './referenciasDaCcIe001';
import { CASA_DO_CLUBE } from './computadorDaCcIe001';

/*
  As tarefas da CC-IE001, pelo terminal, como a pessoa as faria.

  Para cada lição: nenhuma tarefa abre feita, a referência fecha todas, e o
  caminho errado que a lição existe para mostrar deixa a tarefa dele vermelha.
*/

export function conduzir(licao: LicaoDaCcIe001, passos: PassoDaReferencia[]): ContextoDoBash {
  const sh = novoTerminal(LICOES_DA_CC_IE001[licao].inicial(), CASA_DO_CLUBE);
  const ctx: ContextoDoBash = { sis: sh.sis, executados: [], cron: [] };
  for (const p of passos) {
    if ('linha' in p) {
      const cwd = sh.cwd;
      const r = digitar(sh, p.linha);
      ctx.executados.push({ linha: p.linha, cwd, codigo: r.codigo, saida: r.saida, erro: r.erro });
    } else if ('editar' in p) {
      gravar(sh.sis, `${CASA_DO_CLUBE}/${p.editar}`, p.texto);
    } else {
      const { sistema, execucoes } = passarTempo(sh.sis, sh.sis.agora + p.passar * DIA);
      sh.sis = sistema;
      ctx.cron.push(...execucoes);
    }
    ctx.sis = sh.sis;
  }
  return ctx;
}

const feitas = (licao: LicaoDaCcIe001, ctx: ContextoDoBash) => LICOES_DA_CC_IE001[licao].metas.filter(m => m.feita(ctx)).map(m => m.id);
const LICOES = Object.keys(LICOES_DA_CC_IE001) as LicaoDaCcIe001[];

describe('as tarefas da CC-IE001', () => {
  it('são oito lições, como laboratoriosPrevistos promete', () => expect(LICOES).toHaveLength(8));

  for (const l of LICOES) {
    it(`${l}: nenhuma abre feita, e a referência fecha todas`, () => {
      expect(feitas(l, conduzir(l, []))).toEqual([]);
      const ctx = conduzir(l, REFERENCIAS_DA_CC_IE001[l]);
      const faltam = LICOES_DA_CC_IE001[l].metas.filter(m => !m.feita(ctx)).map(m => `${m.id}: ${m.motivo?.(ctx) ?? ''}`);
      expect(faltam).toEqual([]);
    });
    it(`${l}: toda tarefa tem passo a passo`, () => {
      for (const m of LICOES_DA_CC_IE001[l].metas) expect(m.passos.length).toBeGreaterThan(0);
    });
  }
});

describe('os caminhos errados ficam vermelhos', () => {
  it('um > sozinho apaga a lista em vez de acrescentar', () => {
    const ctx = conduzir('redirecionar', [{ linha: 'ls fichas > relatorio.txt' }, { linha: 'wc -l inscritos.csv > relatorio.txt' }]);
    expect(feitas('redirecionar', ctx)).not.toContain('ie1-acrescentar');
    expect(LICOES_DA_CC_IE001.redirecionar.metas.find(m => m.id === 'ie1-acrescentar')!.motivo!(ctx)).toContain('um > sozinho');
  });

  it('contar sem tirar o cabeçalho põe uma unidade chamada unidade', () => {
    const ctx = conduzir('cano', [{ linha: 'cut -d, -f2 inscritos.csv | sort | uniq -c | sort -rn > contagem.txt' }]);
    expect(feitas('cano', ctx)).toEqual([]);
    expect(LICOES_DA_CC_IE001.cano.metas[0].motivo!(ctx)).toContain('cabeçalho');
  });

  it('a contagem escrita à mão acerta o arquivo e erra a outra lista', () => {
    const ctx = conduzir('cano', [{ linha: 'printf "      5 Águia\\n      4 Tucano\\n      2 Onça\\n      1 Falcão\\n" > contagem.txt' }]);
    expect(feitas('cano', ctx)).toEqual(['ie2-contagem']);
  });

  it('três grep de três dias escritos à mão não servem para outra semana', () => {
    const ctx = conduzir('grep', [
      { linha: 'grep "2026-12-14 07:45\\|2026-12-14 19:30\\|2026-12-16 10:12\\|2026-12-14 16:20\\|2026-12-16 17:45\\|2026-12-15 06:30" logs/*.log | grep ERRO > erros-da-semana.txt' },
    ]);
    expect(feitas('grep', ctx)).toContain('ie3-semana');
    expect(feitas('grep', ctx)).not.toContain('ie3-expressao');
  });

  it('a busca sem distinguir maiúscula conta o "erro" de uma linha de INFO', () => {
    const ctx = conduzir('grep', [{ linha: 'grep -ic erro logs/*.log' }]);
    expect(feitas('grep', ctx)).not.toContain('ie3-contar');
  });

  it('o script que não testa nada falha sem argumento e com arquivo que falta', () => {
    const ingenuo = '#!/bin/bash\nfor f in "$@"; do\n  echo "$(basename $f): $(tail -n +2 $f | wc -l) inscritos"\ndone\n';
    const ctx = conduzir('script', [{ editar: 'bin/resumo.sh', texto: ingenuo }]);
    const f = feitas('script', ctx);
    expect(f).toContain('ie5-conta');
    expect(f).not.toContain('ie5-sem-nada');
    expect(f).not.toContain('ie5-falta');
    expect(f).not.toContain('ie5-estrutura');
  });

  it('o 777 roda e deixa qualquer um mudar o script', () => {
    const ctx = conduzir('permissao', [{ linha: 'chmod 777 bin/resumo.sh' }]);
    expect(feitas('permissao', ctx)).not.toContain('ie6-executavel');
  });

  it('o crontab com o nome do script sozinho não o acha: o PATH do cron é curto', () => {
    const ctx = conduzir('cron', [
      { editar: 'agenda.txt', texto: '0 7 * * 1 resumo.sh fichas/*.csv >> resumos.txt 2>&1\n' },
      { linha: 'crontab agenda.txt' },
      { passar: 7 },
    ]);
    expect(feitas('cron', ctx)).toEqual(['ie7-instalado', 'ie7-segunda']);
    expect(ctx.cron[0].erro).toBe('');
  });

  it('a partir da casa, o caminho relativo funciona: é lá que o cron começa', () => {
    const ctx = conduzir('cron', [
      { editar: 'agenda.txt', texto: '0 7 * * 1 bin/resumo.sh fichas/*.csv >> resumos.txt 2>&1\n' },
      { linha: 'crontab agenda.txt' },
      { passar: 7 },
    ]);
    expect(feitas('cron', ctx)).toEqual(['ie7-instalado', 'ie7-segunda', 'ie7-rodou', 'ie7-arquivo']);
  });

  it('sem redirecionar, o resumo vai para o correio', () => {
    const ctx = conduzir('cron', [
      { editar: 'agenda.txt', texto: '0 7 * * 1 /home/desbravador/bin/resumo.sh /home/desbravador/fichas/*.csv\n' },
      { linha: 'crontab agenda.txt' },
      { passar: 7 },
    ]);
    expect(feitas('cron', ctx)).not.toContain('ie7-arquivo');
    expect(ctx.sis.correio.length).toBe(1);
  });

  it('a linha que roda toda hora de segunda não é a das 7h', () => {
    const ctx = conduzir('cron', [{ editar: 'agenda.txt', texto: '* 7 * * 1 /home/desbravador/bin/resumo.sh /home/desbravador/fichas/*.csv\n' }, { linha: 'crontab agenda.txt' }]);
    expect(feitas('cron', ctx)).not.toContain('ie7-segunda');
  });

  it('o backup sem apagar a cópia de hoje aninha, e sem rotação guarda todas', () => {
    const semCuidado = BACKUP_DE_REFERENCIA.replace('rm -rf "$destino"\n', '').replace(/ls -1[\s\S]*?done\n/, '');
    const ctx = conduzir('backup', [{ editar: 'bin/backup.sh', texto: semCuidado }, { linha: 'chmod u+x bin/backup.sh' }]);
    const f = feitas('backup', ctx);
    expect(f).toContain('ie8-copia');
    expect(f).not.toContain('ie8-mesmo-dia');
    expect(f).not.toContain('ie8-sete');
  });

  it('o --help que faz cópia não vale', () => {
    const ajudaDepois = BACKUP_DE_REFERENCIA.replace(/if \[ "\$1" = "--help" \][\s\S]*?fi\n/, '') + 'if [ "$1" = "--help" ]; then echo "Uso: backup.sh"; fi\n';
    const ctx = conduzir('backup', [{ editar: 'bin/backup.sh', texto: ajudaDepois }, { linha: 'chmod u+x bin/backup.sh' }]);
    expect(feitas('backup', ctx)).not.toContain('ie8-ajuda');
  });

  it('o date +%F escrito direto no crontab corta a linha', () => {
    const ctx = conduzir('backup', [
      { editar: 'bin/backup.sh', texto: BACKUP_DE_REFERENCIA }, { linha: 'chmod u+x bin/backup.sh' },
      { editar: 'agenda.txt', texto: '0 2 * * * cp -r ~/fichas ~/backups/fichas-$(date +%F)\n' }, { linha: 'crontab agenda.txt' }, { passar: 3 },
    ]);
    expect(feitas('backup', ctx)).not.toContain('ie8-agendado');
  });

  it('a referência do resumo tem parâmetro, condição e laço', () => {
    expect(RESUMO_DE_REFERENCIA).toContain('$#');
  });
});
