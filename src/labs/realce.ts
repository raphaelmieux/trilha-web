/*
 * O realce de sintaxe do editor de código.
 *
 * Mora aqui, em regra pura, por dois motivos. O primeiro é o de sempre: dá
 * para testar sem montar tela. O segundo é mais sério — o resultado desta
 * função vai para a página como HTML, por cima do que o desbravador digitou.
 * Se um `<` escapar sem virar `&lt;`, o que ele escreveu deixa de ser texto e
 * passa a ser marcação da plataforma.
 *
 * Daí a forma do código abaixo: **nada** é copiado direto para a saída. Todo
 * pedaço de texto passa por `escapar` antes de ser emitido, sem exceção, e as
 * únicas tags que saem daqui são os `<span>` que este arquivo escreve.
 */

/** As cores do editor, uma classe por tipo de coisa. */
export type Cor = 'tag' | 'attr' | 'val' | 'com' | 'pon' | 'txt';

const ESCAPES: Record<string, string> = {
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
};

export const escapar = (t: string) => t.replace(/[&<>"']/g, c => ESCAPES[c]);

/*
 * Um pedaço colorido — e um `<span>` por linha, nunca um atravessando duas.
 *
 * A quebra importa porque quem monta a tela precisa de cada linha como um
 * texto fechado em si: é assim que a régua da esquerda consegue ter uma faixa
 * por linha lógica. Como a saída é uma sequência plana de `<span>` — nenhum
 * dentro de outro —, cortar nos `\n` devolve HTML equilibrado em cada pedaço.
 * Os `\n` ficam de fora dos spans, no nível de cima, que é onde o corte é
 * seguro.
 */
const pinta = (cor: Cor, texto: string) => texto
  ? texto
    .split('\n')
    .map(t => (t ? `<span class="ide-${cor}">${escapar(t)}</span>` : ''))
    .join('\n')
  : '';

/**
 * Divide o miolo de uma tag em nome, atributos e valores.
 *
 * Aceita atributo sem valor (`<input required>`), valor entre aspas simples ou
 * duplas, e valor sem aspas — as três formas que aparecem em HTML escrito à
 * mão, que é o que este editor recebe.
 */
function pintarMiolo(miolo: string): string {
  let saida = '';
  let i = 0;

  /* O nome da tag: tudo até o primeiro espaço. */
  const nome = /^\/?[A-Za-z][\w:-]*/.exec(miolo);
  if (nome) {
    saida += pinta('tag', nome[0]);
    i = nome[0].length;
  }

  while (i < miolo.length) {
    const resto = miolo.slice(i);

    const branco = /^\s+/.exec(resto);
    if (branco) { saida += escapar(branco[0]); i += branco[0].length; continue; }

    const atributo = /^[\w:@.-]+/.exec(resto);
    if (atributo) {
      saida += pinta('attr', atributo[0]);
      i += atributo[0].length;
      continue;
    }

    if (resto[0] === '=') {
      saida += pinta('pon', '=');
      i += 1;
      const depois = miolo.slice(i);
      const valor = /^\s*("[^"]*"?|'[^']*'?|[^\s>]+)/.exec(depois);
      if (valor) {
        const espaco = /^\s*/.exec(valor[0])![0];
        saida += escapar(espaco) + pinta('val', valor[0].slice(espaco.length));
        i += valor[0].length;
      }
      continue;
    }

    /* Qualquer outra coisa — uma barra de fechamento, um caractere solto. */
    saida += pinta('pon', resto[0]);
    i += 1;
  }

  return saida;
}

/**
 * Devolve o código com `<span>` de cor em volta de cada pedaço, **uma entrada
 * por linha do original**.
 *
 * O que entra é texto puro; o que sai é HTML seguro para pôr na página. O
 * vetor tem exatamente `contarLinhas(codigo)` posições, e a de índice `i` é a
 * linha `i + 1` — é essa correspondência que segura o número da régua ao lado
 * do código certo, mesmo quando a linha quebra em três na tela do celular.
 */
export function realcarLinhas(codigo: string): string[] {
  let saida = '';
  let i = 0;

  while (i < codigo.length) {
    const abre = codigo.indexOf('<', i);

    if (abre === -1) { saida += pinta('txt', codigo.slice(i)); break; }
    if (abre > i) saida += pinta('txt', codigo.slice(i, abre));

    /* Comentário: vai inteiro, verde, até o fecha — ou até o fim do arquivo,
       porque comentário aberto e não fechado é exatamente o que se está
       escrevendo enquanto se digita. */
    if (codigo.startsWith('<!--', abre)) {
      const fim = codigo.indexOf('-->', abre + 4);
      const ate = fim === -1 ? codigo.length : fim + 3;
      saida += pinta('com', codigo.slice(abre, ate));
      i = ate;
      continue;
    }

    const fecha = codigo.indexOf('>', abre);
    if (fecha === -1) {
      /* Tag ainda sendo digitada: pinta o que já existe e para. */
      saida += pinta('pon', '<') + pintarMiolo(codigo.slice(abre + 1));
      break;
    }

    saida += pinta('pon', '<') + pintarMiolo(codigo.slice(abre + 1, fecha)) + pinta('pon', '>');
    i = fecha + 1;
  }

  return saida.split('\n');
}

/** Quantas linhas o código tem — a régua da esquerda vem daqui. */
export const contarLinhas = (codigo: string) => codigo.split('\n').length;

/**
 * O mesmo realce, para uma folha de estilo.
 *
 * O editor é o mesmo dos laboratórios de HTML — o arranjo se repete, e é ele
 * que se reconhece num editor de verdade. O que não se pode repetir é a
 * coloração: pintar CSS com as regras do HTML deixa o arquivo inteiro de uma
 * cor só, e a cor é justamente o que ensina a distinguir seletor de
 * propriedade enquanto se digita.
 *
 * Reaproveita `pinta`, então vale aqui a mesma garantia: nenhum `<span>`
 * atravessa duas linhas, e a régua continua alinhada.
 *
 * As cores seguem o sentido que já existe: `com` para comentário, `tag` para o
 * seletor, `attr` para a propriedade, `val` para o valor, `pon` para a
 * pontuação. Não há vocabulário novo a aprender.
 */
export function realcarLinhasCss(codigo: string): string[] {
  let saida = '';
  let i = 0;
  /* Dentro das chaves lê-se propriedade e valor; fora delas, seletor. É a
     única distinção que o realce precisa fazer. */
  let dentro = false;

  while (i < codigo.length) {
    const resto = codigo.slice(i);

    /* Comentário primeiro, e antes de tudo: ele pode conter chave, dois-pontos
       e ponto e vírgula, e nada disso vale enquanto ele não fechar. */
    if (resto.startsWith('/*')) {
      const fim = codigo.indexOf('*/', i + 2);
      const ate = fim === -1 ? codigo.length : fim + 2;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }

    const c = resto[0];

    if (c === '{') { saida += pinta('pon', '{'); dentro = true; i += 1; continue; }
    if (c === '}') { saida += pinta('pon', '}'); dentro = false; i += 1; continue; }

    if (!dentro) {
      /* O seletor vai até a chave, o comentário ou o fim. */
      const ate = Math.min(
        ...[codigo.indexOf('{', i), codigo.indexOf('/*', i)]
          .filter(n => n !== -1)
          .concat(codigo.length),
      );
      saida += pinta('tag', codigo.slice(i, ate));
      i = ate;
      continue;
    }

    /* Dentro: nome da propriedade até os dois-pontos, valor até o ponto e
       vírgula ou a chave de fechar. */
    const prop = /^[\s]*[-\w]+(?=\s*:)/.exec(resto);
    if (prop) { saida += pinta('attr', prop[0]); i += prop[0].length; continue; }

    if (c === ':') {
      saida += pinta('pon', ':');
      i += 1;
      const valor = /^[^;}]*/.exec(codigo.slice(i));
      if (valor && valor[0]) { saida += pinta('val', valor[0]); i += valor[0].length; }
      continue;
    }

    saida += pinta('pon', c);
    i += 1;
  }

  return saida.split('\n');
}

/**
 * O mesmo realce, para Python.
 *
 * Terceira linguagem, terceira coloração, e pela mesma razão que a segunda: as
 * regras do HTML pintariam um arquivo de Python de uma cor só, e a cor é o que
 * ensina a distinguir palavra-chave de nome enquanto se digita.
 *
 * As cores seguem o sentido que já existe: `com` para comentário, `tag` para
 * palavra-chave, `val` para texto e número, `attr` para as funções embutidas
 * que o desbravador vai usar o tempo todo, `pon` para pontuação.
 *
 * Reaproveita `pinta`, então vale a mesma garantia dos outros dois: todo texto
 * passa por `escapar`, nenhum `<span>` atravessa duas linhas, e a régua da
 * esquerda continua alinhada.
 */

/* As palavras que o Python reserva. Só as que aparecem nesta vereda: pintar
   `nonlocal` e `yield` de azul num percurso que não os ensina promete um
   assunto que não vem. */
const CHAVES_PYTHON = new Set([
  'and', 'as', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else',
  'except', 'False', 'finally', 'for', 'from', 'if', 'import', 'in', 'is',
  'lambda', 'None', 'not', 'or', 'pass', 'raise', 'return', 'True', 'try',
  'while', 'with',
]);

/* As embutidas que esta vereda usa. */
const EMBUTIDAS_PYTHON = new Set([
  'abs', 'bool', 'dict', 'enumerate', 'float', 'input', 'int', 'len', 'list',
  'max', 'min', 'print', 'range', 'round', 'sorted', 'str', 'sum', 'type',
]);

export function realcarLinhasPython(codigo: string): string[] {
  let saida = '';
  let i = 0;

  while (i < codigo.length) {
    const resto = codigo.slice(i);
    const c = resto[0];

    /* Comentário primeiro: dentro dele não há aspas nem palavra-chave que
       valham, e é justamente aí que uma varredura ingênua se perde. */
    if (c === '#') {
      const fim = codigo.indexOf('\n', i);
      const ate = fim === -1 ? codigo.length : fim;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }

    /* Texto: aspas triplas antes das simples, senão o fechamento sai errado. */
    const tripla = /^("""|''')/.exec(resto);
    if (tripla) {
      const fim = codigo.indexOf(tripla[1], i + 3);
      const ate = fim === -1 ? codigo.length : fim + 3;
      saida += pinta('val', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (c === '"' || c === "'") {
      /* Aspa escapada não fecha o texto: "ele disse \"oi\"" é uma string só. */
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== c && codigo[j] !== '\n') {
        j += codigo[j] === '\\' ? 2 : 1;
      }
      const ate = Math.min(j + 1, codigo.length);
      saida += pinta('val', codigo.slice(i, ate));
      i = ate;
      continue;
    }

    /* Número: inteiro ou decimal. */
    const numero = /^\d+(\.\d+)?/.exec(resto);
    if (numero) {
      saida += pinta('val', numero[0]);
      i += numero[0].length;
      continue;
    }

    /* Palavra: chave, embutida, ou nome comum. */
    const palavra = /^[A-Za-z_]\w*/.exec(resto);
    if (palavra) {
      const p = palavra[0];
      saida += pinta(
        CHAVES_PYTHON.has(p) ? 'tag' : EMBUTIDAS_PYTHON.has(p) ? 'attr' : 'txt',
        p,
      );
      i += p.length;
      continue;
    }

    const pontuacao = /^[()[\]{}:,.=+\-*/%<>!&|^~@]+/.exec(resto);
    if (pontuacao) {
      saida += pinta('pon', pontuacao[0]);
      i += pontuacao[0].length;
      continue;
    }

    /* Espaço, quebra de linha e o que sobrar: texto comum. */
    saida += pinta('txt', c);
    i += 1;
  }

  return saida.split('\n');
}

/*
 * O JavaScript.
 *
 * As cores seguem o sentido das outras: `com` para comentário — os dois, `//`
 * e o de bloco —, `tag` para palavra-chave, `val` para texto e número, `attr`
 * para os nomes que a plataforma já traz (`console`, `JSON`, `Math`), e `pon`
 * para pontuação. O texto entre crases sai inteiro como texto, `${}`
 * incluído: pintar o miolo de outra cor pediria ler a expressão de dentro, e
 * a lição o explica com palavras.
 */
const CHAVES_JS = new Set([
  'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue',
  'default', 'do', 'else', 'export', 'extends', 'false', 'finally', 'for',
  'from', 'function', 'if', 'import', 'in', 'instanceof', 'let', 'new', 'null',
  'of', 'return', 'switch', 'this', 'throw', 'true', 'try', 'typeof',
  'undefined', 'var', 'while',
]);
const EMBUTIDAS_JS = new Set([
  'console', 'JSON', 'Math', 'Number', 'String', 'Array', 'Object', 'Promise',
  'Date', 'require', 'module', 'process', 'setTimeout', 'setInterval',
  'clearInterval', 'clearTimeout', 'parseInt', 'parseFloat', 'Error',
]);

/*
 * O TypeScript é o JavaScript com tipos, e o realce também: as palavras que
 * declaram tipo saem como palavra-chave, e os tipos que a linguagem já traz,
 * na cor das embutidas — `string` em `nome: string` é o mesmo tipo de coisa
 * que `console`, um nome que vem pronto.
 */
const CHAVES_TS = new Set([...CHAVES_JS, 'interface', 'type', 'enum', 'implements', 'readonly', 'as',
  'keyof', 'declare', 'namespace', 'private', 'public', 'protected', 'satisfies', 'is']);
const EMBUTIDAS_TS = new Set([...EMBUTIDAS_JS, 'string', 'number', 'boolean', 'void', 'any', 'unknown',
  'never', 'Record', 'Partial', 'Readonly']);

export function realcarLinhasTypescript(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_TS, EMBUTIDAS_TS);
}

/*
 * O Dart tem a mesma forma do JavaScript na tela — chaves, aspas, `//` —, e
 * a coloração é a mesma; mudam as palavras. Os tipos que a linguagem traz
 * saem na cor das embutidas, como no TypeScript: `int` em `int idade` é um
 * nome que vem pronto.
 */
const CHAVES_DART = new Set([
  'abstract', 'as', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'do', 'else',
  'enum', 'extends', 'false', 'final', 'finally', 'for', 'get', 'if', 'import', 'in', 'is', 'late',
  'new', 'null', 'on', 'required', 'rethrow', 'return', 'set', 'static', 'super', 'switch', 'this',
  'throw', 'true', 'try', 'var', 'void', 'while', 'dynamic',
]);
const EMBUTIDAS_DART = new Set([
  'int', 'double', 'num', 'String', 'bool', 'List', 'Map', 'Set', 'Iterable', 'Object', 'print',
  'stdin', 'stdout', 'Exception', 'FormatException', 'max', 'min', 'sqrt', 'pi', 'override',
]);

export function realcarLinhasDart(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_DART, EMBUTIDAS_DART);
}

/*
 * O Kotlin também tem a forma do JavaScript na tela, com o texto de três
 * aspas a mais — que no JavaScript não existe e por isso não atrapalha lá.
 * As anotações (`@Composable`, `@Override`) saem na cor das embutidas: são
 * nomes que a biblioteca traz, e não palavras da linguagem.
 */
const CHAVES_KOTLIN = new Set([
  'abstract', 'as', 'break', 'by', 'catch', 'class', 'companion', 'const', 'continue', 'data', 'do', 'else',
  'enum', 'false', 'finally', 'for', 'fun', 'if', 'import', 'in', 'init', 'interface', 'is', 'lateinit',
  'null', 'object', 'open', 'override', 'package', 'private', 'protected', 'return', 'super', 'this',
  'throw', 'true', 'try', 'val', 'var', 'when', 'while',
]);
const EMBUTIDAS_KOTLIN = new Set([
  'Int', 'Long', 'Double', 'Float', 'Boolean', 'Char', 'String', 'Unit', 'Any', 'Nothing', 'List', 'MutableList',
  'Map', 'MutableMap', 'Set', 'Pair', 'println', 'print', 'readln', 'readlnOrNull', 'listOf', 'mutableListOf',
  'mapOf', 'mutableMapOf', 'setOf', 'Exception', 'Bundle', 'Log', 'Modifier',
]);

export function realcarLinhasKotlin(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_KOTLIN, EMBUTIDAS_KOTLIN);
}

/* O Swift: as palavras reservadas, e os tipos e as telas que a CC-MB004 usa. */
const CHAVES_SWIFT = new Set([
  'let', 'var', 'func', 'struct', 'class', 'enum', 'protocol', 'extension', 'init', 'return', 'if', 'else', 'guard',
  'switch', 'case', 'default', 'for', 'in', 'while', 'repeat', 'break', 'continue', 'true', 'false', 'nil', 'self',
  'Self', 'import', 'static', 'mutating', 'private', 'some', 'any', 'inout', 'is', 'as', 'where', 'override', 'final',
]);
const EMBUTIDAS_SWIFT = new Set([
  'Int', 'Double', 'String', 'Bool', 'Character', 'Array', 'Dictionary', 'Set', 'Optional', 'print', 'readLine',
  'View', 'App', 'Scene', 'WindowGroup', 'Text', 'Image', 'Label', 'Button', 'VStack', 'HStack', 'ZStack', 'List',
  'ForEach', 'Section', 'NavigationStack', 'NavigationLink', 'Toggle', 'TextField', 'Spacer', 'Divider', 'Color',
]);

export function realcarLinhasSwift(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_SWIFT, EMBUTIDAS_SWIFT);
}

/*
 * O C#: as palavras reservadas e os tipos que a CC-BE002 usa. Ele também tem
 * a forma do JavaScript na tela — chaves, ponto e vírgula, texto entre aspas —,
 * e a crase, que só o JavaScript tem, não aparece num programa de C#.
 */
const CHAVES_CSHARP = new Set([
  'abstract', 'as', 'async', 'await', 'base', 'bool', 'break', 'case', 'catch', 'char', 'class', 'const',
  'continue', 'decimal', 'default', 'do', 'double', 'else', 'enum', 'false', 'finally', 'float', 'for',
  'foreach', 'get', 'if', 'in', 'init', 'int', 'interface', 'internal', 'is', 'long', 'namespace', 'new',
  'null', 'object', 'out', 'override', 'private', 'protected', 'public', 'readonly', 'record', 'required',
  'return', 'sealed', 'set', 'static', 'string', 'struct', 'switch', 'this', 'throw', 'true', 'try',
  'using', 'var', 'virtual', 'void', 'when', 'where', 'while',
]);
const EMBUTIDAS_CSHARP = new Set([
  'Console', 'Math', 'List', 'Dictionary', 'Task', 'Exception', 'ArgumentException', 'FormatException',
  'InvalidOperationException', 'DateTime', 'WebApplication', 'Results', 'DbContext', 'DbSet', 'Assert',
  'Fact', 'Theory', 'InlineData', 'IEnumerable', 'Guid',
]);

/* O Java: as palavras reservadas, e os tipos e chamadas que a CC-BE003 usa. */
const CHAVES_JAVA = new Set([
  'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'continue', 'default', 'do', 'double',
  'else', 'enum', 'extends', 'false', 'final', 'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof',
  'int', 'interface', 'long', 'new', 'null', 'package', 'private', 'protected', 'public', 'record', 'return', 'short',
  'static', 'super', 'switch', 'this', 'throw', 'throws', 'true', 'try', 'var', 'void', 'while', 'yield',
]);
const EMBUTIDAS_JAVA = new Set([
  'String', 'Integer', 'Long', 'Double', 'Boolean', 'Object', 'System', 'Math', 'List', 'ArrayList', 'Map', 'HashMap',
  'Set', 'HashSet', 'Optional', 'Scanner', 'Exception', 'RuntimeException', 'IllegalArgumentException',
  'Connection', 'DriverManager', 'Statement', 'PreparedStatement', 'ResultSet', 'SQLException',
]);

export function realcarLinhasJava(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_JAVA, EMBUTIDAS_JAVA);
}

/*
 * O C da CC-SI001: as palavras reservadas, os tipos da biblioteca e as
 * funções que as lições chamam. As linhas do pré-processador (`#include`)
 * saem como texto comum: o realce de JavaScript não conhece o `#`, e a cor
 * de palavra-chave nelas diria que são C, quando são instrução para o gcc.
 */
const CHAVES_C = new Set([
  'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extern',
  'float', 'for', 'goto', 'if', 'int', 'long', 'register', 'return', 'short', 'signed', 'sizeof', 'static',
  'struct', 'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while', 'NULL',
]);
const EMBUTIDAS_C = new Set([
  'size_t', 'FILE', 'printf', 'scanf', 'puts', 'putchar', 'getchar', 'fgets', 'fprintf', 'sprintf', 'snprintf',
  'malloc', 'calloc', 'realloc', 'free', 'exit', 'strlen', 'strcpy', 'strncpy', 'strcat', 'strcmp', 'strncmp',
  'strchr', 'strcspn', 'strdup', 'memset', 'memcpy', 'stdin', 'stdout', 'stderr',
]);

export function realcarLinhasC(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_C, EMBUTIDAS_C);
}

/*
 * O C++ da CC-SI002: as palavras do C e as que o C++ acrescenta, e os nomes da
 * biblioteca padrão que as lições usam. O `std::` sai como texto comum e o
 * nome depois dele ganha a cor de biblioteca.
 */
const CHAVES_CPP = new Set([
  ...CHAVES_C, 'bool', 'true', 'false', 'class', 'public', 'private', 'protected', 'new', 'delete', 'this',
  'template', 'typename', 'namespace', 'using', 'operator', 'friend', 'virtual', 'override', 'nullptr',
  'try', 'catch', 'throw', 'explicit', 'constexpr', 'noexcept', 'mutable',
]);
const EMBUTIDAS_CPP = new Set([
  'std', 'cout', 'cin', 'cerr', 'endl', 'string', 'vector', 'map', 'set', 'pair', 'unique_ptr', 'shared_ptr',
  'make_unique', 'make_shared', 'getline', 'sort', 'find', 'size_t', 'ostream', 'istream', 'chrono',
  'steady_clock', 'duration_cast', 'microseconds', 'milliseconds', 'nanoseconds', 'runtime_error', 'exception',
  'out_of_range', 'to_string', 'stoi', 'swap', 'move', 'max', 'min',
]);

export function realcarLinhasCpp(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_CPP, EMBUTIDAS_CPP);
}

/*
 * O Go da CC-SI003: as palavras reservadas, os tipos que vêm com a linguagem
 * e as funções embutidas. O nome do pacote antes do ponto (fmt, time, sync)
 * sai como texto comum; o realce não sabe o que é pacote e o que é variável.
 */
const CHAVES_GO = new Set([
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough', 'for', 'func', 'go',
  'goto', 'if', 'import', 'interface', 'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type',
  'var', 'true', 'false', 'nil', 'iota',
]);
const EMBUTIDAS_GO = new Set([
  'bool', 'byte', 'rune', 'string', 'error', 'int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16',
  'uint32', 'uint64', 'float32', 'float64', 'any', 'append', 'cap', 'close', 'copy', 'delete', 'len', 'make',
  'new', 'panic', 'recover', 'print', 'println', 'min', 'max', 'clear',
]);

export function realcarLinhasGo(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_GO, EMBUTIDAS_GO);
}

/*
 * O Rust da CC-SI004. O que o separa do realce de C é o apóstrofo: 'a' é um
 * caractere, e 'a sozinho é um tempo de vida — que lido como texto pintaria o
 * resto da linha inteira de valor. As macros (println!, vec!) saem como
 * embutidas pelo nome, sem o ponto de exclamação.
 */
const CHAVES_RUST = new Set([
  'as', 'break', 'const', 'continue', 'crate', 'else', 'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in',
  'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self', 'static', 'struct', 'super',
  'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while', 'dyn',
]);
const EMBUTIDAS_RUST = new Set([
  'i8', 'i16', 'i32', 'i64', 'i128', 'isize', 'u8', 'u16', 'u32', 'u64', 'u128', 'usize', 'f32', 'f64', 'bool',
  'char', 'str', 'String', 'Vec', 'Option', 'Some', 'None', 'Result', 'Ok', 'Err', 'Box', 'HashMap', 'println',
  'print', 'eprintln', 'format', 'vec', 'panic', 'Drop', 'Clone', 'Debug', 'Display', 'Default', 'PartialEq',
]);

export function realcarLinhasRust(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_RUST, EMBUTIDAS_RUST);
}

export function realcarLinhasCsharp(codigo: string): string[] {
  return realcarLinhasJavascript(codigo, CHAVES_CSHARP, EMBUTIDAS_CSHARP);
}

export function realcarLinhasJavascript(codigo: string, chaves = CHAVES_JS, embutidas = EMBUTIDAS_JS): string[] {
  let saida = '';
  let i = 0;
  while (i < codigo.length) {
    const resto = codigo.slice(i);
    const c = resto[0];
    if (resto.startsWith('"""')) {
      const fim = codigo.indexOf('"""', i + 3);
      const ate = fim === -1 ? codigo.length : fim + 3;
      saida += pinta('val', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (c === '@' && (chaves === CHAVES_KOTLIN || chaves === CHAVES_SWIFT || chaves === CHAVES_JAVA)) {
      const anot = /^@[A-Za-z_]\w*/.exec(resto);
      if (anot) { saida += pinta('attr', anot[0]); i += anot[0].length; continue; }
    }
    if (resto.startsWith('//')) {
      const fim = codigo.indexOf('\n', i);
      const ate = fim === -1 ? codigo.length : fim;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (resto.startsWith('/*')) {
      const fim = codigo.indexOf('*/', i + 2);
      const ate = fim === -1 ? codigo.length : fim + 2;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (c === "'" && chaves === CHAVES_RUST) {
      const vida = /^'[A-Za-z_]\w*(?!['\w])/.exec(resto);
      if (vida) { saida += pinta('attr', vida[0]); i += vida[0].length; continue; }
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== c && (c === '`' || codigo[j] !== '\n')) {
        j += codigo[j] === '\\' ? 2 : 1;
      }
      const ate = Math.min(j + 1, codigo.length);
      saida += pinta('val', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    const numero = /^\d+(\.\d+)?/.exec(resto);
    if (numero) {
      saida += pinta('val', numero[0]);
      i += numero[0].length;
      continue;
    }
    const palavra = /^[A-Za-z_$][\w$]*/.exec(resto);
    if (palavra) {
      const p = palavra[0];
      saida += pinta(chaves.has(p) ? 'tag' : embutidas.has(p) ? 'attr' : 'txt', p);
      i += p.length;
      continue;
    }
    const pontuacao = /^[()[\]{}:;,.=+\-*/%<>!&|^~?]+/.exec(resto);
    if (pontuacao) {
      saida += pinta('pon', pontuacao[0]);
      i += pontuacao[0].length;
      continue;
    }
    saida += pinta('txt', c);
    i += 1;
  }
  return saida.split('\n');
}

/*
 * O SQL.
 *
 * As palavras que esta vereda ensina saem em azul, maiúsculas ou não — o
 * banco não distingue, e um realce que só pintasse a forma maiúscula
 * ensinaria que a minúscula está errada. As funções de agregação saem na cor
 * das embutidas do Python, porque são o mesmo tipo de coisa: um nome que o
 * banco já traz. Texto entre aspas simples é dado; entre aspas duplas é nome
 * de coluna, e por isso sai como nome, e não como texto.
 */
const CHAVES_SQL = new Set([
  'select', 'from', 'where', 'and', 'or', 'not', 'null', 'is', 'in', 'like', 'between',
  'order', 'by', 'asc', 'desc', 'group', 'having', 'limit', 'as', 'distinct',
  'join', 'left', 'inner', 'on', 'insert', 'into', 'values', 'update', 'set',
  'delete', 'create', 'table', 'drop', 'alter', 'add', 'column', 'primary', 'key',
  'foreign', 'references', 'unique', 'default', 'integer', 'text', 'real', 'date',
  'begin', 'commit', 'rollback', 'pragma', 'case', 'when', 'then', 'else', 'end',
]);
const FUNCOES_SQL = new Set(['count', 'sum', 'avg', 'min', 'max', 'round', 'length', 'upper', 'lower']);

export function realcarLinhasSql(codigo: string): string[] {
  let saida = '';
  let i = 0;
  while (i < codigo.length) {
    const resto = codigo.slice(i);
    if (resto.startsWith('--')) {
      const fim = codigo.indexOf('\n', i);
      const ate = fim === -1 ? codigo.length : fim;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (resto.startsWith('/*')) {
      const fim = codigo.indexOf('*/', i + 2);
      const ate = fim === -1 ? codigo.length : fim + 2;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    const c = resto[0];
    if (c === "'" || c === '"') {
      /* A aspa dobrada é a aspa de dentro: 'D''Ávila' é um texto só. */
      let j = i + 1;
      while (j < codigo.length) {
        if (codigo[j] === c) {
          if (codigo[j + 1] === c) { j += 2; continue; }
          break;
        }
        j += 1;
      }
      const ate = Math.min(j + 1, codigo.length);
      saida += pinta(c === "'" ? 'val' : 'txt', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    const numero = /^\d+(\.\d+)?/.exec(resto);
    if (numero) {
      saida += pinta('val', numero[0]);
      i += numero[0].length;
      continue;
    }
    const palavra = /^[A-Za-z_À-ÿ][\wÀ-ÿ]*/.exec(resto);
    if (palavra) {
      const p = palavra[0].toLowerCase();
      saida += pinta(CHAVES_SQL.has(p) ? 'tag' : FUNCOES_SQL.has(p) ? 'attr' : 'txt', palavra[0]);
      i += palavra[0].length;
      continue;
    }
    const pontuacao = /^[(),;.=<>!*+\-/%]+/.exec(resto);
    if (pontuacao) {
      saida += pinta('pon', pontuacao[0]);
      i += pontuacao[0].length;
      continue;
    }
    saida += pinta('txt', c);
    i += 1;
  }
  return saida.split('\n');
}

/*
 * O R da CC-BE005.
 *
 * As cores seguem o sentido das outras: `com` para o comentário de `#`, `tag`
 * para palavra da linguagem (`function`, `if`, `TRUE`, `NA`), `val` para texto
 * e número — `10L` e `1e5` inteiros —, `attr` para as funções que a vereda
 * usa, e `pon` para a pontuação, com os operadores de duas letras inteiros:
 * `<-`, `|>`, `%in%`. O `$` de `dados$coluna` é pontuação, e o nome depois
 * dele, nome comum: colorir a coluna como função diria que ela se chama.
 */
const CHAVES_R = new Set([
  'if', 'else', 'for', 'while', 'repeat', 'function', 'return', 'next', 'break',
  'TRUE', 'FALSE', 'NULL', 'NA', 'NaN', 'Inf', 'in',
]);
const FUNCOES_R = new Set([
  'library', 'read.csv', 'write.csv', 'head', 'tail', 'str', 'summary', 'dim', 'nrow', 'ncol',
  'names', 'mean', 'median', 'sd', 'var', 'quantile', 'table', 'which.max', 'sort', 'order',
  'cor', 'cor.test', 'lm', 'coef', 'predict', 'hist', 'boxplot', 'plot', 'abline', 'lines',
  'barplot', 'merge', 'subset', 'aggregate', 'tapply', 'sample', 'set.seed', 'log', 'log10',
  'c', 'data.frame', 'print', 'paste', 'round', 'sum', 'length', 'unique', 'is.na', 'View',
  'ggplot', 'aes', 'geom_histogram', 'geom_point', 'geom_boxplot', 'geom_smooth', 'geom_col',
  'geom_density', 'labs', 'scale_x_log10', 'scale_y_log10', 'theme_minimal', 'source',
]);

export function realcarLinhasR(codigo: string): string[] {
  let saida = '';
  let i = 0;
  while (i < codigo.length) {
    const resto = codigo.slice(i);
    const c = resto[0];
    if (c === '#') {
      const fim = codigo.indexOf('\n', i);
      const ate = fim === -1 ? codigo.length : fim;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== c) j += codigo[j] === '\\' ? 2 : 1;
      const ate = Math.min(j + 1, codigo.length);
      /* O nome entre crases é nome, e não texto. */
      saida += pinta(c === '`' ? 'txt' : 'val', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    const numero = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?L?/.exec(resto);
    if (numero) {
      saida += pinta('val', numero[0]);
      i += numero[0].length;
      continue;
    }
    const palavra = /^[A-Za-z.][\w.]*/.exec(resto);
    if (palavra) {
      const p = palavra[0];
      const depoisDoCifrao = i > 0 && codigo[i - 1] === '$';
      saida += pinta(
        depoisDoCifrao ? 'txt' : CHAVES_R.has(p) ? 'tag' : FUNCOES_R.has(p) ? 'attr' : 'txt',
        p,
      );
      i += p.length;
      continue;
    }
    const operador = /^(?:<<-|<-|->|\|>|%[^%\n]*%|==|!=|<=|>=|&&|\|\||[()[\]{}:,;=+\-*/^<>!&|~$@?])/.exec(resto);
    if (operador) {
      saida += pinta('pon', operador[0]);
      i += operador[0].length;
      continue;
    }
    saida += pinta('txt', c);
    i += 1;
  }
  return saida.split('\n');
}

const CHAVES_BASH = new Set([
  'if', 'then', 'elif', 'else', 'fi', 'for', 'in', 'do', 'done', 'while', 'until', 'case', 'esac',
  'function', 'return', 'exit', 'continue', 'break', 'export', 'local',
]);

/**
 * O realce do Bash: o comentário, o texto entre aspas, a variável com cifrão e
 * as palavras de controle. O `#` só abre comentário no começo de uma palavra —
 * em `$#` e em `a#b` ele é parte do que está escrito, como o bash o lê.
 */
export function realcarLinhasBash(codigo: string): string[] {
  let saida = '';
  let i = 0;
  while (i < codigo.length) {
    const resto = codigo.slice(i);
    const c = resto[0];
    const inicioDePalavra = i === 0 || /\s/.test(codigo[i - 1]);
    if (c === '#' && inicioDePalavra) {
      const fim = codigo.indexOf('\n', i);
      const ate = fim === -1 ? codigo.length : fim;
      saida += pinta('com', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < codigo.length && codigo[j] !== c) j += c === '"' && codigo[j] === '\\' ? 2 : 1;
      const ate = Math.min(j + 1, codigo.length);
      saida += pinta('val', codigo.slice(i, ate));
      i = ate;
      continue;
    }
    const variavel = /^\$(?:\{[^}]*\}|[A-Za-z_]\w*|[0-9#?@$!*])/.exec(resto);
    if (variavel) {
      saida += pinta('attr', variavel[0]);
      i += variavel[0].length;
      continue;
    }
    const palavra = /^[A-Za-z_][\w.-]*/.exec(resto);
    if (palavra) {
      const p = palavra[0];
      saida += pinta(inicioDePalavra && CHAVES_BASH.has(p) ? 'tag' : 'txt', p);
      i += p.length;
      continue;
    }
    const operador = /^(?:&&|\|\||>>|2>&1|2>|>&2|[|;&<>()[\]{}=])/.exec(resto);
    if (operador) {
      saida += pinta('pon', operador[0]);
      i += operador[0].length;
      continue;
    }
    saida += pinta('txt', c);
    i += 1;
  }
  return saida.split('\n');
}
