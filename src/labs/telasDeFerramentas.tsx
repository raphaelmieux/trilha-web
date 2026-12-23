import type { CSSProperties, ReactNode } from 'react';
import type { TelaDaCaptura } from './apresentacaoDeFerramentas';

/*
 * As quatro capturas de tela da pasta Imagens da AP063, desenhadas.
 *
 * Desenhadas, e não fotografadas: a licença do repositório não comporta
 * captura de programa comercial. O desenho guarda o que a lição manda
 * reconhecer — o editor escuro com a pasta do projeto e o código colorido, as
 * pranchas com as camadas à esquerda, o programa maior cheio de barras e o
 * Bloco de Notas que não colore nada —, e não leva o logotipo de ninguém.
 *
 * O tamanho das letras vem da largura da própria captura (`cqw`), e é por isso
 * que a mesma tela serve à miniatura da pasta, ao slide e ao telão: em
 * miniatura o código vira traço, que é o que uma captura reduzida mostra.
 */

const caixa: CSSProperties = {
  position: 'relative', width: '100%', aspectRatio: '16 / 9', overflow: 'hidden',
  containerType: 'inline-size', fontFamily: 'Segoe UI, system-ui, sans-serif', textAlign: 'left',
};

const letra = (cqw: number): CSSProperties => ({ fontSize: `${cqw}cqw`, lineHeight: 1.35 });
const mono = (cqw: number): CSSProperties => ({ ...letra(cqw), fontFamily: 'Consolas, "Cascadia Mono", monospace' });

function Coluna({ largura, fundo, children, borda }: {
  largura: string; fundo: string; children?: ReactNode; borda?: string;
}) {
  return (
    <div style={{ width: largura, background: fundo, flexShrink: 0, overflow: 'hidden', borderRight: borda }}>
      {children}
    </div>
  );
}

/* ── O editor de código, leve, com a pasta na lateral ───────────────────── */

const CODIGO: [string, string][][] = [
  [['#808080', '<!'], ['#569CD6', 'DOCTYPE html'], ['#808080', '>']],
  [['#808080', '<'], ['#569CD6', 'html'], ['#9CDCFE', ' lang'], ['#D4D4D4', '='], ['#CE9178', '"pt-BR"'], ['#808080', '>']],
  [['#808080', '  <'], ['#569CD6', 'head'], ['#808080', '>']],
  [['#808080', '    <'], ['#569CD6', 'title'], ['#808080', '>'], ['#D4D4D4', 'Clube Pioneiros'], ['#808080', '</'], ['#569CD6', 'title'], ['#808080', '>']],
  [['#808080', '  </'], ['#569CD6', 'head'], ['#808080', '>']],
  [['#808080', '  <'], ['#569CD6', 'body'], ['#808080', '>']],
  [['#808080', '    <'], ['#569CD6', 'header'], ['#808080', '>']],
  [['#808080', '      <'], ['#569CD6', 'h1'], ['#808080', '>'], ['#D4D4D4', 'Clube Pioneiros'], ['#808080', '</'], ['#569CD6', 'h1'], ['#808080', '>']],
  [['#808080', '    </'], ['#569CD6', 'header'], ['#808080', '>']],
  [['#808080', '    <'], ['#569CD6', 'a'], ['#9CDCFE', ' href'], ['#D4D4D4', '='], ['#CE9178', '"unidades.html"'], ['#808080', '>'], ['#D4D4D4', 'Unidades'], ['#808080', '</'], ['#569CD6', 'a'], ['#808080', '>']],
  [['#808080', '  </'], ['#569CD6', 'body'], ['#808080', '>']],
  [['#808080', '</'], ['#569CD6', 'html'], ['#808080', '>']],
];

function EditorDeCodigo() {
  return (
    <div style={{ ...caixa, background: '#1F1F1F', color: '#CCCCCC', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...letra(1.3), height: '4.5%', background: '#181818', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9D9D9D' }}>
        index.html — site-do-clube
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <Coluna largura="3.5%" fundo="#181818">
          {[0, 1, 2, 3].map(i => (
            <div key={i} style={{ width: '55%', aspectRatio: '1', margin: '35% auto 0', border: '0.15cqw solid #868686', borderRadius: '0.3cqw' }} />
          ))}
        </Coluna>
        <Coluna largura="19%" fundo="#181818" borda="0.1cqw solid #2B2B2B">
          <div style={{ ...letra(1.1), padding: '1cqw 1.2cqw', color: '#BBBBBB', letterSpacing: '0.05em' }}>EXPLORADOR</div>
          {[['▾ SITE-DO-CLUBE', '#CCCCCC'], ['  index.html', '#E37933'], ['  unidades.html', '#E37933'], ['  estilo.css', '#519ABA'], ['  script.js', '#CBCB41']].map(([nome, cor]) => (
            <div key={nome} style={{ ...letra(1.25), padding: '0.25cqw 1.2cqw', whiteSpace: 'pre', color: cor === '#CCCCCC' ? cor : '#CCCCCC' }}>
              {nome.startsWith('  ') && <span style={{ color: cor }}>■ </span>}{nome.trim()}
            </div>
          ))}
        </Coluna>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', background: '#181818', height: '7%' }}>
            <div style={{ ...letra(1.25), background: '#1F1F1F', padding: '0 1.6cqw', display: 'flex', alignItems: 'center', borderTop: '0.15cqw solid #0078D4' }}>
              <span style={{ color: '#E37933', marginRight: '0.6cqw' }}>■</span> index.html
            </div>
            <div style={{ ...letra(1.25), padding: '0 1.6cqw', display: 'flex', alignItems: 'center', color: '#8B8B8B' }}>estilo.css</div>
          </div>
          <div style={{ flex: 1, padding: '1cqw 0' }}>
            {CODIGO.map((linha, i) => (
              <div key={i} style={{ ...mono(1.35), display: 'flex', whiteSpace: 'pre' }}>
                <span style={{ width: '4cqw', textAlign: 'right', color: '#6E7681', marginRight: '2cqw' }}>{i + 1}</span>
                {linha.map(([cor, txt], j) => <span key={j} style={{ color: cor }}>{txt}</span>)}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ ...letra(1.1), height: '4%', background: '#0078D4', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '2cqw', padding: '0 1.2cqw', justifyContent: 'flex-end' }}>
        <span>Ln 8, Col 31</span><span>UTF-8</span><span>HTML</span>
      </div>
    </div>
  );
}

/* ── A ferramenta de design, com as pranchas e as camadas ───────────────── */

function Prancha({ x, y, l, a, rotulo, celular }: {
  x: string; y: string; l: string; a: string; rotulo: string; celular?: boolean;
}) {
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: l, height: a }}>
      <div style={{ ...letra(1), position: 'absolute', top: '-2.2cqw', color: '#6B6B6B' }}>{rotulo}</div>
      <div style={{ width: '100%', height: '100%', background: '#FFFFFF', boxShadow: '0 0.2cqw 0.6cqw rgba(0,0,0,.15)', display: 'flex', flexDirection: 'column', gap: celular ? '1cqw' : '1.2cqw', padding: celular ? '1cqw' : '1.4cqw' }}>
        <div style={{ height: celular ? '12%' : '16%', background: '#1B4D3E', borderRadius: '0.3cqw' }} />
        <div style={{ display: 'flex', gap: '0.8cqw', flexDirection: celular ? 'column' : 'row' }}>
          {[0, 1, 2].map(i => <div key={i} style={{ height: '1.2cqw', flex: celular ? undefined : 1, background: '#D9D9D9', borderRadius: '0.2cqw' }} />)}
        </div>
        <div style={{ flex: 1, background: '#EDEDED', borderRadius: '0.3cqw' }} />
        <div style={{ height: celular ? '9%' : '12%', width: celular ? '100%' : '40%', background: '#0D99FF', borderRadius: '0.6cqw' }} />
      </div>
    </div>
  );
}

function EditorDeDesign() {
  return (
    <div style={{ ...caixa, background: '#F5F5F5', color: '#333333', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: '7%', background: '#2C2C2C', display: 'flex', alignItems: 'center', gap: '1.4cqw', padding: '0 1.4cqw' }}>
        {[0, 1, 2, 3, 4, 5].map(i => (
          <div key={i} style={{ width: '1.6cqw', aspectRatio: '1', border: '0.15cqw solid #E6E6E6', borderRadius: i === 3 ? '50%' : '0.2cqw', background: i === 0 ? '#0D99FF' : undefined }} />
        ))}
        <span style={{ ...letra(1.3), color: '#FFFFFF', margin: '0 auto' }}>Site do clube</span>
        <span style={{ ...letra(1.1), color: '#FFFFFF', background: '#0D99FF', padding: '0.3cqw 1cqw', borderRadius: '0.4cqw' }}>Compartilhar</span>
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <Coluna largura="17%" fundo="#FFFFFF" borda="0.1cqw solid #E6E6E6">
          <div style={{ ...letra(1.15), padding: '1cqw 1.2cqw', fontWeight: 600 }}>Camadas</div>
          {['▾ Início', '   Cabeçalho', '   Menu', '   Foto da unidade', '   Botão Inscrever', '▸ Início — celular', '▸ Contato'].map(n => (
            <div key={n} style={{ ...letra(1.15), padding: '0.3cqw 1.2cqw', whiteSpace: 'pre', background: n.includes('Botão') ? '#E5F4FF' : undefined }}>{n}</div>
          ))}
        </Coluna>
        <div style={{ flex: 1, position: 'relative', background: '#E5E5E5' }}>
          <Prancha x="7%" y="12%" l="52%" a="74%" rotulo="Início" />
          <Prancha x="70%" y="12%" l="20%" a="74%" rotulo="Início — celular" celular />
          {/* A seta do protótipo: um clique no botão leva à outra tela. */}
          <div style={{ position: 'absolute', left: '59%', top: '78%', width: '11%', height: '0.25cqw', background: '#0D99FF' }} />
          <div style={{ position: 'absolute', left: '68.6%', top: '76.6%', width: '1.4cqw', aspectRatio: '1', borderTop: '0.25cqw solid #0D99FF', borderRight: '0.25cqw solid #0D99FF', transform: 'rotate(45deg)' }} />
        </div>
        <div style={{ width: '17%', background: '#FFFFFF', borderLeft: '0.1cqw solid #E6E6E6', flexShrink: 0 }}>
          <div style={{ ...letra(1.15), padding: '1cqw 1.2cqw', fontWeight: 600 }}>Design</div>
          {[['X', '240'], ['Y', '612'], ['L', '320'], ['A', '56']].map(([k, v]) => (
            <div key={k} style={{ ...letra(1.1), padding: '0.3cqw 1.2cqw', display: 'flex', gap: '1cqw' }}>
              <span style={{ color: '#8C8C8C' }}>{k}</span><span>{v}</span>
            </div>
          ))}
          <div style={{ ...letra(1.15), padding: '1cqw 1.2cqw 0.4cqw', fontWeight: 600 }}>Preenchimento</div>
          <div style={{ ...letra(1.1), padding: '0 1.2cqw', display: 'flex', alignItems: 'center', gap: '0.8cqw' }}>
            <span style={{ width: '1.6cqw', aspectRatio: '1', background: '#0D99FF', borderRadius: '0.2cqw' }} /> 0D99FF
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── O programa maior, cheio de barras: o Visual Studio sem o Code ──────── */

function IdeCompleta() {
  const menu = ['Arquivo', 'Editar', 'Exibir', 'Git', 'Projeto', 'Compilar', 'Depurar', 'Teste', 'Análise', 'Ferramentas', 'Extensões', 'Janela', 'Ajuda'];
  const codigo = [
    'namespace Clube', '{', '    internal class Program', '    {',
    '        static void Main(string[] args)', '        {',
    '            Console.WriteLine("Olá, clube!");', '        }', '    }', '}',
  ];
  return (
    <div style={{ ...caixa, background: '#1F1F1F', color: '#DCDCDC', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: '5%', background: '#1F1F1F', display: 'flex', alignItems: 'center', gap: '1.1cqw', padding: '0 1cqw', borderBottom: '0.1cqw solid #333' }}>
        <div style={{ width: '1.6cqw', aspectRatio: '1', background: '#7C4DBF', borderRadius: '0.2cqw' }} />
        {menu.map(m => <span key={m} style={letra(1.05)}>{m}</span>)}
        <span style={{ ...letra(1.05), marginLeft: 'auto', background: '#3C3C3C', padding: '0.2cqw 0.8cqw' }}>Clube</span>
      </div>
      <div style={{ height: '6%', display: 'flex', alignItems: 'center', gap: '0.8cqw', padding: '0 1cqw', background: '#1F1F1F', borderBottom: '0.1cqw solid #333' }}>
        {Array.from({ length: 9 }, (_, i) => <div key={i} style={{ width: '1.5cqw', aspectRatio: '1', background: '#5A5A5A', borderRadius: '0.2cqw' }} />)}
        <span style={{ ...letra(1.05), border: '0.1cqw solid #555', padding: '0.2cqw 0.8cqw' }}>Debug ▾</span>
        <span style={{ ...letra(1.05), border: '0.1cqw solid #555', padding: '0.2cqw 0.8cqw' }}>Any CPU ▾</span>
        <span style={{ ...letra(1.1), color: '#73C991' }}>▶ Clube</span>
        {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ width: '1.5cqw', aspectRatio: '1', background: '#5A5A5A', borderRadius: '0.2cqw' }} />)}
      </div>
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div style={{ width: '2.4%', background: '#2D2D30', ...letra(0.9), writingMode: 'vertical-rl', padding: '1cqw 0', color: '#AAAAAA' }}>Caixa de Ferramentas</div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{ display: 'flex', height: '7%', background: '#2D2D30' }}>
            <span style={{ ...letra(1.1), background: '#1E1E1E', padding: '0 1.4cqw', display: 'flex', alignItems: 'center', borderTop: '0.2cqw solid #7C4DBF' }}>Program.cs</span>
          </div>
          <div style={{ flex: 1, padding: '0.8cqw 0', background: '#1E1E1E' }}>
            {codigo.map((l, i) => (
              <div key={i} style={{ ...mono(1.25), whiteSpace: 'pre', display: 'flex' }}>
                <span style={{ width: '3.6cqw', textAlign: 'right', color: '#2B91AF', marginRight: '1.6cqw' }}>{i + 1}</span>
                <span style={{ color: /namespace|class|static|void|string|internal/.test(l) ? '#569CD6' : l.includes('"') ? '#D69D85' : '#DCDCDC' }}>{l}</span>
              </div>
            ))}
          </div>
          <div style={{ height: '22%', background: '#252526', borderTop: '0.1cqw solid #333' }}>
            <div style={{ ...letra(1.05), padding: '0.5cqw 1cqw', color: '#AAAAAA' }}>Saída</div>
            <div style={{ ...mono(1), padding: '0 1cqw', color: '#BBBBBB' }}>Compilação iniciada… 1 êxito, 0 falhas</div>
          </div>
        </div>
        <div style={{ width: '22%', background: '#252526', borderLeft: '0.1cqw solid #333', flexShrink: 0 }}>
          <div style={{ ...letra(1.05), padding: '0.6cqw 1cqw', color: '#AAAAAA' }}>Gerenciador de Soluções</div>
          {["Solução 'Clube' (1 de 1 projeto)", '  ▾ Clube', '    ▸ Dependências', '    Program.cs'].map(n => (
            <div key={n} style={{ ...letra(1.05), padding: '0.25cqw 1cqw', whiteSpace: 'pre' }}>{n}</div>
          ))}
        </div>
      </div>
      <div style={{ ...letra(1.05), height: '4%', background: '#7C4DBF', color: '#FFFFFF', display: 'flex', alignItems: 'center', padding: '0 1cqw' }}>Pronto</div>
    </div>
  );
}

/* ── O Bloco de Notas, que não colore nada ───────────────────────────────── */

function BlocoDeNotas() {
  const texto = ['<html>', '<head>', '<title>Clube Pioneiros</title>', '</head>', '<body>', '<header>', '<h1>Clube Pioneiros</h1>', '</header>', '</body>', '</html>'];
  return (
    <div style={{ ...caixa, background: '#FFFFFF', color: '#000000', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...letra(1.25), height: '5.5%', background: '#F3F3F3', display: 'flex', alignItems: 'center', padding: '0 1.2cqw' }}>
        *Sem título - Bloco de Notas
        <span style={{ marginLeft: 'auto', letterSpacing: '2.4cqw' }}>–▢✕</span>
      </div>
      <div style={{ height: '5%', display: 'flex', alignItems: 'center', gap: '2cqw', padding: '0 1.2cqw', borderBottom: '0.1cqw solid #E5E5E5' }}>
        {['Arquivo', 'Editar', 'Exibir'].map(m => <span key={m} style={letra(1.2)}>{m}</span>)}
      </div>
      <div style={{ flex: 1, padding: '0.8cqw 1.2cqw' }}>
        {texto.map((l, i) => <div key={i} style={mono(1.35)}>{l}</div>)}
      </div>
      <div style={{ ...letra(1.05), height: '4%', background: '#F3F3F3', display: 'flex', alignItems: 'center', gap: '3cqw', justifyContent: 'flex-end', padding: '0 1.2cqw', color: '#444' }}>
        <span>Ln 7, Col 25</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span>
      </div>
    </div>
  );
}

const DESENHO: Record<TelaDaCaptura, () => JSX.Element> = {
  vscode: EditorDeCodigo,
  figma: EditorDeDesign,
  'visual-studio': IdeCompleta,
  'bloco-de-notas': BlocoDeNotas,
};

/**
 * A captura desenhada. Ela é imagem: o leitor de tela lê o nome do arquivo,
 * que é o que ele leria de uma captura de verdade, e não a descrição — dizer
 * de que programa é a tela seria responder a tarefa por quem não a vê.
 */
export function TelaDaCaptura({ tela, nome }: { tela: TelaDaCaptura; nome: string }) {
  const Desenho = DESENHO[tela];
  return (
    <div role="img" aria-label={nome} style={{ width: '100%' }}>
      <div aria-hidden="true"><Desenho /></div>
    </div>
  );
}
