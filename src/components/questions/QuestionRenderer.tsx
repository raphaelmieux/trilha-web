import { useState } from 'react';
import ListaOrdenavel from '../ui/ListaOrdenavel';
import { ehListaDePares, ehListaDeTextos } from '../../types';
import type { Question, RespostaDaQuestao } from '../../types';
import { sequenciaCorreta } from '../../lib/questoes';
import { shuffleArray } from '../../lib/progress';

interface QuestionProps {
  question: Question;
  answer: RespostaDaQuestao | undefined;
  showFeedback: boolean;
  onAnswer: (answer: RespostaDaQuestao) => void;
}

export default function QuestionRenderer({ question, answer, showFeedback, onAnswer }: QuestionProps) {
  switch (question.type) {
    case 'multiple_choice':
    case 'true_false':
    case 'scenario':
      return <OptionsQuestion question={question} answer={answer} showFeedback={showFeedback} onAnswer={onAnswer} />;
    case 'ordering':
      return <OrderingQuestion question={question} answer={answer} showFeedback={showFeedback} onAnswer={onAnswer} />;
    case 'fill_blank':
      return <FillBlankQuestion question={question} answer={answer} showFeedback={showFeedback} onAnswer={onAnswer} />;
    case 'matching':
      return <MatchingQuestion question={question} answer={answer} showFeedback={showFeedback} onAnswer={onAnswer} />;
    default:
      return null;
  }
}

function ConfirmButton({ onConfirm, disabled, showFeedback }: { onConfirm: () => void; disabled: boolean; showFeedback: boolean }) {
  if (showFeedback) return null;
  return (
    <button onClick={onConfirm} disabled={disabled} className="btn-primary mt-4 text-sm">
      {disabled ? 'Preencha todos os campos' : 'Confirmar Resposta'}
    </button>
  );
}

function OptionsQuestion({ question, answer, showFeedback, onAnswer }: QuestionProps) {
  const opts = question.data.options || question.data.scenarios || [];
  return (
    <div>
      {opts.map((opt: { id: string; text: string; correct?: boolean }) => {
        const selected = answer === opt.id;
        const isCorrect = opt.correct;
        const showCorrect = showFeedback && isCorrect;
        const showWrong = showFeedback && selected && !isCorrect;
        return (
          <button
            key={opt.id}
            onClick={() => !showFeedback && onAnswer(opt.id)}
            disabled={showFeedback}
            className={`w-full text-left p-3 rounded-lg border-2 transition mb-2 ${
              showCorrect ? 'border-[var(--color-success)] bg-[var(--color-success-a10)]' :
              showWrong ? 'border-[var(--color-primary)] bg-[var(--color-primary-a10)]' :
              selected ? 'border-[var(--color-primary)] bg-[var(--color-primary-a10)]' :
              'border-[var(--color-border)] hover:border-[var(--color-primary-a40)]'
            } ${showFeedback ? 'cursor-default' : 'cursor-pointer'}`}
          >
            {opt.text}
          </button>
        );
      })}
    </div>
  );
}

/*
 * A questão de ordenar: arrastar para o lugar, ou as setas.
 *
 * Toda questão do tipo `ordering` passa por aqui, em lição e em prova — não há
 * uma segunda tela desenhando esse tipo. Quem escrever uma questão de ordenar
 * nova só precisa dos itens e do campo `order`; a forma de mexer neles é esta, e
 * é a mesma em toda a plataforma.
 *
 * Arrastar é o gesto que a pessoa já conhece de outras listas, e é o caminho
 * principal no computador. As setas continuam porque arrastar não funciona em
 * tela de toque — o evento de arrastar do HTML não existe no celular — e boa
 * parte dos desbravadores abre isto pelo telefone. Nenhuma questão pode depender
 * de um dos dois.
 */
function OrderingQuestion({ question, answer, showFeedback, onAnswer }: QuestionProps) {
  const items = question.data.items || [];
  const certa = sequenciaCorreta(items);
  /* `items` já vem embaralhado de embaralharQuestao, então começar por ele é
     começar por uma ordem qualquer — que é o ponto de partida da tarefa. */
  const [ordered, setOrdered] = useState<string[]>(() => ehListaDeTextos(answer) && answer.length === items.length ? answer : items.map(i => i.id));
  const [confirmed, setConfirmed] = useState(false);

  const isLocked = showFeedback || confirmed;

  const confirm = () => {
    onAnswer(ordered);
    setConfirmed(true);
  };

  return (
    <div>
      <ListaOrdenavel
        itens={items.map(i => ({ id: i.id, conteudo: i.text }))}
        ordem={ordered}
        aoReordenar={nova => { setOrdered(nova); setConfirmed(false); }}
        travada={isLocked}
        /* Verde onde a posição bate com o `order` do item; vermelho onde não
           bate. Pela posição no array a leitura marcaria de vermelho justamente
           quem acertou, porque os itens chegam embaralhados. */
        estiloDaLinha={(id, idx) => (showFeedback
          ? certa[idx] === id
            ? { borderColor: 'var(--color-success)', backgroundColor: 'var(--color-success-a10)' }
            : { borderColor: 'var(--color-primary)', backgroundColor: 'var(--color-primary-a10)' }
          : {})}
      />
      <ConfirmButton onConfirm={confirm} disabled={false} showFeedback={isLocked} />
    </div>
  );
}

function FillBlankQuestion({ question, answer, showFeedback, onAnswer }: QuestionProps) {
  const blanks = question.data.blanks || [];
  const [values, setValues] = useState<string[]>(ehListaDeTextos(answer) ? answer : blanks.map(() => ''));
  const [confirmed, setConfirmed] = useState(false);

  const handleChange = (idx: number, val: string) => {
    const newVals = [...values];
    newVals[idx] = val;
    setValues(newVals);
    setConfirmed(false);
  };

  const confirm = () => {
    onAnswer(values);
    setConfirmed(true);
  };

  const isLocked = showFeedback || confirmed;
  const allFilled = values.every(v => v.trim() !== '');

  return (
    <div>
      <div className="space-y-3">
        {blanks.map((blank, idx) => {
          const isCorrect = showFeedback && (values[idx] || '').trim().toLowerCase() === blank.answer.trim().toLowerCase();
          const isWrong = showFeedback && !isCorrect;
          return (
            <div key={blank.id}>
              <label className="text-sm mb-1 block" style={{ color: 'var(--color-text-muted)' }}>
                Lacuna {idx + 1}: <span className="italic" style={{ color: 'var(--color-text-dim)' }}>{blank.hint}</span>
              </label>
              <input
                type="text"
                value={values[idx] || ''}
                onChange={e => handleChange(idx, e.target.value)}
                disabled={isLocked}
                className={`input-field ${isCorrect ? 'border-[var(--color-success)] bg-[var(--color-success-a10)]' : isWrong ? 'border-[var(--color-primary)] bg-[var(--color-primary-a10)]' : ''}`}
              />
              {showFeedback && isWrong && (
                <p className="text-xs mt-1" style={{ color: 'var(--color-success)' }}>Resposta correta: {blank.answer}</p>
              )}
            </div>
          );
        })}
      </div>
      <ConfirmButton onConfirm={confirm} disabled={!allFilled} showFeedback={isLocked} />
    </div>
  );
}

function MatchingQuestion({ question, answer, showFeedback, onAnswer }: QuestionProps) {
  const pairs = question.data.pairs || [];
  /* `sort(() => Math.random() - 0.5)` não embaralha por igual: o comparador é
     incoerente, e a ordem resultante fica presa perto da original em boa parte
     dos sorteios. Numa questão de ligar, isso é a resposta parcialmente
     entregue. shuffleArray é Fisher-Yates, e já existia ao lado. */
  /* Dois pares podem ter o mesmo lado direito — "enviar foto" e "postar vídeo"
     são os dois Upload —, e o menu listava cada repetição: "Download, Upload,
     Download, Upload". Quem lê isso procura a diferença entre os dois Upload,
     que não existe. Cada resposta aparece uma vez. */
  const [shuffledRights] = useState(() => shuffleArray([...new Set(pairs.map(p => p.right))]));
  const [matches, setMatches] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    if (ehListaDePares(answer)) answer.forEach(a => { if (a.right) init[a.left] = a.right; });
    return init;
  });
  const [confirmed, setConfirmed] = useState(false);

  const handleChange = (left: string, right: string) => {
    const newMatches = { ...matches, [left]: right };
    setMatches(newMatches);
    setConfirmed(false);
  };

  const confirm = () => {
    onAnswer(pairs.map(p => ({ left: p.left, right: matches[p.left] || '' })));
    setConfirmed(true);
  };

  const isLocked = showFeedback || confirmed;
  const allSelected = pairs.every(p => matches[p.left]);

  return (
    <div>
      <div className="space-y-3">
        {pairs.map(pair => {
          const correctRight = pair.right;
          const selectedRight = matches[pair.left];
          const isCorrect = showFeedback && selectedRight === correctRight;
          const isWrong = showFeedback && selectedRight !== correctRight;
          return (
            <div key={pair.left} className="flex items-center gap-2">
              <span className="flex-1 p-2 rounded-lg text-sm" style={{ backgroundColor: 'var(--color-bg-hover)', color: 'var(--color-text)' }}>{pair.left}</span>
              <span style={{ color: 'var(--color-text-dim)' }}>→</span>
              <select
                value={selectedRight || ''}
                onChange={e => handleChange(pair.left, e.target.value)}
                disabled={isLocked}
                className={`input-field flex-1 ${isCorrect ? 'border-[var(--color-success)] bg-[var(--color-success-a10)]' : isWrong ? 'border-[var(--color-primary)] bg-[var(--color-primary-a10)]' : ''}`}
              >
                <option value="">Selecione...</option>
                {shuffledRights.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              {showFeedback && isWrong && (
                <span className="text-xs whitespace-nowrap" style={{ color: 'var(--color-success)' }}>→ {correctRight}</span>
              )}
            </div>
          );
        })}
      </div>
      <ConfirmButton onConfirm={confirm} disabled={!allSelected} showFeedback={isLocked} />
    </div>
  );
}
