import { describe, it, expect } from 'vitest';
import { bashC } from './bashSimulado';
import { passarTempo, separarPorcento, minutoCasa } from './bashCron';
import { erroDoCrontab, horaDe } from './bashUtilitarios';
import { acharSh, arquivosDoDisco } from './bashSistema';
import { sistemaDoCaso } from './casosDeBash';

/*
  O cron do simulador. Não há cron de verdade no CI para comparar — ele é um
  serviço, e esperar um dia não cabe numa trava —, então o que se confere é o
  que se mediu à mão no cron 3.0pl1 do Ubuntu 24.04: as mensagens do
  `crontab` e as regras de quando cada linha roda.
*/

const CASA = '/home/desbravador';
const DIA = 86400;
const AGORA = horaDe(2026, 12, 20, 10, 0);

describe('o crontab confere antes de instalar', () => {
  it('com as mensagens e as linhas do cron do Ubuntu', () => {
    expect(erroDoCrontab('61 2 * * * echo oi\n')).toEqual({ linha: 0, motivo: 'bad minute' });
    expect(erroDoCrontab('# x\n0 2 * * * echo a\n0 25 * * * echo b\n')).toEqual({ linha: 2, motivo: 'bad hour' });
    expect(erroDoCrontab('* * * *\n')).toEqual({ linha: 1, motivo: 'bad day-of-week' });
    expect(erroDoCrontab('0 2 * * 8 echo a\n')).toEqual({ linha: 0, motivo: 'bad day-of-week' });
    expect(erroDoCrontab('0 2 * * *\n')).toBeNull();
    expect(erroDoCrontab('X=1\n@daily echo a\n*/15 9-17 * * 1-5 echo b\n0 0 1,15 * * echo c\n0 2 * jan mon echo d\n')).toBeNull();
  });

  it('e o comando crontab escreve o que o de verdade escreve', () => {
    const sis = sistemaDoCaso({ arquivos: { c2: '61 2 * * * echo oi\n', c5: '0 2 * * * echo a', ok: '0 2 * * * echo oi\n' } });
    expect(bashC(sis, CASA, 'crontab -l').erro).toBe('no crontab for desbravador\n');
    const r = bashC(sis, CASA, 'crontab c2; crontab c5; crontab nada; crontab ok; crontab -l; crontab -r; crontab -l');
    expect(r.erro).toBe('"c2":0: bad minute\nerrors in crontab file, can\'t install.\nnew crontab file is missing newline before EOF, can\'t install.\nnada: No such file or directory\nno crontab for desbravador\n');
    expect(r.saida).toBe('0 2 * * * echo oi\n');
    expect(bashC(sis, CASA, 'echo "5 4 * * * echo x" | crontab -; crontab -l').saida).toBe('5 4 * * * echo x\n');
  });
});

describe('quando cada linha roda', () => {
  const sabado = horaDe(2026, 12, 19, 2, 0);
  it('casa minuto, hora, intervalo, lista, nome e passo', () => {
    expect(minutoCasa(['0', '2', '*', '*', '*'], sabado)).toBe(true);
    expect(minutoCasa(['0', '2', '*', '*', 'sat'], sabado)).toBe(true);
    expect(minutoCasa(['0', '2', '*', '*', '1-5'], sabado)).toBe(false);
    expect(minutoCasa(['*/15', '*', '*', '*', '*'], sabado + 30 * 60)).toBe(true);
    expect(minutoCasa(['*/15', '*', '*', '*', '*'], sabado + 20 * 60)).toBe(false);
    expect(minutoCasa(['0', '2', '1,19', 'dec', '*'], sabado)).toBe(true);
  });
  it('dia do mês e dia da semana restritos os dois valem por ou', () => {
    expect(minutoCasa(['0', '2', '1', '*', '6'], sabado)).toBe(true);
    expect(minutoCasa(['0', '2', '1', '*', '*'], sabado)).toBe(false);
  });
  it('o porcento corta a linha e vira a entrada; o escapado continua porcento', () => {
    expect(separarPorcento('date +%F')).toEqual({ comando: 'date +', entrada: 'F\n' });
    expect(separarPorcento('date +\\%F')).toEqual({ comando: 'date +%F', entrada: null });
    expect(separarPorcento('mail -s oi ana%linha 1%linha 2')).toEqual({ comando: 'mail -s oi ana', entrada: 'linha 1\nlinha 2\n' });
  });
});

describe('o tempo passa e o cron roda', () => {
  const script = '#!/bin/bash\nd=$(date +%F)\nmkdir -p ~/backups\ncp -r ~/fichas ~/backups/fichas-$d\necho "$d ok" >> ~/backup.log\n';
  it('a cópia de cada dia, com a data no nome, uma por noite', () => {
    const sis = { ...sistemaDoCaso({ arquivos: { 'fichas/a.csv': 'x\n', 'bin/backup.sh': { conteudo: script, modo: 0o755 } } }), agora: AGORA, crontab: '30 2 * * * /home/desbravador/bin/backup.sh\n' };
    const { sistema, execucoes } = passarTempo(sis, AGORA + 3 * DIA);
    expect(execucoes.map(e => e.codigo)).toEqual([0, 0, 0]);
    expect(Object.keys(acharSh(sistema.disco, `${CASA}/backups`)!.filhos!).sort()).toEqual(['fichas-2026-12-21', 'fichas-2026-12-22', 'fichas-2026-12-23']);
    expect(arquivosDoDisco(sistema.disco, CASA)['backup.log']).toBe('2026-12-21 ok\n2026-12-22 ok\n2026-12-23 ok\n');
    expect(sistema.agora).toBe(AGORA + 3 * DIA);
  });

  it('sem caminho, o script não é achado, e o erro vai para o correio', () => {
    const sis = { ...sistemaDoCaso({ arquivos: { 'fichas/a.csv': 'x\n', 'bin/backup.sh': { conteudo: script, modo: 0o755 } } }), agora: AGORA, crontab: '30 2 * * * backup.sh\n' };
    const { sistema, execucoes } = passarTempo(sis, AGORA + DIA);
    expect(execucoes[0].erro).toBe('/bin/sh: 1: backup.sh: not found\n');
    expect(execucoes[0].codigo).toBe(127);
    expect(sistema.correio[0]).toContain('backup.sh: not found');
    expect(acharSh(sistema.disco, `${CASA}/backups`)).toBeNull();
  });

  it('o script sem o bit de execução não roda', () => {
    const sis = { ...sistemaDoCaso({ arquivos: { 'fichas/a.csv': 'x\n', 'bin/backup.sh': script } }), agora: AGORA, crontab: '30 2 * * * /home/desbravador/bin/backup.sh\n' };
    const { execucoes } = passarTempo(sis, AGORA + DIA);
    expect(execucoes[0].erro).toBe('/bin/sh: 1: /home/desbravador/bin/backup.sh: Permission denied\n');
    expect(execucoes[0].codigo).toBe(126);
  });

  it('o date +%F escrito direto no crontab é cortado no porcento', () => {
    const sis = { ...sistemaDoCaso({ arquivos: { 'fichas/a.csv': 'x\n' } }), agora: AGORA, crontab: '30 2 * * * cp -r ~/fichas ~/fichas-$(date +%F)\n' };
    const { execucoes, sistema } = passarTempo(sis, AGORA + DIA);
    expect(execucoes[0].codigo).not.toBe(0);
    expect(Object.keys(acharSh(sistema.disco, CASA)!.filhos!).filter(n => n.startsWith('fichas-'))).toEqual([]);
  });
});
