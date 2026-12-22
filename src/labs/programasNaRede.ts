import { curlNaRede } from './curlNaRede';
import type { Contexto } from './dockerProcessos';
import { programasDoDocker } from './dockerSimulado';
import type { Internet, Maquina } from './internet';
import { programasDoSsh, type Programas } from './sshSimulado';

/**
 * Os programas de cada máquina da internet da CC-IE003: o `docker` dela, o
 * `ssh` e os seus irmãos, e o `curl` que sai pela rede. Um mapa por máquina,
 * feito uma vez, porque o `ssh` pede os programas da máquina de destino a cada
 * comando remoto, e dois `docker` para o mesmo servidor seriam dois daemons.
 *
 * `extras` são os programas que só o laboratório sabe montar — o `git`, com
 * o GitHub que as máquinas dividem.
 *
 * Ligar o Docker à internet é o que deixa o Let's Encrypt chegar ao Caddy: a
 * validação pergunta à zona e bate na porta 80 da máquina pelo endereço.
 */
export function programasNaRede(net: Internet, ctx: Contexto, extras?: (m: Maquina) => Programas): (m: Maquina) => Programas {
  const feitos = new Map<Maquina, Programas>();
  const de = (m: Maquina): Programas => {
    let p = feitos.get(m);
    if (!p) {
      m.docker.mundo = net;
      p = {
        ...programasDoDocker(m.docker, ctx),
        ...programasDoSsh(net, m, de),
        curl: (a, f, s) => curlNaRede(net, m, ctx, a, f, s),
        ...extras?.(m),
      };
      feitos.set(m, p);
    }
    return p;
  };
  return de;
}
