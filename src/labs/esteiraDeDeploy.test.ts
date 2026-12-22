import { describe, expect, it } from 'vitest';
import { acharSh } from './bashSistema';
import { rodarAEsteira, type Disparo } from './esteiraDoGithub';
import type { ArquivoNoGit } from './gitNoBash';
import { programasNaRede } from './programasNaRede';
import { autorizarNoServidor, mundoDeSsh } from './redeDeTeste';

/* A esteira que publica: os segredos, o needs: e o ssh do runner até o servidor. */

const IP = '203.0.113.10';
const arquivo = (conteudo: string): ArquivoNoGit => ({ modo: '100644', hash: '0'.repeat(40), conteudo });

function preparar() {
  const m = mundoDeSsh(IP, { 'almoxarifado.pioneiros.example': IP });
  m.term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N "" -C deploy@esteira');
  autorizarNoServidor(m.casa, m.vps);
  const chave = acharSh(m.casa.sis.disco, '/home/desbravador/.ssh/id_ed25519')!.conteudo!;
  return { ...m, chave, rede: { net: m.net, programasDe: programasNaRede(m.net, { python: null }) } };
}

const FLUXO = (passos: string) => `name: Publicar
on:
  push:
    branches: [main]
jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - run: echo verificado
  publicar:
    needs: verificar
    runs-on: ubuntu-latest
    steps:
${passos}`;

const CERTO = `      - name: Chave
        run: |
          mkdir -p ~/.ssh
          echo "\${{ secrets.CHAVE_DO_SERVIDOR }}" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H \${{ secrets.SERVIDOR }} >> ~/.ssh/known_hosts
      - name: Publicar
        run: ssh deploy@\${{ secrets.SERVIDOR }} hostname
`;

function disparar(m: ReturnType<typeof preparar>, fluxo: string, segredos: Record<string, string>) {
  const d: Disparo = { numero: 1, ramo: 'main', commit: 'a'.repeat(40), mensagem: 'publica', arquivos: { '.github/workflows/publicar.yml': arquivo(fluxo) }, agora: m.vps.sis.agora, segredos, rede: m.rede };
  return rodarAEsteira(d, { python: null }, [])[0];
}

const logDe = (e: ReturnType<typeof disparar>, trabalho: string) => e.trabalhos.find(t => t.id === trabalho)!.passos.map(p => p.log).join('');

describe('a esteira que publica no servidor', () => {
  it('entra no servidor com a chave do segredo, e a chave não aparece no log', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO), { CHAVE_DO_SERVIDOR: m.chave, SERVIDOR: 'almoxarifado.pioneiros.example' });
    expect(e.estado).toBe('sucesso');
    expect(logDe(e, 'publicar')).toContain('vps-pioneiros\n');
    expect(logDe(e, 'publicar')).not.toContain('OPENSSH PRIVATE KEY');
  });

  it('a chave escrita sem chmod fica aberta, e o ssh a ignora', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO.replace('          chmod 600 ~/.ssh/id_ed25519\n', '')), { CHAVE_DO_SERVIDOR: m.chave, SERVIDOR: 'almoxarifado.pioneiros.example' });
    expect(e.estado).toBe('falha');
    expect(logDe(e, 'publicar')).toContain('WARNING: UNPROTECTED PRIVATE KEY FILE!');
    expect(logDe(e, 'publicar')).toContain('Permission denied (publickey).');
  });

  it('sem o known_hosts, o runner não tem a quem perguntar e o ssh recusa', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO.replace(/ {10}ssh-keyscan.*\n/, '')), { CHAVE_DO_SERVIDOR: m.chave, SERVIDOR: 'almoxarifado.pioneiros.example' });
    expect(e.estado).toBe('falha');
    expect(logDe(e, 'publicar')).toContain('Host key verification failed.');
  });

  it('o segredo que não foi criado é texto vazio, e o ssh não acha a quem entrar', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO), { CHAVE_DO_SERVIDOR: m.chave });
    expect(e.estado).toBe('falha');
  });

  it('o trabalho que espera um que falhou é pulado', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO).replace('echo verificado', 'exit 1'), { CHAVE_DO_SERVIDOR: m.chave, SERVIDOR: 'almoxarifado.pioneiros.example' });
    expect(e.trabalhos.map(t => [t.id, t.estado])).toEqual([['verificar', 'falha'], ['publicar', 'pulado']]);
  });

  it('a expressão com o contexto escrito errado reprova o arquivo inteiro, com a linha', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO.replace('secrets.SERVIDOR }} >>', 'secret.SERVIDOR }} >>')), {});
    expect(e.erro).toMatch(/^Invalid workflow file: \.github\/workflows\/publicar\.yml#L19\n.*Unrecognized named-value: 'secret'/);
  });

  it('o needs: que cita um trabalho que não existe reprova o arquivo', () => {
    const m = preparar();
    const e = disparar(m, FLUXO(CERTO).replace('needs: verificar', 'needs: verifica'), {});
    expect(e.erro).toContain("Job 'publicar' depends on unknown job 'verifica'.");
  });
});
