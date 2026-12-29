/*
  O Safari do iPhone dá zoom na página inteira quando alguém toca num campo
  cuja fonte tem menos de 16 px. Na plataforma isso é a regra, e não a exceção:
  o editor de código tem 12,5 px, e a varredura de dezembro de 2026 achou campo
  abaixo de 16 px em 398 das 1.131 páginas. Dentro da moldura de tela cheia, o
  zoom tira de vista a barra de título, as tarefas e o próprio campo — e quem
  tem dez anos não sabe que é com dois dedos que se desfaz.

  O conserto é a viewport, e só no iOS. Lá, `maximum-scale=1` desliga o zoom
  automático ao focar, e desde o iOS 10 o Safari ignora o limite para o gesto
  de pinça: quem quiser ampliar ainda amplia. No Android o mesmo atributo
  bloquearia a pinça de verdade, e o Chrome de lá não dá zoom ao focar — por
  isso ele não vai para o `index.html`.

  Subir a fonte dos campos para 16 px seria o outro caminho, e quebraria o
  editor de código: o realce é desenhado por baixo do campo, e a letra dos dois
  precisa ter a mesma medida para o cursor cair em cima do que a pessoa vê.
*/

export interface Aparelho {
  userAgent: string;
  maxTouchPoints?: number;
}

/**
 * iPhone, iPod e iPad. O iPad do iPadOS 13 em diante se apresenta como Mac, e
 * o que o separa de um Mac de verdade é a tela de toque.
 */
export function ehIos(a: Aparelho): boolean {
  if (/iPhone|iPad|iPod/.test(a.userAgent)) return true;
  return /Macintosh/.test(a.userAgent) && (a.maxTouchPoints ?? 0) > 1;
}

/** A viewport com o limite que desliga o zoom ao focar; não repete o limite. */
export function viewportSemZoomAoFocar(conteudo: string): string {
  if (/maximum-scale/i.test(conteudo)) return conteudo;
  return `${conteudo}, maximum-scale=1`;
}

/** Chamada uma vez, antes de a primeira tela montar. Fora do iOS, não faz nada. */
export function ajustarViewport(doc: Document, aparelho: Aparelho): void {
  if (!ehIos(aparelho)) return;
  const meta = doc.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (meta) meta.content = viewportSemZoomAoFocar(meta.content);
}
