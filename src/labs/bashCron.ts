/**
 * O cron da CC-IE001: o relógio do computador anda, e o que está no crontab
 * roda na hora marcada.
 *
 * O requisito 4.5 pede agendar, e agendar só se aprende vendo rodar sem
 * ninguém olhando. Por isso o tempo aqui não espera ninguém: o laboratório
 * pede para passar uma noite, ou uma semana, e cada minuto marcado no
 * crontab roda o comando dele como o cron rodaria — com as diferenças que
 * pegam todo mundo na primeira vez:
 *
 * - **o comando roda na casa, com o PATH curto.** `/usr/bin:/bin`, e nada da
 *   pasta em que o script mora: `backup.sh` sem caminho não é achado, e o
 *   `cd` que a pessoa deu no terminal não vale lá;
 * - **quem lê a linha é o `/bin/sh`, e não o bash.** No Ubuntu ele é o dash,
 *   que escreve `/bin/sh: 1: backup.sh: not found` em vez do texto do bash;
 * - **o `%` quebra a linha.** É o mais traiçoeiro: `date +%F` funciona no
 *   terminal e, no crontab, o cron corta o comando no primeiro `%` e manda o
 *   resto como entrada. Escrito `\%`, ele volta a ser porcento;
 * - **a saída que ninguém redirecionou vira correio**, que ninguém lê: o
 *   erro do script vai para lá, e o terminal não mostra nada.
 */

import { clonarSistema, type Sistema } from './bashSistema';
import { Entrada, Saiu, LimiteDePassos, novoShell, rodarProtegido, Terminal, type Shell } from './bashExecucao';
import { campoCasa, normalizarCampo, partesDaHora } from './bashUtilitarios';

export interface ExecucaoDoCron {
  quando: number;
  linha: string;
  comando: string;
  saida: string;
  erro: string;
  codigo: number;
}

interface Tarefa { campos: string[] | null; especial?: string; comando: string; linha: string }

/** As linhas do crontab que mandam rodar alguma coisa. As de variável vão para o ambiente. */
function lerCrontab(texto: string): { tarefas: Tarefa[]; env: Record<string, string> } {
  const tarefas: Tarefa[] = [];
  const env: Record<string, string> = {};
  for (const bruta of texto.split('\n')) {
    const l = bruta.trim();
    if (!l || l.startsWith('#')) continue;
    const v = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(l);
    if (v) { env[v[1]] = v[2].replace(/^(["'])(.*)\1$/, '$2'); continue; }
    const esp = /^@(\w+)\s+(.*)$/.exec(l);
    if (esp) { tarefas.push({ campos: null, especial: esp[1], comando: esp[2], linha: l }); continue; }
    const m = /^(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s+(\S+)\s*(.*)$/.exec(l);
    if (m) tarefas.push({ campos: m.slice(1, 6), comando: m[6], linha: l });
  }
  return { tarefas, env };
}

const ESPECIAIS: Record<string, string[]> = {
  yearly: ['0', '0', '1', '1', '*'], annually: ['0', '0', '1', '1', '*'], monthly: ['0', '0', '1', '*', '*'],
  weekly: ['0', '0', '*', '*', '0'], daily: ['0', '0', '*', '*', '*'], midnight: ['0', '0', '*', '*', '*'], hourly: ['0', '*', '*', '*', '*'],
};

/** O minuto casa com a linha? Dia do mês e dia da semana restritos os dois valem por "ou", como no cron. */
export function minutoCasa(campos: string[], t: number): boolean {
  const h = partesDaHora(t);
  const [mi, ho, dm, me, ds] = campos.map((c, k) => normalizarCampo(c, k));
  if (!campoCasa(mi, h.min, [0, 59]) || !campoCasa(ho, h.hora, [0, 23]) || !campoCasa(me, h.mes, [1, 12])) return false;
  const dia = campoCasa(dm, h.dia, [1, 31]);
  const semana = campoCasa(ds, h.semana, [0, 7]) || (h.semana === 0 && campoCasa(ds, 7, [0, 7]));
  if (dm !== '*' && ds !== '*') return dia || semana;
  return dia && semana;
}

/** O `%` do crontab: o primeiro sem barra corta o comando, os seguintes viram quebras da entrada. */
export function separarPorcento(comando: string): { comando: string; entrada: string | null } {
  let cmd = '';
  for (let i = 0; i < comando.length; i++) {
    if (comando[i] === '\\' && comando[i + 1] === '%') { cmd += '%'; i++; continue; }
    if (comando[i] === '%') {
      let resto = '';
      for (let k = i + 1; k < comando.length; k++) {
        if (comando[k] === '\\' && comando[k + 1] === '%') { resto += '%'; k++; continue; }
        resto += comando[k] === '%' ? '\n' : comando[k];
      }
      return { comando: cmd, entrada: `${resto}\n` };
    }
    cmd += comando[i];
  }
  return { comando: cmd, entrada: null };
}

/**
 * Passa o tempo até `ate`, rodando o que o crontab mandar em cada minuto.
 * Devolve o computador novo e cada execução, na ordem em que aconteceram.
 */
export function passarTempo(sisDeFora: Sistema, ate: number, opcoes: { externos?: Shell['externos']; host?: string } = {}): { sistema: Sistema; execucoes: ExecucaoDoCron[] } {
  const sis = clonarSistema(sisDeFora);
  const execucoes: ExecucaoDoCron[] = [];
  const casa = `/home/${sis.usuario}`;
  let t = Math.floor(sis.agora / 60) * 60 + 60;
  while (t <= ate) {
    const { tarefas, env } = lerCrontab(sis.crontab ?? '');
    for (const tarefa of tarefas) {
      const campos = tarefa.campos ?? ESPECIAIS[tarefa.especial ?? ''];
      if (!campos || !minutoCasa(campos, t)) continue;
      sis.agora = t;
      const { comando, entrada } = separarPorcento(tarefa.comando);
      const ambiente = { HOME: casa, LOGNAME: sis.usuario, PATH: '/usr/bin:/bin', SHELL: '/bin/sh', ...env };
      const sh = novoShell(sis, ambiente.HOME, 'c', '/bin/sh', [], ambiente);
      sh.dash = true;
      sh.passos = { n: 0, max: 200_000 };
      /* Num servidor da CC-IE003 o cron acha o docker como o terminal acha: é o mesmo programa da máquina. */
      sh.externos = opcoes.externos;
      const term = new Terminal(false);
      let codigo: number;
      try {
        codigo = rodarProtegido(sh, comando, { 0: new Entrada(entrada ?? ''), 1: term.saida, 2: term.erro });
      } catch (e) {
        if (e instanceof Saiu) codigo = e.codigo;
        else if (e instanceof LimiteDePassos) codigo = 130;
        else throw e;
      }
      const saida = term.textoDaSaida, erro = term.textoDoErro;
      if (saida || erro) sis.correio.push(`Cron <${sis.usuario}@${opcoes.host ?? 'clube'}> ${tarefa.comando}\n\n${saida}${erro}`);
      execucoes.push({ quando: t, linha: tarefa.linha, comando: tarefa.comando, saida, erro, codigo });
    }
    t += 60;
  }
  sis.agora = ate;
  return { sistema: sis, execucoes };
}
