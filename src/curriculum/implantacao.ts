/*
 * A vereda CC-IE003 Projeto de Implantação.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * Da CC-IE002, onde o almoxarifado da CC006 foi numa imagem, ganhou um banco
 * ao lado e passou a ser conferido a cada push. Aqui ele sai do computador de
 * casa: vai para um servidor público, com o banco num contêiner próprio, as
 * senhas fora do repositório, um nome do clube, o cadeado do HTTPS, uma
 * esteira que publica sozinha, um log que se lê, uma cópia que roda de
 * madrugada e um manual que devolve tudo quando o servidor some.
 *
 * ── O projeto é um só ────────────────────────────────────────────────────
 * O dono da plataforma decidiu: o que se implanta é o almoxarifado, num
 * servidor simulado, com o Caddy pedindo o certificado. Os laboratórios abrem
 * o mesmo mundo (`LaboratorioDeImplantacao`), e cada lição parte de onde a
 * anterior o deixou. O plano e a apresentação são caderno.
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DA_IMPLANTACAO } from './questoesDaImplantacao';
import type { LicaoDaImplantacao } from '../labs/metasDaCcIe003';

/*
  As tarefas de cada laboratório, escritas aqui, e não calculadas das metas. As
  metas importam os motores das linguagens, e o registro das veredas é lido por
  toda tela, a de entrar inclusive: calculadas, elas traziam megabytes de
  simulador para o pacote de entrada. A trava de `tarefasDosProjetos.test.ts`
  compara cada lista com o que as metas dão, e reprova a que divergir.
*/
export const TAREFAS_DAS_LICOES: Record<LicaoDaImplantacao, string[]> = {
  proposta: ['projeto', 'decisoes', 'publico', 'aprovado-antes'],
  servidor: ['chave', 'entrou', 'clonou', 'env', 'no-ar', 'de-fora'],
  segredos: ['fora-do-repo', 'exemplo', 'senha-nova'],
  dominio: ['registro', 'porta-fechada', 'certificado-guardado', 'https'],
  esteira: ['chave-da-esteira', 'verifica-antes', 'publicou-sozinha'],
  log: ['achou', 'consertado', 'pela-esteira'],
  backup: ['script', 'agendada', 'fora-do-servidor'],
  recuperacao: ['manual', 'restaurado', 'esteira-de-volta', 'no-tempo'],
  apresentacao: ['cabe-em-quinze', 'derruba-de-verdade', 'ordem-da-restauracao'],
};

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'proposta',
    topicos: [
      {
        id: 'plano-antes',
        titulo: 'O plano vem antes do servidor',
        resumo: 'Decidir no papel o que custa caro mudar depois.',
        explicacao: [
          'O requisito 2 pede um **plano de implantação** aprovado antes de começar. Ele diz que projeto vai para o ar, onde ele roda, onde ficam o banco e as senhas, por que endereço o clube o acha, como as mudanças chegam lá e onde fica a cópia dos dados.',
          'Mudar uma decisão no papel custa uma frase. Mudar depois que o servidor existe custa refazer o servidor, e às vezes perder o que já estava nele.',
          'O projeto desta vereda é o **almoxarifado** do clube, que você escreveu na CC006 e empacotou com o banco na CC-IE002.',
        ],
        atencao: 'Começar a implantar antes da aprovação é o que o requisito proíbe, com todas as letras.',
        marcas: ['plano', 'aprovação', 'almoxarifado'],
      },
      {
        id: 'as-decisoes',
        titulo: 'Sete decisões',
        resumo: 'Cada uma tem uma opção que parece mais rápida.',
        explicacao: [
          'O serviço roda num **servidor alugado**, com endereço público: o computador do clube não tem endereço que se ache de fora, e desliga quando falta luz.',
          'O **banco** fica num contêiner próprio, com um **volume** para os dados. No mesmo contêiner do aplicativo, ele morreria a cada atualização. Sem volume, o primeiro `docker compose down` apagaria o almoxarifado inteiro.',
          'As **senhas** ficam num `.env` que só existe no servidor. O **endereço** é um nome do domínio do clube, e não o IP. O **HTTPS** vem do Caddy. As mudanças chegam por uma **esteira**. E a **cópia** do banco sai do servidor toda noite.',
        ],
        marcas: ['servidor', 'volume', '.env', 'domínio', 'esteira', 'cópia'],
      },
      {
        id: 'para-quem',
        titulo: 'Para quem o serviço fica no ar',
        resumo: 'O plano diz quem usa, e o que muda para essas pessoas.',
        explicacao: [
          'Um serviço no ar é para alguém. O plano diz quem: os conselheiros que conferem o material no sábado, a secretaria que registra o que entrou.',
          'E o que muda para eles. "Ninguém precisa ligar para a secretaria para saber quantas lonas sobraram" é o tipo de frase que justifica pagar um servidor.',
          'É também o que decide o que fazer quando ele cai: quem fica sem o serviço, e quanto tempo dá para esperar.',
        ],
        marcas: ['público', 'serviço'],
      },
    ],
  },
  {
    id: 'servidor',
    topicos: [
      {
        id: 'servidor-alugado',
        titulo: 'Um servidor que só a sua chave abre',
        resumo: 'O provedor, a chave pública e o primeiro ssh.',
        explicacao: [
          'Um **provedor** aluga computadores ligados o tempo todo, com endereço público. Na hora de criar, ele pede a sua **chave pública** — o arquivo `.pub` que o `ssh-keygen` fez —, e só quem tem a chave privada do par entra.',
          'A chave privada nunca sai do seu computador. O painel que pede a chave quer a pública; colar a privada ali é entregá-la.',
          'Na primeira vez, o `ssh` pergunta se você confia na **impressão** do servidor. Responder `yes` guarda essa impressão no `known_hosts`, e da próxima vez o ssh confere se quem responde é o mesmo servidor.',
        ],
        atencao: 'Se o ssh avisar que a identificação do servidor mudou, pare e descubra por quê. Às vezes é o servidor que foi refeito; às vezes é alguém no meio do caminho.',
        marcas: ['provedor', 'chave pública', 'ssh', 'known_hosts'],
      },
      {
        id: 'o-codigo-no-servidor',
        titulo: 'O código chega pelo git',
        resumo: 'git clone, e não uma cópia da pasta.',
        explicacao: [
          'No servidor, o código vem do GitHub com `git clone`. Assim ele tem a história, e a próxima mudança chega com um `git pull`.',
          'Copiar a pasta de casa com `scp -r` leva os arquivos, e não leva o `.git`: o servidor fica com uma cópia que não sabe de onde veio, e não tem como se atualizar.',
          'O que **não** está no repositório não chega pelo clone: o `.env`. Ele se escreve no servidor, com uma senha só dele.',
        ],
        marcas: ['git clone', 'git pull', 'scp'],
      },
      {
        id: 'no-ar',
        titulo: 'O aplicativo e o banco, cada um no seu contêiner',
        resumo: 'docker compose up, e o teste de fora.',
        explicacao: [
          'O `compose.yaml` da CC-IE002 sobe o aplicativo e o banco, cada um no seu contêiner, numa rede só deles. O banco guarda os dados num volume nomeado.',
          '`docker compose up -d` sobe os dois e devolve o terminal. `docker compose ps` diz se estão de pé.',
          'Estar de pé no servidor não é estar no ar. O teste é de fora: do computador de casa, `curl` no endereço do servidor. Se a resposta só sai de dentro, alguém está ouvindo no lugar errado.',
        ],
        marcas: ['docker compose', 'volume', 'curl'],
      },
    ],
  },
  {
    id: 'segredos',
    topicos: [
      {
        id: 'env-fora',
        titulo: 'O .env fica fora do repositório',
        resumo: 'O .gitignore e o que ele não desfaz.',
        explicacao: [
          'O `.env` guarda a senha do banco. Ele não vai para o repositório: o `.gitignore` o esconde do `git add .`.',
          'O `.gitignore` não tira o que **já** está num commit. Se o `.env` entrou um dia, `git rm --cached .env` o tira do próximo commit, e ele continua em todos os de antes.',
          'Por isso o conserto de uma senha que vazou não é apagar o arquivo: é **trocar a senha**. A antiga está na história, e quem clonou antes a tem.',
        ],
        atencao: 'Tirar o .env do main não tira a senha do repositório. Ela continua nos commits antigos, para sempre.',
        marcas: ['.env', '.gitignore', 'git rm --cached'],
      },
      {
        id: 'exemplo',
        titulo: 'O .env.example',
        resumo: 'O que vai para o repositório no lugar do .env.',
        explicacao: [
          'Quem clona o projeto precisa saber que variáveis escrever. O `.env.example` traz os nomes, com valores que não são de verdade: `SENHA_DO_BANCO=troque-esta-senha`.',
          'Ele vai para o repositório. O `.env` de verdade, não.',
          'No servidor, copia-se o exemplo para `.env` e troca-se cada valor por um que só aquele servidor conhece.',
        ],
        marcas: ['.env.example'],
      },
      {
        id: 'trocar-a-senha',
        titulo: 'Trocar a senha de um banco que já existe',
        resumo: 'O .env só vale na primeira vez.',
        explicacao: [
          'O Postgres lê a senha — o `SENHA_DO_BANCO` do `.env`, que o compose passa como `POSTGRES_PASSWORD` — **uma vez**, quando cria o banco. Com o volume já cheio, ele ignora a variável: trocar no `.env` e subir de novo não muda nada no banco, e o aplicativo, com a senha nova, não entra mais.',
          'A senha do banco se troca **dentro** dele: `ALTER USER clube PASSWORD \'...\'` pelo `psql`. Depois, a mesma senha no `.env`, e o aplicativo sobe de novo.',
          '`docker compose down -v` "resolve" apagando o volume. O banco nasce com a senha nova e sem o material do clube.',
        ],
        marcas: ['ALTER USER', 'psql', 'down -v'],
      },
    ],
  },
  {
    id: 'dominio',
    topicos: [
      {
        id: 'registro-a',
        titulo: 'Um nome que aponta para o servidor',
        resumo: 'O registro A no painel do domínio.',
        explicacao: [
          'O clube tem um **domínio**, `pioneiros.example`. No painel dele, um **registro A** diz que `almoxarifado.pioneiros.example` é o endereço `203.0.113.10`.',
          'O nome é o que se escreve no celular, e o que fica igual quando o servidor muda: refazer o servidor dá outro IP, e basta mudar o registro.',
          'Sem registro, o navegador diz que o nome não existe. É a primeira coisa a conferir quando "o site sumiu".',
        ],
        marcas: ['domínio', 'registro A', 'DNS'],
      },
      {
        id: 'caddy',
        titulo: 'O Caddy na frente',
        resumo: 'O certificado pedido sozinho, e a porta 8000 fechada.',
        explicacao: [
          'O **Caddy** recebe os pedidos nas portas 80 e 443 e os repassa ao almoxarifado. Ao subir, ele pede ao **Let\'s Encrypt** um certificado para o nome que está no `Caddyfile`, e o renova sozinho.',
          'Para o Let\'s Encrypt emitir, o nome precisa apontar para o servidor e a porta 80 precisa responder: é assim que ele confere que o servidor é mesmo dono do nome.',
          'Com o Caddy na frente, a porta 8000 do aplicativo fecha para fora: `127.0.0.1:8000:8000` só se alcança da própria máquina. Deixar `8000:8000` abre o almoxarifado em HTTP puro, ao lado do site com cadeado.',
        ],
        marcas: ['Caddy', 'Let\'s Encrypt', 'Caddyfile', '127.0.0.1'],
      },
      {
        id: 'volume-do-certificado',
        titulo: 'O certificado mora num volume',
        resumo: 'Senão ele é pedido de novo a cada contêiner.',
        explicacao: [
          'O Caddy guarda o certificado em `/data`. Sem um volume ali, cada contêiner novo do Caddy pede outro.',
          'O Let\'s Encrypt emite no máximo **cinco** certificados por semana para o mesmo nome. O sexto é recusado, e o site fica sem cadeado até a semana passar — sem nada na tela dizendo por quê, só no log do Caddy.',
          'Um volume nomeado em `/data` resolve: o certificado sobrevive a recriar o contêiner.',
        ],
        marcas: ['/data', 'volume', 'limite'],
      },
    ],
  },
  {
    id: 'esteira',
    topicos: [
      {
        id: 'chave-da-esteira',
        titulo: 'Uma chave só da esteira',
        resumo: 'Num segredo do GitHub, e não no repositório.',
        explicacao: [
          'A esteira entra no servidor pelo ssh, como você. Ela ganha **uma chave só dela**: se um dia vazar, apaga-se essa, e a sua continua valendo.',
          'A chave privada vai para os **segredos** do GitHub, e o fluxo a lê como `${{ secrets.CHAVE_DO_SERVIDOR }}`. No log da execução, o segredo aparece como `***`.',
          'No runner, a chave se escreve num arquivo e precisa de `chmod 600`: o ssh ignora a chave privada que outros podem ler. E o runner não tem `known_hosts`: o `ssh-keyscan` guarda a impressão do servidor antes do primeiro ssh.',
        ],
        marcas: ['segredo', 'secrets', 'chmod 600', 'ssh-keyscan'],
      },
      {
        id: 'verifica-antes',
        titulo: 'Verificar antes de publicar',
        resumo: 'Dois trabalhos, e o needs entre eles.',
        explicacao: [
          'O requisito 4 pede uma esteira que **verifica e publica** a cada push no main. São dois trabalhos: um constrói a imagem e confere o programa dentro dela; o outro entra no servidor e atualiza.',
          '`needs: verificar` faz o segundo esperar o primeiro. Se a verificação falha, a publicação é pulada, e o que está no ar continua sendo a versão que funcionava.',
          'Sem o `needs`, os dois correm juntos, e o código quebrado chega ao servidor antes de alguém saber que ele quebrou.',
        ],
        marcas: ['needs', 'verificar', 'publicar'],
      },
      {
        id: 'publicou-sozinha',
        titulo: 'O push que chega sozinho',
        resumo: 'git pull e docker compose up, pela esteira.',
        explicacao: [
          'O passo de publicar entra no servidor e faz o que você faria: `git pull` e `docker compose up -d --build --wait`. O compose recria só o que mudou, e o `--wait` espera os contêineres ficarem saudáveis antes de dar a publicação por feita.',
          'Depois de configurada, ninguém entra no servidor para publicar. O push no main é a publicação.',
          'Conferir é olhar a execução no GitHub, verde, e o site com a mudança.',
        ],
        marcas: ['push', 'publicação automática'],
      },
    ],
  },
  {
    id: 'log',
    topicos: [
      {
        id: 'ler-o-log',
        titulo: 'O log do aplicativo',
        resumo: 'docker compose logs, e o que procurar nele.',
        explicacao: [
          'O que o aplicativo escreve vai para o **log** do contêiner. `docker compose logs web` mostra; `--tail 50` mostra as últimas cinquenta linhas.',
          'Quem usa o serviço vê pouco: uma página em branco, uma resposta vazia. O porquê está no log, com o **traceback** do erro e a linha do código.',
          'Erro de produção é o que acontece com o uso de verdade, e não no teste: um dado que ninguém digitou em casa.',
        ],
        marcas: ['docker compose logs', 'traceback'],
      },
      {
        id: 'o-erro-de-verdade',
        titulo: 'O código de barras na quantidade',
        resumo: 'Integer out of range.',
        explicacao: [
          'O almoxarifado só confere que a quantidade é feita de dígitos. Alguém leu o código de barras da caixa, `7891000315507`, no campo errado — e são todos dígitos.',
          'O Postgres guarda a quantidade como `integer`, que vai até pouco mais de dois bilhões, e recusa: **integer out of range**. Ninguém apanha o erro, e o visitante recebe uma resposta vazia.',
          'O conserto é recusar antes de chegar ao banco, dizendo a quem digitou o que está errado: uma quantidade de material não passa de alguns milhares.',
        ],
        marcas: ['integer out of range', 'validação'],
      },
      {
        id: 'pelo-caminho-de-sempre',
        titulo: 'O conserto vai pela esteira',
        resumo: 'E não editando no servidor.',
        explicacao: [
          'Consertar direto no servidor resolve hoje e some no próximo push: a esteira traz o código do main, e o main não tem o conserto.',
          'O caminho é o de sempre: conserto em casa, teste, commit, push, e a esteira publica.',
          'Depois, o mesmo código de barras no campo da quantidade volta com uma mensagem, e o log fica limpo.',
        ],
        marcas: ['conserto', 'esteira'],
      },
    ],
  },
  {
    id: 'backup',
    topicos: [
      {
        id: 'pg-dump',
        titulo: 'A cópia do banco',
        resumo: 'pg_dump, com a data no nome.',
        explicacao: [
          'O volume guarda o banco, mas mora no servidor: se o servidor some, o volume some junto. A cópia é um arquivo de texto com tudo o que o banco tem, feito pelo `pg_dump`.',
          '`docker compose exec -T banco pg_dump -U clube almoxarifado > backups/almoxarifado-$(date +%F).sql` — a data no nome deixa uma cópia por dia, em vez de uma escrevendo por cima da outra.',
          'O script da cópia vai para o repositório, com o resto do projeto. As cópias, não.',
        ],
        marcas: ['pg_dump', 'date +%F', 'backup.sh'],
      },
      {
        id: 'cron',
        titulo: 'Toda madrugada, sem ninguém',
        resumo: 'O cron, e as duas armadilhas dele.',
        explicacao: [
          'O **cron** roda o script na hora marcada: `5 3 * * *` é três e cinco da manhã, todo dia. A linha se escreve com `crontab -e`.',
          'O cron roda com um `PATH` curto e na pasta de casa: o script se chama pelo caminho inteiro, e dentro dele as pastas também.',
          'No crontab, o `%` corta a linha: o `date +%F` que funciona no terminal vira outra coisa ali. Por isso a data fica dentro do script, e não na linha do crontab.',
        ],
        atencao: 'Rodar o script à mão mostra que ele funciona. Só o cron rodando mostra que ele roda sozinho.',
        marcas: ['cron', 'crontab', 'PATH', '%'],
      },
      {
        id: 'fora-do-servidor',
        titulo: 'A cópia sai do servidor',
        resumo: 'Senão ela some no mesmo dia.',
        explicacao: [
          'A cópia que só existe no servidor some quando ele some. Ela precisa ir para outro lugar.',
          'O jeito mais simples é trazer para casa: `scp -r deploy@servidor:backups ~/`. Também se manda para um armazenamento de outro provedor.',
          'E a cópia só vale se ela restaura: de vez em quando, devolve-se uma num banco vazio para conferir.',
        ],
        marcas: ['scp', 'cópia fora'],
      },
    ],
  },
  {
    id: 'recuperacao',
    topicos: [
      {
        id: 'operacao-md',
        titulo: 'O manual de operação',
        resumo: 'Publicar, atualizar, derrubar, restaurar e fazer a cópia.',
        explicacao: [
          'O requisito 7 pede o **manual de operação**: o `OPERACAO.md`, no repositório. Ele tem uma seção para cada coisa que alguém vai precisar fazer — publicar, atualizar, derrubar, restaurar e fazer a cópia —, com os comandos.',
          'Ele é escrito para quem não estava lá: a próxima diretoria, ou você daqui a um ano. Cada passo é um comando que se copia.',
          'Senha de verdade não entra no manual. Ele diz onde a senha está, e não qual é.',
        ],
        marcas: ['OPERACAO.md', 'manual'],
      },
      {
        id: 'restaurar',
        titulo: 'Restaurar do zero',
        resumo: 'Na ordem que funciona.',
        explicacao: [
          'O servidor sumiu. A ordem é: criar o servidor novo, apontar o domínio para o endereço novo, clonar o repositório, escrever o `.env`, subir os contêineres, devolver o banco pela cópia com o `psql`, e cadastrar de novo a chave da esteira.',
          'O `.env` vem antes de subir: sem ele, o banco nasce com a senha vazia. E a cópia só entra num banco de pé.',
          'O `psql` com o aplicativo já de pé reclama que as tabelas existem, e copia os dados assim mesmo. Quem lê só o fim acha que falhou; o que confere é o material de volta no site.',
        ],
        marcas: ['restauração', 'psql', 'ordem'],
      },
      {
        id: 'contra-o-relogio',
        titulo: 'Contra o relógio, sem o histórico',
        resumo: 'O requisito 6.',
        explicacao: [
          'O requisito 6 pede derrubar tudo e restaurar **seguindo só a documentação**, sem o histórico de comandos. O histórico é a memória de quem fez; o manual é o que sobra quando essa pessoa não está.',
          'O relógio conta do momento em que o servidor é destruído até o site voltar. Se demorou, o manual tem um passo que falta ou está fora de ordem.',
          'Esquecer a chave da esteira é o erro mais comum: o site volta, e o próximo push não publica.',
        ],
        marcas: ['recuperação', 'cronômetro', 'documentação'],
      },
    ],
  },
  {
    id: 'apresentacao',
    topicos: [
      {
        id: 'quinze-minutos',
        titulo: 'Quinze minutos',
        resumo: 'O serviço, o erro e a restauração ao vivo.',
        explicacao: [
          'O requisito 8 dá **quinze minutos**. O roteiro divide: o serviço no ar e a esteira publicando, o erro de produção achado no log, e derrubar e restaurar.',
          'A restauração leva pelo menos sete: criar o servidor, apontar o nome, subir e devolver o banco. Ensaiar com o relógio, como no requisito 6, é o que mostra quanto ela leva.',
          'As perguntas do examinador ficam no fim, com o que sobrar.',
        ],
        marcas: ['roteiro', 'quinze minutos'],
      },
      {
        id: 'derrubar-de-verdade',
        titulo: 'Derrubar de verdade',
        resumo: 'Destruir o servidor, e não parar os contêineres.',
        explicacao: [
          '`docker compose down` não derruba o serviço: o servidor, o volume e o certificado continuam lá, e subir de novo não restaura nada.',
          'Um segundo servidor pronto, só esperando o domínio, restaura sem a documentação — que é justamente o que se veio mostrar.',
          'E o vídeo da recuperação feita em casa não acontece na frente de ninguém. O que se mostra é o servidor destruído no painel e o manual aberto ao lado.',
        ],
        marcas: ['derrubar', 'ao vivo'],
      },
      {
        id: 'o-que-mostrar',
        titulo: 'O que o examinador vê',
        resumo: 'O site sumindo, e voltando com os dados.',
        explicacao: [
          'O examinador vê o site responder, o servidor ser destruído, o site sumir, e o site voltar com o mesmo material de antes.',
          '"Com o mesmo material" é o que mostra que a cópia funcionou. Um site de volta com o almoxarifado vazio é um site novo.',
          'Por fim, um push: a esteira publica no servidor novo, e o ciclo está fechado.',
        ],
        marcas: ['demonstração', 'dados de volta'],
      },
    ],
  },
];

const cap = (id: string) => CAPITULOS.find(c => c.id === id)!.topicos;

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: LicaoDaImplantacao }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DA_IMPLANTACAO[`m${n}-teoria`], titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'implantacao', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: TAREFAS_DAS_LICOES[lab.licao] },
  ],
});

export const MODULOS_DA_IMPLANTACAO: ModuloDeVereda[] = [
  modulo('proposta', 1, 'O plano', 'As decisões da implantação, aprovadas antes de existir servidor.',
    { titulo: 'Planejar antes de implantar', resumo: 'As sete decisões e para quem o serviço fica no ar.' },
    { titulo: 'O plano do almoxarifado', resumo: 'Decidir, mandar para o examinador e só então começar.', licao: 'proposta' }),
  modulo('servidor', 2, 'O servidor', 'Um computador público, que só a sua chave abre.',
    { titulo: 'Do computador de casa ao servidor', resumo: 'A chave pública, o ssh, o git clone e o teste de fora.' },
    { titulo: 'O almoxarifado no servidor', resumo: 'Criar o servidor, entrar, clonar, escrever o .env e subir.', licao: 'servidor' }),
  modulo('segredos', 3, 'As senhas', 'Fora do repositório, e trocadas quando vazam.',
    { titulo: 'Guardar segredo', resumo: 'O .gitignore, o .env.example e a senha de um banco que já existe.' },
    { titulo: 'A senha que foi parar no repositório', resumo: 'Tirar o .env, deixar o exemplo e trocar a senha sem perder o material.', licao: 'segredos' }),
  modulo('dominio', 4, 'O nome e o cadeado', 'Um endereço do clube, com HTTPS.',
    { titulo: 'Domínio e certificado', resumo: 'O registro A, o Caddy, a porta fechada e o volume do certificado.' },
    { titulo: 'O almoxarifado pelo nome', resumo: 'Apontar o nome, pôr o Caddy na frente e ver o cadeado.', licao: 'dominio' }),
  modulo('esteira', 5, 'A esteira', 'Cada push no main conferido e publicado.',
    { titulo: 'Publicar sozinho', resumo: 'A chave da esteira, o needs e o push que chega ao servidor.' },
    { titulo: 'A esteira que publica', resumo: 'Dar a chave, escrever o fluxo e ver o push chegar.', licao: 'esteira' }),
  modulo('log', 6, 'O erro de produção', 'O que o log diz e o visitante não vê.',
    { titulo: 'Ler o log', resumo: 'docker compose logs, o erro que só o uso traz e o conserto pela esteira.' },
    { titulo: 'O código de barras', resumo: 'Achar no log, recusar antes do banco e publicar o conserto.', licao: 'log' }),
  modulo('backup', 7, 'A cópia', 'Toda madrugada, para fora do servidor.',
    { titulo: 'Cópia de segurança', resumo: 'O pg_dump, o cron e a cópia que sai do servidor.' },
    { titulo: 'A cópia da madrugada', resumo: 'Escrever o script, agendar e trazer a cópia para casa.', licao: 'backup' }),
  modulo('recuperacao', 8, 'A recuperação', 'Derrubar tudo e voltar, pelo manual.',
    { titulo: 'O manual e a restauração', resumo: 'O OPERACAO.md, a ordem que funciona e o relógio.' },
    { titulo: 'O servidor que sumiu', resumo: 'Escrever o manual, destruir e restaurar em até 45 minutos.', licao: 'recuperacao' }),
  modulo('apresentacao', 9, 'A apresentação', 'Quinze minutos, com o serviço derrubado e restaurado ao vivo.',
    { titulo: 'Apresentar e restaurar ao vivo', resumo: 'O roteiro, derrubar de verdade e o que o examinador vê.' },
    { titulo: 'A apresentação ao examinador', resumo: 'O roteiro, como derrubar e a ordem da restauração.', licao: 'apresentacao' }),
];
