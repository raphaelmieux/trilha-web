import type { CSSProperties } from 'react';
import type { PecaDaFaixa } from '../../lib/faixa/catalogoDaFaixa';
import { ButtonAureo, ButtonDePlastico, PatchBordado, PinCurioso, PinDeClasse } from './desenhoDaPeca';

/*
  Uma peça da Faixa fora da Faixa: cheia, sem lugar, sem botão.

  É o mesmo desenho de `Faixa`, pelas mesmas peças de `desenhoDaPeca` — o
  patch bordado com o overloque, o button com o brilho do plástico, o pin de
  classe —, para que a peça que aparece no quadro da página inicial seja a
  mesma que a pessoa encontra quando abre a Faixa. Uma cópia do desenho
  divergiria no primeiro ajuste, e o quadro passaria a mostrar outra peça.

  Quem usa põe a folha da Faixa na página (`CSS_DA_FAIXA`) uma vez: a peça
  sozinha não a carrega, senão dez peças seriam dez folhas iguais.

  É decoração por padrão. Quem a desenha ao lado do nome dela, como o quadro
  faz, não precisa que o leitor de tela leia o nome duas vezes.
*/
export default function PecaSolta({ p, altura, estilo, rotulo }: {
  p: Pick<PecaDaFaixa, 'material' | 'arte' | 'classe' | 'icone' | 'nome' | 'w' | 'h'>;
  /** A altura desenhada, em pixels; a largura segue a proporção da peça. */
  altura: number;
  estilo?: CSSProperties;
  /** Quando a peça é a única coisa que diz o que é, o nome dela para o leitor de tela. */
  rotulo?: string;
}) {
  const escala = altura / p.h;
  const desenho = (() => {
    switch (p.material) {
      case 'patch': return <PatchBordado arte={p.arte!} />;
      case 'button': return <ButtonDePlastico arte={p.arte!} />;
      case 'button-aureo': return <ButtonAureo arte={p.arte!} nome={p.nome} />;
      case 'pin': return <PinDeClasse classe={p.classe!} icone={p.icone ?? 'award'} />;
      case 'pin-curioso': return <PinCurioso arte={p.arte!} icone={p.icone} />;
    }
  })();
  return (
    <span
      className={`fx-peca fx-${p.material} fx-cheia`}
      style={{ position: 'relative', flex: 'none', width: p.w * escala, height: altura, ...estilo }}
      {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}
    >
      {desenho}
    </span>
  );
}
