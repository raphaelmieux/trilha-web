/**
 * As soluções de referência da CC-IE001: o que se digita em cada lição, e os
 * dois scripts.
 *
 * Moram fora do teste pela razão das veredas de sistema: a trava que roda o
 * motor e a que clica as usam, e escritas duas vezes elas divergiriam no
 * primeiro ajuste. E o estado de partida do módulo 6 em diante é o resumo daqui
 * — o módulo 6 recebe o script do 5 pronto, sem o bit de execução.
 */

export const RESUMO_DE_REFERENCIA = `#!/bin/bash
# resumo.sh — quantos inscritos tem cada ficha.
#
# Uso: resumo.sh arquivo.csv [mais arquivos...]

if [ $# -eq 0 ]; then
  echo "Uso: $0 arquivo.csv [mais arquivos...]" >&2
  exit 1
fi

for f in "$@"; do
  if [ ! -f "$f" ]; then
    echo "$f: não existe" >&2
    continue
  fi
  n=$(tail -n +2 "$f" | wc -l)
  echo "$(basename "$f"): $n inscritos"
done
`;

export const BACKUP_DE_REFERENCIA = `#!/bin/bash
# backup.sh — a cópia de segurança das fichas, uma por dia.

if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
  echo "Uso: backup.sh"
  echo "Copia ~/fichas para ~/backups/fichas-AAAA-MM-DD, guarda as sete"
  echo "cópias mais novas e anota cada noite em ~/backups/backup.log."
  exit 0
fi

hoje=$(date +%F)
destino=~/backups/fichas-$hoje

mkdir -p ~/backups
rm -rf "$destino"
cp -r ~/fichas "$destino"

ls -1 ~/backups | grep '^fichas-' | sort | head -n -7 | while read -r velho; do
  rm -r ~/backups/"$velho"
done

echo "$hoje cópia feita" >> ~/backups/backup.log
`;

/** O que se digita em cada lição, na ordem. `editar` e o relógio são gestos da tela, e estão marcados. */
export type PassoDaReferencia =
  | { linha: string }
  | { editar: string; texto: string }
  | { passar: number };

export const REFERENCIAS_DA_CC_IE001: Record<string, PassoDaReferencia[]> = {
  redirecionar: [
    { linha: 'pwd' }, { linha: 'ls' }, { linha: 'cd fichas' }, { linha: 'cat aguia.csv' }, { linha: 'head -3 tucano.csv' },
    { linha: 'wc -l *.csv' }, { linha: 'cd ..' }, { linha: 'echo pronto' },
    { linha: 'ls fichas > relatorio.txt' },
    { linha: 'wc -l inscritos.csv >> relatorio.txt' },
    { linha: 'ls nada 2> erros.txt' },
    { linha: 'mkdir backups && echo criei a pasta' },
    { linha: 'ls nada || echo não achei' },
  ],
  cano: [
    { linha: 'cut -d, -f2 inscritos.csv | tail -n +2 | sort | uniq -c | sort -rn > contagem.txt' },
  ],
  grep: [
    { linha: 'grep -E "^2026-12-1[4-6] [0-9:]+ ERRO" logs/*.log > erros-da-semana.txt' },
    { linha: 'grep -c ERRO logs/*.log' },
  ],
  regex: [
    { linha: 'tail -n +2 contatos.csv | grep -Ev ";[a-z.]+@[a-z]+\\.[a-z.]+$" > invalidos.txt' },
    { linha: 'sed -E "s/;\\(?([0-9]{2})\\)? ?([0-9]{5})-?([0-9]{4});/;(\\1) \\2-\\3;/" contatos.csv > contatos-arrumados.csv' },
  ],
  script: [
    { editar: 'bin/resumo.sh', texto: RESUMO_DE_REFERENCIA },
    { linha: 'bash bin/resumo.sh fichas/aguia.csv fichas/onca.csv' },
  ],
  permissao: [
    { linha: './bin/resumo.sh fichas/aguia.csv' },
    { linha: 'ls -l bin' },
    { linha: 'chmod u+x bin/resumo.sh' },
    { linha: './bin/resumo.sh fichas/*.csv' },
    { linha: 'chmod 600 senhas.txt' },
  ],
  cron: [
    { editar: 'agenda.txt', texto: '0 7 * * 1 /home/desbravador/bin/resumo.sh /home/desbravador/fichas/*.csv >> /home/desbravador/resumos.txt 2>&1\n' },
    { linha: 'crontab agenda.txt' },
    { linha: 'crontab -l' },
    { passar: 7 },
  ],
  backup: [
    { editar: 'bin/backup.sh', texto: BACKUP_DE_REFERENCIA },
    { linha: 'chmod u+x bin/backup.sh' },
    { linha: './bin/backup.sh --help' },
    { linha: './bin/backup.sh' },
    { editar: 'agenda.txt', texto: '0 2 * * * /home/desbravador/bin/backup.sh\n' },
    { linha: 'crontab agenda.txt' },
    { passar: 7 },
  ],
};
