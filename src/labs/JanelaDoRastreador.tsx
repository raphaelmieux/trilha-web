import type { OpcoesDoRastreio } from './rastreadorDeBitmap';

/*
 * A caixa "Vetorizar bitmap" do editor de design, para o rosto da HM079.
 *
 * É a caixa do programa — o Inkscape abre a dele em Caminho › Vetorizar
 * bitmap — e junta as duas ferramentas que a lição ensina: a foto posta por
 * baixo com o filtro de transparência, e o rastreador com os três controles.
 * Não guarda nada: quem guarda a foto, em memória, é o laboratório.
 *
 * Escolher foto só se libera depois da caixa da permissão, de propósito. O
 * rosto é dado pessoal, e a pergunta tem de vir antes da foto, e não depois.
 */

interface Props {
  permissao: boolean;
  mudarPermissao: (v: boolean) => void;
  temFoto: boolean;
  aoEscolherFoto: (arquivo: File) => void;
  opacidade: number;
  mudarOpacidade: (v: number) => void;
  opcoes: OpcoesDoRastreio;
  mudarOpcoes: (o: OpcoesDoRastreio) => void;
  aoRastrear: () => void;
  aoFechar: () => void;
  erro?: string;
}

export function JanelaDoRastreador({
  permissao, mudarPermissao, temFoto, aoEscolherFoto, opacidade, mudarOpacidade, opcoes, mudarOpcoes, aoRastrear, aoFechar, erro,
}: Props) {
  const faixa = (rotulo: string, valor: number, minimo: number, maximo: number, mudar: (v: number) => void, mostrar = String(valor)) => (
    <label className="dz-campo dz-campo-largo">
      <span style={{ display: 'flex', justifyContent: 'space-between' }}>{rotulo}<span aria-hidden="true">{mostrar}</span></span>
      <input type="range" min={minimo} max={maximo} step={1} value={valor} aria-label={rotulo}
        onChange={e => mudar(Number(e.target.value))} />
    </label>
  );
  return (
    <div className="dz-dialogo" role="dialog" aria-label="Vetorizar bitmap">
      <div className="dz-secao-titulo">Vetorizar bitmap</div>
      <label className="dz-campo dz-campo-largo dz-caixa" style={{ alignItems: 'flex-start' }}>
        <input type="checkbox" checked={permissao} onChange={e => mudarPermissao(e.target.checked)} />
        A foto é minha, ou de alguém que deixou usar — e, se for de criança ou adolescente, quem cuida dela deixou.
      </label>
      <label className="dz-bt dz-bt-largo" aria-disabled={!permissao} style={{ justifyContent: 'center', opacity: permissao ? 1 : 0.5 }}>
        {temFoto ? 'Trocar a foto' : 'Escolher foto'}
        <input type="file" accept="image/*" disabled={!permissao} aria-label="Escolher foto" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; if (f) aoEscolherFoto(f); e.target.value = ''; }} />
      </label>
      <p className="dz-nota">A foto é lida neste navegador e não vai para o servidor. Ela some ao recarregar a página.</p>
      {erro && <p className="dz-nota" role="alert">{erro}</p>}
      {temFoto && (
        <>
          <div className="dz-secao-titulo">Filtro de transparência</div>
          {faixa('Opacidade da foto', Math.round(opacidade * 100), 10, 100, v => mudarOpacidade(v / 100), `${Math.round(opacidade * 100)}%`)}
          <div className="dz-secao-titulo">Rastreador</div>
          {faixa('Cores', opcoes.cores, 2, 8, v => mudarOpcoes({ ...opcoes, cores: v }))}
          {faixa('Suavização', opcoes.suavizacao, 0, 10, v => mudarOpcoes({ ...opcoes, suavizacao: v }))}
          {faixa('Manchas', opcoes.manchas, 0, 40, v => mudarOpcoes({ ...opcoes, manchas: v }))}
          <button type="button" className="dz-bt dz-bt-largo" style={{ justifyContent: 'center' }} onClick={aoRastrear}>Rastrear</button>
        </>
      )}
      <button type="button" className="dz-bt" style={{ justifyContent: 'center' }} onClick={aoFechar}>Fechar</button>
    </div>
  );
}
