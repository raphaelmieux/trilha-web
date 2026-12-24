/*
  O módulo 5 da AP049 se chamava "Desenvolvimento ágil", que é o título do
  requisito 7 na folha oficial. Módulo e requisito nomeiam coisas diferentes
  — o percurso e a exigência —, e com os dois iguais o relatório e a tela da
  trilha diziam a mesma frase para duas coisas. O requisito fica com o nome que
  o documento lhe deu; o módulo passa a dizer o que ensina.

  O seed (20261223230100) já aplicou e não se edita; esta troca é idempotente.
*/

UPDATE modules
   SET title = 'As técnicas ágeis'
 WHERE code = 'AP049.5'
   AND specialty_id = (SELECT id FROM specialties WHERE code = 'AP049')
   AND title IS DISTINCT FROM 'As técnicas ágeis';
