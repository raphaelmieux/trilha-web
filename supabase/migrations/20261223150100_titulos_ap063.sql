/*
  Dois títulos de lição da AP063, como o currículo os escreve agora.

  O seed (20261223120000) os gravou com o nome inteiro das coisas: "A World
  Wide Web e os links que a costuram" e "Para que serve o Visual Studio Code, e
  para que serve o Figma". São nomes próprios, e mesmo assim a página ficava
  com a cara de rótulo de catálogo que `titulos.test.ts` existe para barrar:
  três palavras em maiúscula seguidas. A lição diz o nome inteiro no texto; o
  título fica com o curto.

  O aplicativo lê os títulos do currículo em TypeScript; estas linhas existem
  para que `lessons` não conte outra história a quem consulta o banco.
  Re-executável: são UPDATEs por código.
*/

DO $$
BEGIN
  UPDATE lessons SET title = 'A web e os links que a costuram' WHERE code = 'AP063.1-L1';
  UPDATE lessons SET title = 'Para que serve o VS Code, e para que serve o Figma' WHERE code = 'AP063.3-L1';
END $$;
