/**
 * Os menus e as ferramentas dos programas de criação, por inteiro.
 *
 * ── Por que o programa inteiro, e não só o que o exercício usa ───────────
 * Os três simuladores de design nasceram com o que cada lição pedia: cinco
 * menus no editor de design, seis ferramentas no de foto, três no diagramador.
 * Quem saía dali e abria o programa do clube encontrava dez menus com trinta
 * itens cada e uma coluna de vinte ferramentas, e nada daquilo se parecia com
 * o que tinha aprendido. É a decisão que o Office já tomou em
 * `faixasDoOffice.ts`: toda guia abre a faixa inteira, e o aviso só chega no
 * botão. Programa magro ensina que o resto não existe.
 *
 * O que está aqui é dado, e não tela: o nome de cada menu, os itens na ordem
 * do programa de verdade, e os atalhos que ele anuncia. Quem decide qual item
 * age é a janela, que entrega os comandos dela por rótulo — o item cujo
 * rótulo bate com um comando da janela age; o resto diz que existe no
 * programa e não faz parte deste exercício.
 *
 * ── Um arranjo, e não uma marca ──────────────────────────────────────────
 * Os nomes são os que os programas de criação em português têm em comum —
 * Illustrator, Inkscape e Affinity no de design; Photoshop, GIMP e Photopea no
 * de foto; InDesign, Scribus e Affinity Publisher no diagramador; Animate,
 * OpenToonz, Krita e Pencil2D no animador da HM090; Premiere, DaVinci Resolve,
 * Shotcut e Kdenlive no editor de vídeo dela. Nenhum é copiado de um
 * só, pela decisão escrita no topo de `editorDeDesign.tsx`.
 *
 * ── Atalho anunciado é atalho que funciona ───────────────────────────────
 * Os atalhos estão aqui como o programa de verdade os escreve, mas a barra só
 * os mostra no item que a janela faz funcionar — e a janela faz o teclado
 * responder a eles. No item que avisa, o atalho não se escreve: "Ctrl+N" ao
 * lado de Novo prometeria um documento e abriria uma janela do navegador. É a
 * regra que o editor de foto aprendeu com o Ctrl+D que não fazia nada.
 */

export type ProgramaDeCriacao = 'design' | 'foto' | 'diagramacao' | 'animacao' | 'video';

export interface ItemDoMenu {
  rotulo: string;
  atalho?: string;
  /** Abre um submenu no programa de verdade: aqui é só a seta. */
  sub?: boolean;
}

/** Um item, uma divisória (`'-'`) ou o rótulo de uma seção. */
export type EntradaDoMenu = ItemDoMenu | '-' | { secao: string };

export interface MenuDeCriacao {
  id: string;
  nome: string;
  itens: EntradaDoMenu[];
}

export const NOME_DO_PROGRAMA: Record<ProgramaDeCriacao, string> = {
  design: 'editor de design',
  foto: 'editor de foto',
  diagramacao: 'diagramador',
  animacao: 'animador',
  video: 'editor de vídeo',
};

/** A frase de quem não faz parte: a mesma do Office, pelo motivo escrito lá. */
export const naoFazParteDaCriacao = (programa: ProgramaDeCriacao, comando: string) =>
  `${comando} existe no ${NOME_DO_PROGRAMA[programa]} de verdade, mas não faz parte deste exercício.`;

const i = (rotulo: string, atalho?: string): ItemDoMenu => ({ rotulo, atalho });
const s = (rotulo: string): ItemDoMenu => ({ rotulo, sub: true });

export const MENUS_DE_CRIACAO: Record<ProgramaDeCriacao, MenuDeCriacao[]> = {
  design: [
    { id: 'arquivo', nome: 'Arquivo', itens: [
      i('Novo…', 'Ctrl+N'), i('Novo a partir de modelo…', 'Shift+Ctrl+N'), i('Abrir…', 'Ctrl+O'), s('Abrir recentes'),
      '-', i('Fechar', 'Ctrl+W'), i('Salvar', 'Ctrl+S'), i('Salvar como…', 'Shift+Ctrl+S'), i('Salvar uma cópia…'),
      '-', i('Colocar…', 'Shift+Ctrl+P'),
      '-', i('Exportar como SVG'), i('Exportar como PNG'), i('Exportar para telas…'),
      '-', i('Configurar documento…'), i('Modo de cor do documento'), i('Informações do arquivo…'),
      '-', i('Imprimir…', 'Ctrl+P'), '-', i('Sair', 'Ctrl+Q'),
    ] },
    { id: 'editar', nome: 'Editar', itens: [
      i('Desfazer', 'Ctrl+Z'), i('Refazer', 'Ctrl+Y'),
      '-', i('Recortar', 'Ctrl+X'), i('Copiar', 'Ctrl+C'), i('Colar', 'Ctrl+V'), i('Colar no lugar'), i('Colar na frente'),
      i('Duplicar', 'Ctrl+D'), i('Selecionar tudo', 'Ctrl+A'),
      '-', i('Copiar estilo'), i('Colar estilo'), i('Excluir', 'Del'),
      '-', i('Localizar e substituir…'), i('Verificar ortografia…'),
      '-', i('Nova prancha'), i('Duplicar prancha'),
      '-', s('Editar cores'), i('Configurações de cor…'), i('Atalhos de teclado…'), s('Preferências'),
    ] },
    { id: 'objeto', nome: 'Objeto', itens: [
      s('Transformar'), s('Organizar'), i('Trazer para a frente'), i('Enviar para trás'),
      '-', i('Agrupar', 'Ctrl+G'), i('Desagrupar', 'Ctrl+Shift+G'), i('Bloquear'), i('Desbloquear tudo'), i('Ocultar'), i('Mostrar tudo'),
      '-', i('Unir'), i('Subtrair'), i('Intersectar'), i('Excluir sobreposição'), i('Dividir'),
      '-', s('Caminho'), i('Converter em curvas'), i('Simplificar caminho'), i('Vetorizar bitmap…'), i('Expandir aparência'), s('Máscara de corte'), s('Mesclagem'),
      '-', s('Pranchetas'), i('Rasterizar…'),
    ] },
    { id: 'texto', nome: 'Texto', itens: [
      s('Fontes'), s('Fontes recentes'), s('Tamanho'), i('Glifos'),
      '-', i('Opções da área de texto…'), s('Texto no caminho'), i('Encadear texto'),
      '-', i('Criar contornos'), i('Localizar fonte…'), s('Maiúsculas e minúsculas'),
      '-', i('Mostrar caracteres ocultos'), s('Orientação do texto'),
    ] },
    { id: 'selecionar', nome: 'Selecionar', itens: [
      i('Tudo', 'Ctrl+A'), i('Tudo na prancha ativa'), i('Desmarcar'), i('Selecionar novamente'), i('Inverter'),
      '-', i('Próximo objeto acima'), i('Próximo objeto abaixo'),
      '-', s('Mesmo'), s('Objeto'), '-', i('Salvar seleção…'), i('Editar seleção…'),
    ] },
    { id: 'efeito', nome: 'Efeito', itens: [
      i('Aplicar o último efeito'), i('Último efeito…'),
      '-', s('Distorcer e transformar'), s('Estilizar'), i('Sombra projetada…'), i('Brilho externo…'), i('Cantos arredondados…'),
      '-', s('Desfoque'), s('Pixelização'), s('Texturas'), i('Galeria de efeitos…'),
    ] },
    { id: 'exibir', nome: 'Exibir', itens: [
      { secao: 'Zoom' }, i('100%'), i('200%'), i('400%'), i('800%'), i('Ajustar prancha na janela'),
      '-', i('Ver em 64, 32 e 16 px'),
      '-', { secao: 'Simular visão' }, i('Normal'), i('Deuteranopia (verde e vermelho)'), i('Tons de cinza'),
      '-', i('Prova de impressão (CMYK)'), i('Modo de contorno'), i('Visualização de pixels'),
      '-', i('Réguas', 'Ctrl+R'), i('Mostrar grade'), i('Mostrar guias'), i('Bloquear guias'), i('Limpar guias'),
      i('Guias inteligentes'), i('Encaixar na grade'),
      '-', i('Tela inteira', 'F'),
    ] },
    { id: 'janela', nome: 'Janela', itens: [
      i('Propriedades'), i('Cores'), i('Camadas'), i('Pranchas'),
      '-', i('Alinhar'), i('Aparência'), i('Caractere'), i('Parágrafo'), i('Traço'), i('Gradiente'), i('Transparência'),
      i('Amostras'), i('Símbolos'), i('Bibliotecas'), i('Navegador'), i('Informações'),
      '-', s('Área de trabalho'), i('Organizar painéis'),
    ] },
    { id: 'plugins', nome: 'Plugins', itens: [
      i('Medidor de contraste'), '-', i('Gerenciar plugins…'), i('Procurar plugins…'), i('Plugins recentes'),
    ] },
    { id: 'ajuda', nome: 'Ajuda', itens: [
      i('Ajuda do editor de design', 'F1'), i('Tutoriais'), i('Atalhos de teclado'), i('Novidades'),
      '-', i('Informações do sistema…'), i('Sobre o editor de design'),
    ] },
  ],

  foto: [
    { id: 'arquivo', nome: 'Arquivo', itens: [
      i('Novo…', 'Ctrl+N'), i('Abrir…', 'Ctrl+O'), s('Abrir recentes'), i('Abrir como camadas…'),
      '-', i('Fechar', 'Ctrl+W'), i('Salvar', 'Ctrl+S'), i('Salvar como…', 'Shift+Ctrl+S'), i('Reverter'),
      '-', i('Exportar como…', 'Ctrl+Shift+E'), i('Exportação rápida como PNG'), s('Exportar'),
      '-', i('Colocar incorporado…'), i('Colocar vinculado…'), s('Automatizar'), s('Scripts'),
      '-', i('Informações do arquivo…'), i('Imprimir…', 'Ctrl+P'), '-', i('Sair', 'Ctrl+Q'),
    ] },
    { id: 'editar', nome: 'Editar', itens: [
      i('Desfazer', 'Ctrl+Z'), i('Refazer', 'Ctrl+Y'), i('Atenuar…'),
      '-', i('Recortar', 'Ctrl+X'), i('Copiar', 'Ctrl+C'), i('Copiar mesclado'), i('Colar', 'Ctrl+V'), s('Colar especial'),
      i('Excluir', 'Del'),
      '-', i('Preencher…'), i('Traçar…'), i('Preenchimento sensível ao conteúdo…'),
      '-', i('Transformação livre'), s('Transformar'), i('Alinhar camadas automaticamente…'),
      '-', i('Definir predefinição de pincel…'), i('Definir padrão…'),
      '-', i('Configurações de cor…'), i('Atalhos de teclado…'), s('Preferências'),
    ] },
    { id: 'imagem', nome: 'Imagem', itens: [
      s('Modo'), s('Ajustes'),
      '-', i('Tom automático'), i('Contraste automático'), i('Cor automática'),
      '-', i('Tamanho da imagem…', 'Alt+Ctrl+I'), i('Tamanho da tela…'), s('Rotação da imagem'), i('Cortar'), i('Aparar…'),
      '-', i('Duplicar…'), i('Aplicar imagem…'), i('Calcular…'),
    ] },
    { id: 'camada', nome: 'Camada', itens: [
      s('Nova'), i('Duplicar camada'), i('Excluir camada'),
      '-', s('Estilo de camada'), s('Nova camada de preenchimento'), s('Nova camada de ajuste'),
      '-', i('Adicionar máscara'), s('Máscara de vetor'), i('Criar máscara de corte'),
      '-', s('Objetos inteligentes'), i('Rasterizar'),
      '-', s('Organizar'), s('Alinhar'), '-', i('Mesclar para baixo'), i('Mesclar visíveis'), i('Achatar imagem'),
    ] },
    { id: 'texto', nome: 'Texto', itens: [
      s('Painéis'), s('Suavização'), s('Orientação'),
      '-', i('Criar texto 3D'), i('Criar demarcador de trabalho'), i('Converter em forma'), i('Rasterizar camada de texto'),
      '-', i('Distorcer texto…'), i('Corresponder fonte…'), s('Tamanho da visualização da fonte'),
      '-', i('Colar texto de exemplo'),
    ] },
    { id: 'selecao', nome: 'Selecionar', itens: [
      i('Tudo', 'Ctrl+A'), i('Desmarcar', 'Ctrl+D'), i('Selecionar novamente'), i('Inverter seleção', 'Shift+Ctrl+I'),
      '-', i('Todas as camadas'), i('Encontrar camadas'),
      '-', i('Intervalo de cores…'), i('Assunto'), i('Céu'), i('Selecionar e mascarar…'),
      '-', s('Modificar'), i('Aumentar'), i('Semelhante'), i('Transformar seleção'),
      '-', i('Carregar seleção…'), i('Salvar seleção…'),
    ] },
    { id: 'filtro', nome: 'Filtro', itens: [
      i('Último filtro'), i('Converter para filtros inteligentes'),
      '-', i('Galeria de filtros…'), i('Filtro grande-angular adaptável…'), i('Filtro Camera Raw…'), i('Correção de lente…'), i('Dissolver…'),
      '-', s('Desfoque'), s('Galeria de desfoque'), s('Distorção'), s('Ruído'), s('Pixelização'), s('Renderização'), s('Nitidez'), s('Estilização'), s('Outro'),
    ] },
    { id: 'exibir', nome: 'Exibir', itens: [
      s('Prova'), i('Cores de prova'), i('Aviso de gama'),
      '-', i('Ajustar à tela'), { secao: 'Zoom' }, i('25%'), i('50%'), i('100%'), i('200%'), i('400%'), i('800%'), i('1600%'),
      '-', i('Antes e depois'),
      '-', i('Extras'), s('Mostrar'), i('Réguas'),
      '-', i('Encaixar'), s('Encaixar em'), i('Bloquear guias'), i('Limpar guias'), i('Nova guia…'),
    ] },
    { id: 'janela', nome: 'Janela', itens: [
      i('Ajustes'), i('Camadas'), i('Histograma'), i('Info'),
      '-', i('Ações'), i('Amostras'), i('Canais'), i('Caractere'), i('Cor'), i('Configurações de pincel'), i('Demarcadores'),
      i('Histórico'), i('Navegador'), i('Parágrafo'), i('Pincéis'), i('Propriedades'),
      '-', s('Área de trabalho'), s('Organizar'),
    ] },
    { id: 'ajuda', nome: 'Ajuda', itens: [
      i('Ajuda do editor de foto', 'F1'), i('Tutoriais'), i('Atalhos de teclado'), i('Novidades'),
      '-', i('Informações do sistema…'), i('Sobre o editor de foto'),
    ] },
  ],

  diagramacao: [
    { id: 'arquivo', nome: 'Arquivo', itens: [
      s('Novo'), i('Abrir…', 'Ctrl+O'), s('Abrir recentes'),
      '-', i('Fechar', 'Ctrl+W'), i('Salvar', 'Ctrl+S'), i('Salvar como…', 'Shift+Ctrl+S'), i('Salvar uma cópia…'), i('Reverter'),
      '-', i('Inserir…'), i('Importar XML…'),
      '-', s('Predefinições de PDF'), i('Exportar…'), i('Exportar PDF…'),
      '-', i('Configurar documento…'), i('Ajustar layout…'),
      '-', s('Comprovação'), i('Empacotar…'), i('Informações do arquivo…'),
      '-', i('Imprimir…', 'Ctrl+P'), '-', i('Sair', 'Ctrl+Q'),
    ] },
    { id: 'editar', nome: 'Editar', itens: [
      i('Desfazer', 'Ctrl+Z'), i('Refazer', 'Ctrl+Y'),
      '-', i('Recortar', 'Ctrl+X'), i('Copiar', 'Ctrl+C'), i('Colar', 'Ctrl+V'), i('Colar sem formatação'), i('Colar no lugar'),
      i('Excluir', 'Del'),
      '-', i('Duplicar'), i('Etapa e repetição…'),
      '-', i('Selecionar tudo'), i('Desmarcar tudo'),
      '-', i('Localizar/Alterar…'), s('Verificar ortografia'), i('Editar no editor de matérias'),
      '-', s('Configurações de transparência'), i('Atalhos de teclado…'), s('Preferências'),
    ] },
    { id: 'layout', nome: 'Layout', itens: [
      s('Páginas'), i('Margens e colunas…'), i('Guias de régua…'), i('Criar guias…'), i('Grade de layout…'),
      '-', i('Primeira página'), i('Página anterior'), i('Próxima página'), i('Última página'),
      '-', i('Numeração e opções de seção…'), i('Sumário…'), i('Estilos de sumário…'),
    ] },
    { id: 'texto', nome: 'Texto', itens: [
      s('Fonte'), s('Tamanho'),
      '-', i('Caractere'), i('Parágrafo'), i('Tabulações'), i('Glifos'),
      '-', i('Editar matéria…'), i('Estilos de parágrafo'), i('Estilos de caractere'),
      '-', i('Criar contornos'), i('Localizar fonte…'), s('Alterar maiúsculas/minúsculas'),
      '-', s('Inserir caractere especial'), s('Inserir espaço em branco'), s('Inserir caractere de quebra'),
      i('Preencher com texto de espaço reservado'), i('Mostrar caracteres ocultos'),
    ] },
    { id: 'objeto', nome: 'Objeto', itens: [
      s('Transformar'), s('Organizar'), s('Selecionar'),
      '-', i('Agrupar'), i('Desagrupar'), i('Bloquear'), i('Desbloquear tudo na página'), i('Ocultar'),
      '-', i('Opções de quadro de texto…'), s('Ajuste'), s('Tipo de conteúdo'),
      '-', s('Efeitos'), i('Opções de canto…'), i('Opções de objeto…'), s('Demarcadores'),
    ] },
    { id: 'tabela', nome: 'Tabela', itens: [
      i('Criar tabela…'), i('Converter texto em tabela…'), i('Converter tabela em texto…'),
      '-', s('Opções de tabela'), s('Opções de célula'),
      '-', s('Inserir'), s('Excluir'), s('Selecionar'), i('Mesclar células'), i('Dividir célula'),
    ] },
    { id: 'paginas', nome: 'Páginas', itens: [
      i('Inserir páginas…'), i('Mover páginas…'), i('Duplicar página'), i('Excluir página'),
      '-', i('Página-mestre A…'), i('Aplicar página-mestre a páginas…'), i('Nova página-mestre…'),
    ] },
    { id: 'exibir', nome: 'Exibir', itens: [
      i('Prova de cores (CMYK)'), s('Configuração de prova'),
      '-', i('Ajustar página na janela'), i('Ajustar spread na janela'), i('Tamanho real'),
      '-', s('Modo de tela'), s('Desempenho de exibição'),
      '-', i('Réguas', 'Ctrl+R'), i('Mostrar guias'), i('Mostrar bordas do quadro'), i('Mostrar encadeamentos de texto'),
      s('Grades e guias'), i('Encaixar nas guias'),
    ] },
    { id: 'janela', nome: 'Janela', itens: [
      i('Páginas'), i('Propriedades'), i('Amostras'),
      '-', i('Camadas'), i('Links'), i('Cor'), i('Traçado'), i('Envolver texto'), s('Estilos'), s('Texto e tabelas'),
      s('Saída'), i('Comprovação'), i('Navegador'),
      '-', s('Área de trabalho'), s('Organizar'),
    ] },
    { id: 'ajuda', nome: 'Ajuda', itens: [
      i('Ajuda do diagramador', 'F1'), i('Tutoriais'), i('Atalhos de teclado'), i('Novidades'),
      '-', i('Informações do sistema…'), i('Sobre o diagramador'),
    ] },
  ],

  animacao: [
    { id: 'arquivo', nome: 'Arquivo', itens: [
      i('Novo…', 'Ctrl+N'), i('Abrir…', 'Ctrl+O'), s('Abrir recentes'),
      '-', i('Fechar', 'Ctrl+W'), i('Salvar', 'Ctrl+S'), i('Salvar como…', 'Shift+Ctrl+S'), i('Reverter'),
      '-', s('Importar'), i('Exportar GIF animado…'), i('Exportar vídeo…'), i('Exportar sequência de imagens…'),
      '-', i('Configurações de publicação…'), i('Configurações do documento…'),
      '-', i('Imprimir…', 'Ctrl+P'), '-', i('Sair', 'Ctrl+Q'),
    ] },
    { id: 'editar', nome: 'Editar', itens: [
      i('Desfazer', 'Ctrl+Z'), i('Refazer', 'Ctrl+Y'),
      '-', i('Recortar', 'Ctrl+X'), i('Copiar', 'Ctrl+C'), i('Colar', 'Ctrl+V'), i('Colar no lugar'), i('Limpar o quadro'),
      '-', i('Selecionar tudo', 'Ctrl+A'), i('Desmarcar tudo'),
      '-', s('Linha do tempo'), i('Editar símbolos'),
      '-', i('Atalhos de teclado…'), s('Preferências'),
    ] },
    { id: 'exibir', nome: 'Exibir', itens: [
      i('Ampliar'), i('Reduzir'), s('Ampliação'), i('Ajustar à janela'),
      '-', i('Casca de cebola'), s('Opções da casca de cebola'),
      '-', i('Réguas'), s('Grade'), s('Guias'), i('Encaixar'),
      '-', i('Mostrar a área fora do palco'),
    ] },
    { id: 'inserir', nome: 'Inserir', itens: [
      i('Novo símbolo…'), s('Linha do tempo'),
      '-', i('Interpolação de movimento'), i('Interpolação de forma'), i('Interpolação clássica'),
      '-', i('Camada'), i('Pasta de camadas'), i('Camada de som'), i('Câmera'),
    ] },
    { id: 'quadro', nome: 'Quadro', itens: [
      i('Novo quadro em branco'), i('Duplicar quadro'), i('Excluir quadro'),
      '-', i('Mover o quadro para a esquerda'), i('Mover o quadro para a direita'),
      '-', i('Primeiro quadro', 'Home'), i('Quadro anterior', ','), i('Próximo quadro', '.'), i('Último quadro', 'End'),
      '-', i('Inverter a ordem dos quadros'), i('Converter em quadro-chave'),
    ] },
    { id: 'modificar', nome: 'Modificar', itens: [
      i('Converter em símbolo…'), i('Separar'), s('Bitmap'), s('Forma'),
      '-', s('Transformar'), s('Organizar'), s('Alinhar'), i('Agrupar', 'Ctrl+G'), i('Desagrupar', 'Shift+Ctrl+G'),
      '-', s('Linha do tempo'), i('Documento…'),
    ] },
    { id: 'controlar', nome: 'Controlar', itens: [
      i('Reproduzir', 'Enter'), i('Voltar ao início'), i('Ir para o fim'),
      '-', i('Repetir a reprodução'), i('Reproduzir todas as cenas'),
      '-', i('Testar', 'Ctrl+Enter'), i('Testar a cena'), i('Silenciar os sons'),
    ] },
    { id: 'janela', nome: 'Janela', itens: [
      i('Linha do tempo'), i('Ferramentas'), i('Propriedades'), i('Biblioteca'),
      '-', i('Cor'), i('Amostras'), i('Camadas'), i('Câmera'), i('Editor de movimento'), i('Histórico'),
      '-', s('Área de trabalho'), s('Organizar'),
    ] },
    { id: 'ajuda', nome: 'Ajuda', itens: [
      i('Ajuda do animador', 'F1'), i('Tutoriais'), i('Atalhos de teclado'), i('Novidades'),
      '-', i('Informações do sistema…'), i('Sobre o animador'),
    ] },
  ],

  video: [
    { id: 'arquivo', nome: 'Arquivo', itens: [
      i('Novo projeto…', 'Ctrl+N'), i('Abrir projeto…', 'Ctrl+O'), s('Abrir recentes'),
      '-', i('Fechar o projeto', 'Ctrl+W'), i('Salvar', 'Ctrl+S'), i('Salvar como…', 'Shift+Ctrl+S'), i('Reverter'),
      '-', i('Importar mídia…', 'Ctrl+I'), i('Vincular mídia…'), i('Tornar off-line'),
      '-', i('Exportar vídeo…', 'Ctrl+M'), i('Exportar o quadro…'), i('Exportar só o áudio…'),
      '-', i('Configurações do projeto…'), '-', i('Sair', 'Ctrl+Q'),
    ] },
    { id: 'editar', nome: 'Editar', itens: [
      i('Desfazer', 'Ctrl+Z'), i('Refazer', 'Ctrl+Y'),
      '-', i('Recortar', 'Ctrl+X'), i('Copiar', 'Ctrl+C'), i('Colar', 'Ctrl+V'), i('Colar atributos…'),
      i('Excluir', 'Delete'), i('Excluir em cascata', 'Shift+Delete'), i('Duplicar'),
      '-', i('Selecionar tudo', 'Ctrl+A'), i('Desmarcar tudo'),
      '-', i('Atalhos de teclado…'), s('Preferências'),
    ] },
    { id: 'clipe', nome: 'Clipe', itens: [
      i('Propriedades…'), i('Velocidade e duração…', 'Ctrl+R'),
      '-', i('Silenciar o áudio'), i('Ganho de áudio…'),
      '-', i('Ajustar ao quadro'), i('Preencher o quadro'),
      '-', i('Mover a cena para a esquerda'), i('Mover a cena para a direita'),
      '-', i('Ativar'), i('Vincular'), i('Agrupar', 'Ctrl+G'), i('Desagrupar', 'Shift+Ctrl+G'), i('Aninhar…'),
    ] },
    { id: 'sequencia', nome: 'Sequência', itens: [
      i('Configurações da sequência…'), i('Renderizar a pré-visualização'),
      '-', i('Dividir no indicador', 'Ctrl+K'), i('Aplicar a transição padrão', 'Ctrl+D'), i('Remover a transição'),
      '-', i('Reproduzir', 'Espaço'), i('Ir para o início', 'Home'), i('Ir para o fim', 'End'),
      i('Quadro anterior', '←'), i('Próximo quadro', '→'),
      '-', i('Ampliar a linha do tempo', '='), i('Reduzir a linha do tempo', '-'), i('Ajustar a linha do tempo à janela'),
      '-', i('Adicionar faixa…'), i('Excluir faixa…'),
    ] },
    { id: 'marcadores', nome: 'Marcadores', itens: [
      i('Marcar entrada', 'I'), i('Marcar saída', 'O'), i('Marcar o clipe', 'X'),
      '-', i('Ir para a entrada', 'Shift+I'), i('Ir para a saída', 'Shift+O'), i('Limpar entrada e saída'),
      '-', i('Adicionar marcador', 'M'), i('Ir para o próximo marcador'), i('Limpar os marcadores'),
    ] },
    { id: 'titulos', nome: 'Gráficos e títulos', itens: [
      i('Novo letreiro', 'Ctrl+T'), i('Novo letreiro no fim'),
      '-', s('Modelos de letreiro'), s('Letreiro animado'), s('Alinhar'), s('Organizar'),
      '-', i('Substituir fontes no projeto…'), i('Instalar fontes…'),
    ] },
    { id: 'exibir', nome: 'Exibir', itens: [
      i('Tela cheia no monitor'), s('Qualidade da reprodução'),
      '-', i('Áreas de segurança'), i('Encaixar na linha do tempo', 'S'),
      '-', i('Formas de onda do áudio'), i('Miniaturas na linha do tempo'),
    ] },
    { id: 'janela', nome: 'Janela', itens: [
      s('Área de trabalho'),
      '-', i('Mídia do projeto'), i('Monitor'), i('Linha do tempo'), i('Propriedades'),
      i('Efeitos'), i('Transições'), i('Medidores de áudio'), i('Histórico'), i('Ferramentas'),
    ] },
    { id: 'ajuda', nome: 'Ajuda', itens: [
      i('Ajuda do editor de vídeo', 'F1'), i('Tutoriais'), i('Atalhos de teclado'), i('Novidades'),
      '-', i('Informações do sistema…'), i('Sobre o editor de vídeo'),
    ] },
  ],
};

/**
 * As ferramentas que a coluna mostra, na ordem do programa e em grupos.
 *
 * Só o nome: o ícone é da tela, em `suiteDeCriacao.tsx`. A janela marca quais
 * agem passando o comando de cada uma pelo mesmo rótulo — as outras avisam,
 * como os itens de menu.
 */
export const FERRAMENTAS_DE_CRIACAO: Record<ProgramaDeCriacao, string[][]> = {
  design: [
    ['Selecionar (V)', 'Editar nós (A)', 'Prancheta (Shift+O)'],
    ['Caneta (P)', 'Curvatura (Shift+~)', 'Lápis (N)'],
    ['Texto (T)', 'Texto no caminho'],
    ['Linha (\\)', 'Retângulo (R)', 'Elipse (E)', 'Triângulo', 'Polígono', 'Estrela'],
    ['Pincel (B)', 'Borracha (Shift+E)', 'Tesoura (C)'],
    ['Girar', 'Refletir (O)', 'Escala (S)', 'Largura (Shift+W)'],
    ['Gradiente (G)', 'Conta-gotas (I)'],
    ['Mão (H)', 'Zoom (Z)'],
  ],
  foto: [
    ['Mover (V)', 'Prancheta'],
    ['Letreiro retangular (M)', 'Laço (L)'],
    ['Seleção rápida', 'Varinha (W)'],
    ['Recortar (C)', 'Fatia'],
    ['Conta-gotas (I)', 'Régua'],
    ['Pincel de recuperação para manchas (J)', 'Carimbo (S)'],
    ['Pincel (B)', 'Lápis'],
    ['Pincel de histórico (Y)', 'Borracha (E)'],
    ['Degradê (G)', 'Balde de tinta'],
    ['Desfoque', 'Subexposição (O)'],
    ['Caneta (P)', 'Texto horizontal (T)'],
    ['Seleção de demarcador (A)', 'Retângulo (U)'],
    ['Mão (H)', 'Zoom (Z)'],
  ],
  diagramacao: [
    ['Selecionar (V)', 'Seleção direta (A)'],
    ['Página (Shift+P)', 'Espaço (U)'],
    ['Quadro de texto (T)', 'Texto no caminho (Shift+T)'],
    ['Linha (\\)', 'Caneta (P)', 'Lápis (N)'],
    ['Quadro de imagem (F)', 'Retângulo (M)', 'Elipse (L)'],
    ['Tesoura (C)', 'Transformação livre (E)'],
    ['Gradiente (G)', 'Nota'],
    ['Conta-gotas (I)', 'Medida (K)'],
    ['Mão (H)', 'Zoom (Z)'],
  ],
  animacao: [
    ['Selecionar (V)', 'Subseleção (A)', 'Transformação livre (Q)', 'Laço (L)'],
    ['Caneta (P)', 'Texto (T)', 'Linha (N)', 'Retângulo (R)', 'Elipse (O)'],
    ['Lápis (Shift+Y)', 'Pincel (B)', 'Largura (U)'],
    ['Ossos (M)', 'Balde de tinta (K)', 'Conta-gotas (I)', 'Borracha (E)'],
    ['Câmera (C)', 'Girar o papel (Shift+H)', 'Mão (H)', 'Zoom (Z)'],
  ],
  video: [
    ['Seleção (V)', 'Seleção de faixa para a frente (A)', 'Seleção de faixa para trás (Shift+A)'],
    ['Edição em cascata (B)', 'Edição contínua (N)', 'Alongar a velocidade (R)', 'Remixar'],
    ['Lâmina (C)'],
    ['Deslizar (Y)', 'Escorregar (U)'],
    ['Caneta (P)', 'Retângulo', 'Elipse', 'Polígono'],
    ['Mão (H)', 'Zoom (Z)'],
    ['Texto (T)', 'Texto vertical'],
  ],
};

/* ── A junção dos menus e a régua ─────────────────────────────────────── */

/** O comando que a janela faz funcionar: casa com o item do programa pelo rótulo. */
export interface ComandoDoMenu {
  rotulo: string;
  acao: () => void;
  atalho?: string;
  /** Item de marcar: `true` e `false` desenham a marca; ausente, é item comum. */
  marcado?: boolean;
}

/** O que a janela põe num menu: comandos, divisórias e seções. */
export type EntradaDaJanela = ComandoDoMenu | '-' | { secao: string };

type Saida =
  | { tipo: 'comando'; c: ComandoDoMenu; atalho?: string; sub?: boolean }
  | { tipo: 'fora'; item: ItemDoMenu }
  | { tipo: 'divisoria' }
  | { tipo: 'secao'; rotulo: string };

const ehComando = (e: EntradaDaJanela): e is ComandoDoMenu => typeof e === 'object' && 'acao' in e;
const ehItem = (e: EntradaDoMenu): e is ItemDoMenu => typeof e === 'object' && 'rotulo' in e;

/**
 * Junta o menu do programa com os comandos da janela.
 *
 * O item do programa cujo rótulo bate com um comando vira o comando, no lugar
 * em que o programa o põe. O que a janela tem e o programa não lista — a
 * lista dos SVG para reabrir, que muda com a pasta — entra logo depois do
 * último comando que casou antes dele, ou no topo, para nada que a janela
 * oferece sumir do menu.
 */
export function juntarMenu(programa: EntradaDoMenu[], janela: EntradaDaJanela[]): Saida[] {
  const rotulos = new Set(programa.filter(ehItem).map(e => e.rotulo));
  const porRotulo = new Map<string, ComandoDoMenu>();
  const depois = new Map<string, EntradaDaJanela[]>();
  const topo: EntradaDaJanela[] = [];
  let ultimo: string | null = null;
  for (const e of janela) {
    if (ehComando(e) && rotulos.has(e.rotulo)) {
      porRotulo.set(e.rotulo, e);
      ultimo = e.rotulo;
      continue;
    }
    if (ultimo === null) topo.push(e);
    else depois.set(ultimo, [...(depois.get(ultimo) ?? []), e]);
  }

  const daJanela = (e: EntradaDaJanela): Saida =>
    e === '-' ? { tipo: 'divisoria' } : ehComando(e) ? { tipo: 'comando', c: e, atalho: e.atalho } : { tipo: 'secao', rotulo: e.secao };

  const saida: Saida[] = topo.map(daJanela);
  if (topo.length > 0) saida.push({ tipo: 'divisoria' });
  for (const e of programa) {
    if (e === '-') { saida.push({ tipo: 'divisoria' }); continue; }
    if (!ehItem(e)) { saida.push({ tipo: 'secao', rotulo: e.secao }); continue; }
    const c = porRotulo.get(e.rotulo);
    if (!c) { saida.push({ tipo: 'fora', item: e }); continue; }
    saida.push({ tipo: 'comando', c, atalho: c.atalho ?? e.atalho, sub: e.sub });
    for (const x of depois.get(e.rotulo) ?? []) saida.push(daJanela(x));
  }

  /* Duas divisórias seguidas, ou uma na ponta, desenham uma linha sobrando. */
  return saida.filter((x, k, todos) => x.tipo !== 'divisoria'
    || (k > 0 && k < todos.length - 1 && todos[k - 1].tipo !== 'divisoria'));
}

/** O passo das marcas grandes: o menor que deixa ao menos 48 pixels entre elas. */
export function passoDaRegua(escala: number): number {
  const passos = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  return passos.find(s => s * escala >= 48) ?? 1000;
}

