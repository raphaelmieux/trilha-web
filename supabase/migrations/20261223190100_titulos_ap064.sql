/*
  Um título de lição da AP064, como o currículo o escreve agora.

  O seed (20261223120100) gravou o laboratório do módulo 6 como "O site
  dinâmico do clube". O laboratório de trilha começa com o gesto que se faz
  nele — é o que `titulos.test.ts` cobra —, e ele passou a se chamar
  "Construindo o site do clube com cadastro e contato".

  O aplicativo lê os títulos do currículo em TypeScript; esta linha existe
  para que `lessons` não conte outra história a quem consulta o banco.
  Re-executável: é um UPDATE por código.
*/

DO $$
BEGIN
  UPDATE lessons SET title = 'Construindo o site do clube com cadastro e contato' WHERE code = 'AP064.6-L2';
END $$;
