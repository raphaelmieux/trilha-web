import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { logActivity, upsertRequirementProgress, ensureEnrollment, updateEnrollmentActivity, getSpecialtyId, getRequirementId,
  registrarConclusaoDeLicao,
} from '../lib/progress';
import { assessDownload } from '../lib/webSkills';
import CampoComOrtografia from '../components/ui/CampoComOrtografia';
import LaboratorioEmTelaCheia from '../components/LaboratorioEmTelaCheia';
import { exportAttachmentPdf } from '../lib/pdf';
import { useAuth } from '../context/AuthContext';
import { getPublicName } from '../types';
import {
  CheckCircle2, ShieldAlert, Paperclip, Trash2, Reply, RotateCcw, Inbox, Send,
  Archive, Star, OctagonAlert,
} from 'lucide-react';
import {
  CSS_DO_CORREIO, JanelinhaDeEscrever, CampoDeEndereco, PeDeEscrever, AvisoDoCorreio,
} from './correio';
import { useAvisoDoCorreio } from './comportamentoDoCorreio';
import { acerto, andamentoDaClassificacao } from './andamentoDoConjunto';
import { dicasDaClassificacao } from './dicasDaTarefa';
import { CaixaDeEntrada, type MensagemNaCaixa, type PastaDaCaixa } from './caixaDeEntrada';
import { useCaixaDoCorreio } from './caixaDoCorreio';
import type { PropsDeLaboratorio as Props } from './tipos';

/**
 * MailLab — requirement AP034-7.1: send, receive, attachments, safety.
 *
 * It opens the same mail window as the other three mail labs (`correio.tsx`
 * and `caixaDeEntrada.tsx`). It used to be a stack of platform cards: a list,
 * a reading pane and a compose form, none of which looked like any mail
 * program the student would meet. Now the five messages arrive in an inbox
 * with read and unread rows, a toolbar, folders, stars and a compose window,
 * and the decisions the lesson asks for live inside the message, where they
 * happen in real life.
 *
 * Progress is still keyed per message and nothing is ever cleared by
 * navigation — the bug the first rewrite fixed. Opening a message is recorded
 * apart from its read mark, so marking a message as unread again does not
 * undo the "read all five" check.
 */

interface Attachment { name: string }

interface Message {
  id: string;
  from: string;
  fromName: string;
  subject: string;
  body: string;
  phishing: boolean;
  /** Why — shown after the student decides. Empty for legitimate mail. */
  signals: string[];
  /**
   * A dica pedida quando o veredito desta mensagem está errado. Ela pergunta
   * pelo que decide — o endereço, o pedido, a pressa —, e nunca diz "é golpe"
   * ou "é legítima": com dois botões, dizer o lado seria responder.
   */
  dica: string;
  attachment?: Attachment;
  /** Quando chegou — a hora, se foi hoje. */
  quando: string;
}

const INBOX: Message[] = [
  {
    id: 'm1', dica: 'Em “Programação do próximo sábado”: o endereço depois do @ é o do clube? A mensagem pede algum dado, dinheiro ou pressa?',
    from: 'secretaria@clubeolhodetigre.org.br', fromName: 'Secretaria do Clube',
    quando: '2026-06-23T09:12',
    subject: 'Programação do próximo sábado',
    body: 'Oi! Segue a escala das unidades para o sábado que vem. Quem não puder ir avisa o conselheiro até quinta. Um abraço, Secretaria.',
    phishing: false, signals: [],
    attachment: { name: 'escala-das-unidades.pdf' },
  },
  {
    id: 'm2', dica: 'Em “URGENTE: sua conta será bloqueada”: leia o endereço inteiro de quem mandou. Ele termina no site do banco, ou em outro?',
    from: 'seguranca@bancodobrasil-verificacao.com', fromName: 'Banco do Brasil',
    quando: '2026-06-23T07:48',
    subject: 'URGENTE: sua conta será bloqueada em 24 horas',
    body: 'Detectamos um acesso suspeito. Confirme seus dados agora clicando no link abaixo, ou sua conta será bloqueada definitivamente em 24 horas.',
    phishing: true,
    signals: [
      'O domínio de verdade é "bancodobrasil-verificacao.com", não o banco. O nome da marca aparece antes do ponto errado.',
      'Prazo curto e ameaça de bloqueio: pressa é a ferramenta principal do golpe, porque impede você de conferir.',
      'Banco não pede confirmação de dados por link em e-mail. Nenhum, nunca.',
    ],
  },
  {
    id: 'm3', dica: 'Em “Fotos do acampamento!”: a Joana pede algum dado, dinheiro ou pressa? Endereço de Gmail, sozinho, não é sinal de golpe.',
    from: 'joana.ferreira@gmail.com', fromName: 'Joana (unidade Falcão)',
    quando: '2026-06-22',
    subject: 'Fotos do acampamento!',
    body: 'Gente, ficaram ótimas as fotos! Mandei as minhas em anexo. Alguém tem as da fogueira?',
    phishing: false, signals: [],
    attachment: { name: 'acampamento-2026.jpg' },
  },
  {
    id: 'm4', dica: 'Em “Você foi selecionado!”: você se inscreveu em algum sorteio? E o que é preciso pagar para o prêmio chegar?',
    from: 'premios@sorteio-mundial.info', fromName: 'Central de Prêmios',
    quando: '2026-06-21',
    subject: 'Você foi selecionado! Retire seu celular novo',
    body: 'Parabéns! Seu e-mail foi sorteado entre milhões. Para liberar o envio do aparelho, preencha o formulário e pague apenas a taxa de postagem de R$ 39,90.',
    phishing: true,
    signals: [
      'Você não participou de sorteio nenhum. Prêmio que chega sozinho não existe.',
      'A "pequena taxa" é o golpe inteiro: o prêmio nunca chega, o pagamento sim.',
      'O remetente não tem relação com nenhuma empresa conhecida.',
    ],
  },
  {
    id: 'm5', dica: 'Em “Material da especialidade”: o endereço é do clube, e a mensagem não pede nada. O anexo é outra decisão, logo abaixo, com tarefa própria.',
    from: 'conselheiro@clubeolhodetigre.org.br', fromName: 'Conselheiro Marcos',
    quando: '2026-06-19',
    subject: 'Material da especialidade',
    body: 'Segue o material que combinamos para a especialidade de Internet. Qualquer dúvida me chama.',
    phishing: false, signals: [],
    attachment: { name: 'especialidade-internet.pdf.exe' },
  },
];

/** Two of the five carry a dangerous attachment or a phishing payload. */
const PHISHING_COUNT = INBOX.filter(m => m.phishing).length;

/** O endereço do desbravador nesta caixa. */
const EU = 'voce@clubeolhodetigre.org.br';
const HOJE = '2026-06-23';

const PASTAS: PastaDaCaixa[] = [
  { id: 'entrada', nome: 'Caixa de entrada', icone: Inbox },
  { id: 'estrela', nome: 'Com estrela', icone: Star },
  { id: 'enviados', nome: 'Enviados', icone: Send },
  { id: 'arquivados', nome: 'Arquivados', icone: Archive },
  { id: 'spam', nome: 'Spam', icone: OctagonAlert },
  { id: 'lixeira', nome: 'Lixeira', icone: Trash2 },
];

interface Check {
  id: string; label: string; passed: boolean; hint: string; onde: string; passos: string[];
  andamento?: string; dicas?: readonly string[];
}

interface Enviada { to: string; subject: string; body: string }

export default function MailLab({ specialtyCode, lessonCode, lessonTitle, requirementCodes, userId }: Props) {
  const { profile } = useAuth();
  const studentName = profile ? getPublicName(profile) : 'Desbravador(a)';
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rodada, setRodada] = useState(0);
  const memoria = useCaixaDoCorreio();
  const aviso = useAvisoDoCorreio();

  /* State keyed by message id. The previous version stored a single flag for the
     whole lab and reset it on every selection, which is what erased progress. */
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [verdicts, setVerdicts] = useState<Record<string, boolean>>({});
  const [firstVerdicts, setFirstVerdicts] = useState<Record<string, boolean>>({});
  const [attachmentActions, setAttachmentActions] = useState<Record<string, 'abriu' | 'recusou'>>({});

  const [compose, setCompose] = useState<{ to: string; subject: string; body: string } | null>(null);
  const [sent, setSent] = useState<Enviada[]>([]);
  const [composeError, setComposeError] = useState('');

  /**
   * O veredito e o Spam andam juntos, como na CC-ES005: dizer "é golpe" é
   * denunciar, e denunciar põe a mensagem no Spam; "é legítima" a tira de lá.
   */
  const judge = (id: string, isPhishing: boolean) => {
    setVerdicts(p => ({ ...p, [id]: isPhishing }));
    setFirstVerdicts(p => (id in p ? p : { ...p, [id]: isPhishing }));
    if (isPhishing && memoria.pastaDe(id) !== 'spam') {
      memoria.mover([id], 'spam');
      aviso.avisar('Mensagem denunciada como spam e movida para Spam.');
    }
    if (!isPhishing && memoria.pastaDe(id) === 'spam') {
      memoria.mover([id], 'entrada');
      aviso.avisar('Mensagem marcada como não spam e devolvida à Caixa de entrada.');
    }
  };

  const openedCount = Object.keys(opened).length;
  const judgedCount = INBOX.filter(m => verdicts[m.id] !== undefined).length;
  const firstCorrect = INBOX.filter(m => firstVerdicts[m.id] === m.phishing).length;
  const phishingCaught = INBOX.filter(m => m.phishing && verdicts[m.id] === true).length;
  /* Denunciar a mensagem verdadeira também é errar: sem isto, "é tudo golpe"
     fecharia a tarefa — a regra da caixa do clube da CC-ES005. */
  const legitimasDenunciadas = INBOX.filter(m => !m.phishing && verdicts[m.id] === true).length;
  const acertoDe = (m: Message) => acerto(verdicts[m.id], verdicts[m.id] === m.phishing);

  /** The .exe attachment is the trap: opening it is the wrong move. */
  const dangerousAttachments = INBOX.filter(
    m => m.attachment && assessDownload(m.attachment.name).level === 'perigoso',
  );
  const safeAttachments = INBOX.filter(
    m => m.attachment && assessDownload(m.attachment.name).level !== 'perigoso',
  );
  const openedSafe = safeAttachments.filter(m => attachmentActions[m.id] === 'abriu').length;
  const refusedDangerous = dangerousAttachments.filter(m => attachmentActions[m.id] === 'recusou').length;
  const openedDangerous = dangerousAttachments.filter(m => attachmentActions[m.id] === 'abriu').length;

  const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  const handleSend = () => {
    if (!compose) return;
    if (!validEmail(compose.to)) { setComposeError('O destinatário precisa ser um endereço completo, com @ e domínio.'); return; }
    if (compose.subject.trim().length < 3) { setComposeError('Escreva um assunto — é por ele que a pessoa decide se abre.'); return; }
    if (compose.body.trim().length < 20) { setComposeError('A mensagem está curta demais. Escreva ao menos uma frase inteira.'); return; }
    setComposeError('');
    setSent(prev => [...prev, { to: compose.to.trim(), subject: compose.subject.trim(), body: compose.body.trim() }]);
    void logActivity(userId, 'mail_sent', { specialtyCode, lessonCode, assunto: compose.subject.trim() });
    setCompose(null);
    aviso.avisar('Mensagem enviada.');
  };

  const openAttachment = (m: Message) => {
    if (m.attachment?.name.endsWith('.pdf')) void exportAttachmentPdf(studentName);
    setAttachmentActions(p => ({ ...p, [m.id]: 'abriu' }));
  };

  const checks: Check[] = [
    {
      id: 'ler', label: `Ler as ${INBOX.length} mensagens da caixa de entrada`,
      passed: openedCount >= INBOX.length,
      hint: `${openedCount} de ${INBOX.length} abertas. As não lidas aparecem em negrito.`,
      onde: 'Correio › Caixa de entrada',
      passos: ['Clique numa mensagem em negrito para abri-la.', 'Use a seta "Mais antiga", no alto, para ir à próxima sem voltar à lista.'],
    },
    {
      id: 'classificar', label: `Classificar as ${INBOX.length} mensagens`,
      passed: judgedCount >= INBOX.length,
      hint: `${judgedCount} de ${INBOX.length} classificadas. Diga, em cada uma, se é golpe ou é legítima.`,
      onde: 'Correio › abra a mensagem › "Esta mensagem é um golpe?"',
      passos: ['Abra a mensagem e leia o remetente inteiro, com o endereço.', 'Embaixo dela, escolha "É golpe" ou "É legítima".', 'O golpe vai para o Spam — procure-o lá se quiser rever.'],
    },
    {
      id: 'phishing', label: `Identificar os ${PHISHING_COUNT} golpes, e só eles`,
      passed: phishingCaught === PHISHING_COUNT && legitimasDenunciadas === 0,
      hint: 'Nem toda mensagem alarmante é golpe, e nem todo golpe é alarmante. Denunciar uma mensagem verdadeira também conta como erro.',
      andamento: andamentoDaClassificacao(INBOX.map(acertoDe)),
      dicas: dicasDaClassificacao(INBOX.map(m => [acertoDe(m), m.dica] as const)),
      onde: 'Correio › abra a mensagem › É golpe',
      passos: ['Compare o nome de quem mandou com o domínio depois do @.', 'Desconfie de pressa, prêmio e pedido de dados.'],
    },
    {
      id: 'acertos', label: `Acertar ao menos 4 de ${INBOX.length} de primeira`,
      passed: firstCorrect >= 4,
      hint: `${firstCorrect} de ${INBOX.length} na primeira resposta. Vale a primeira, antes de ler os sinais.`,
      onde: 'Correio › abra a mensagem',
      passos: ['Leia a mensagem inteira antes de responder.', 'A primeira resposta de cada mensagem é a que conta.'],
    },
    {
      id: 'anexo-bom', label: 'Abrir um anexo seguro',
      passed: openedSafe > 0,
      hint: 'Um PDF ou uma imagem de quem você conhece pode ser aberto.',
      onde: 'Correio › abra a mensagem › o cartão do anexo',
      passos: ['Abra uma mensagem de alguém do clube com anexo.', 'Clique no cartão do anexo ou em "Baixar e abrir".'],
    },
    {
      id: 'anexo-ruim', label: 'Recusar o anexo que é um programa disfarçado',
      passed: refusedDangerous === dangerousAttachments.length && openedDangerous === 0,
      hint: openedDangerous > 0
        ? 'Você abriu um anexo executável. Repare na última extensão do nome e decida de novo.'
        : 'Uma das mensagens traz um anexo que só parece documento. Olhe o fim do nome do arquivo.',
      onde: 'Correio › abra a mensagem › "O que fazer com o anexo?"',
      passos: ['Leia o nome inteiro do arquivo no cartão do anexo.', 'O que vale é a última extensão, depois do último ponto.', 'Se ela for de programa, escolha "Não abrir".'],
    },
    {
      id: 'enviar', label: 'Escrever e enviar uma mensagem completa',
      passed: sent.length > 0,
      hint: 'Destinatário válido, assunto e um corpo de pelo menos uma frase.',
      onde: 'Correio › Escrever',
      passos: ['Clique em Escrever, no alto da lateral.', 'Preencha o Para com um endereço completo, o Assunto e uma frase inteira.', 'Clique em Enviar.'],
    },
  ];

  const passedCount = checks.filter(c => c.passed).length;
  const allPassed = passedCount === checks.length;

  const handleComplete = async () => {
    setSaving(true);
    const specId = await getSpecialtyId(specialtyCode);
    if (specId) { await ensureEnrollment(userId, specId); await updateEnrollmentActivity(userId, specId); }
    await registrarConclusaoDeLicao(userId, lessonCode);
    for (const reqCode of requirementCodes) {
      const reqId = await getRequirementId(reqCode);
      if (reqId) await upsertRequirementProgress(userId, reqId, {
        status: 'completed', mastery_score: 100, checkpoint_passed: true,
        attempts: 1, correct_count: firstCorrect, total_questions: INBOX.length,
      }, specialtyCode);
    }
    await logActivity(userId, 'mail_lab_completed', { specialtyCode, lessonCode,
      golpesDePrimeira: firstCorrect, enviadas: sent.length,
    });
    setCompleted(true);
  };

  const recomecar = () => {
    setOpened({}); setVerdicts({}); setFirstVerdicts({}); setAttachmentActions({});
    setCompose(null); setSent([]); setComposeError('');
    memoria.recomecar(); setRodada(r => r + 1);
  };

  if (completed) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--color-success)' }} />
        <h1 className="text-2xl font-bold mb-2">{lessonTitle} — concluído!</h1>
        <p className="mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Você leu a caixa inteira, separou os golpes das mensagens verdadeiras, recusou o
          anexo que era um programa disfarçado e escreveu um e-mail completo.
        </p>
        <Link to={`/especialidade/${specialtyCode}`} className="btn-primary">Voltar para a Trilha</Link>
      </div>
    );
  }

  const mensagens: MensagemNaCaixa[] = [
    ...sent.map((e, i) => ({
      id: `enviada-${i}`, deNome: 'Você', de: EU, naLista: `Para: ${e.to}`,
      assunto: e.subject, corpo: e.body, para: [e.to], quando: 'agora',
      pasta: memoria.pastaDe(`enviada-${i}`, 'enviados'),
    })).reverse(),
    ...INBOX.map(m => ({
      id: m.id, deNome: m.fromName, de: m.from, assunto: m.subject, corpo: m.body,
      quando: m.quando, anexos: m.attachment ? [m.attachment.name] : undefined,
      pasta: memoria.pastaDe(m.id),
    })),
  ];

  return (
    <LaboratorioEmTelaCheia
      trilha={specialtyCode}
      voltarPara={`/especialidade/${specialtyCode}`}
      titulo={lessonTitle}
      programa="correio"
      tarefas={checks.map(c => ({
        id: c.id, titulo: c.label, detalhe: c.hint, onde: c.onde, passos: c.passos, feita: c.passed,
        andamento: c.andamento, dicas: c.dicas,
      }))}
      acoes={(
        <div className="flex flex-col gap-2">
          {allPassed && (
            <button onClick={handleComplete} disabled={saving} className="btn-primary text-sm w-full justify-center">
              {saving ? 'Salvando...' : 'Concluir o laboratório'}
            </button>
          )}
          <button onClick={recomecar} className="btn-secondary text-xs py-2 w-full justify-center inline-flex items-center gap-1">
            <RotateCcw className="w-3 h-3" /> Recomeçar a caixa de entrada
          </button>
        </div>
      )}
    >
      <style>{CSS_DO_CORREIO}</style>
      <style>{CSS_DO_MAILLAB}</style>
      <CaixaDeEntrada
        key={rodada}
        mensagens={mensagens}
        pastas={PASTAS}
        caixa={memoria}
        aviso={aviso}
        conta={{ nome: studentName, endereco: EU }}
        hoje={HOJE}
        aoEscrever={() => { setCompose({ to: '', subject: '', body: '' }); setComposeError(''); }}
        aoResponder={m => {
          setCompose({ to: m.de, subject: `Re: ${m.assunto}`, body: '' });
          setComposeError('');
        }}
        aoEncaminhar={m => {
          setCompose({ to: '', subject: `Enc: ${m.assunto}`, body: `\n\n--- Mensagem encaminhada ---\nDe: ${m.deNome} <${m.de}>\n\n${m.corpo}` });
          setComposeError('');
        }}
        aoAbrir={m => setOpened(p => ({ ...p, [m.id]: true }))}
        aoAbrirAnexo={m => {
          const msg = INBOX.find(x => x.id === m.id);
          if (msg) openAttachment(msg);
        }}
        aoMover={(ids, para) => {
          const antes = { verdicts, firstVerdicts };
          const pastas = ids.map(id => [id, memoria.pastaDe(id)] as const);
          memoria.mover(ids, para);
          if (para === 'spam') {
            for (const id of ids) if (INBOX.some(m => m.id === id)) {
              setVerdicts(p => ({ ...p, [id]: true }));
              setFirstVerdicts(p => (id in p ? p : { ...p, [id]: true }));
            }
          }
          /* Desfazer devolve a pasta e o veredito; a primeira resposta, não —
             ela vale pelo que se respondeu primeiro, e desfazer não apaga isso. */
          return () => {
            setVerdicts(antes.verdicts);
            for (const [id, p] of pastas) memoria.mover([id], p);
          };
        }}
        vazia={p => (p === 'enviados' ? 'Nada enviado ainda.' : undefined)}
        rodapeDaMensagem={m => {
          const msg = INBOX.find(x => x.id === m.id);
          return msg ? (
            <MessagePanels
              message={msg}
              verdict={verdicts[msg.id]}
              attachmentAction={attachmentActions[msg.id]}
              onJudge={v => judge(msg.id, v)}
              onOpenAttachment={() => openAttachment(msg)}
              onRefuseAttachment={() => setAttachmentActions(p => ({ ...p, [msg.id]: 'recusou' }))}
              onResetAttachment={() => setAttachmentActions(p => {
                const next = { ...p };
                delete next[msg.id];
                return next;
              })}
            />
          ) : undefined;
        }}
      >
        {compose && (
          <JanelinhaDeEscrever titulo={compose.subject || 'Nova mensagem'} aoDescartar={() => setCompose(null)}>
            <CampoDeEndereco rotulo="Para" valor={compose.to}
              aoMudar={to => setCompose(c => c && ({ ...c, to }))} />
            <input className="co-campo" placeholder="Assunto" aria-label="Assunto" value={compose.subject}
              onChange={e => setCompose(c => c && ({ ...c, subject: e.target.value }))} />
            <CampoComOrtografia className="co-texto" rows={0} placeholder="Escreva a sua mensagem."
              rotulo="Corpo da mensagem" value={compose.body}
              onChange={body => setCompose(c => c && ({ ...c, body }))} />
            {composeError && <AvisoDoCorreio tom="ruim">{composeError}</AvisoDoCorreio>}
            <PeDeEscrever aoEnviar={handleSend} aoDescartar={() => setCompose(null)} />
          </JanelinhaDeEscrever>
        )}
      </CaixaDeEntrada>
    </LaboratorioEmTelaCheia>
  );
}

/* ── O que o exercício põe dentro da mensagem ─────────────────────────────── */

/* As decisões moram embaixo da mensagem, como o painel de análise da
   CC-ES005: a leitura crítica acontece onde a mensagem está. A folha delas é
   do exercício, e por isso mora aqui, e não em `correio.tsx`. */
const CSS_DO_MAILLAB = `
.cm-painel {
  margin: 22px 0 0 52px; padding: 14px 16px; border: 1px solid #DADCE0;
  border-radius: 12px; color: #202124; background: #FFFFFF;
}
.cm-painel + .cm-painel { margin-top: 12px; }
.cm-painel h3 { font-size: 14px; font-weight: 600; margin: 0 0 8px; color: #202124; display: flex; align-items: center; gap: 8px; }
.cm-painel[data-tom="certo"] { background: #E6F4EA; border-color: #A8D5B5; }
.cm-painel[data-tom="errado"] { background: #FCE8E6; border-color: #F0B4AE; }
.cm-acoes { display: flex; flex-wrap: wrap; gap: 8px; }
.cm-resposta { margin-top: 10px; font-size: 12.5px; line-height: 1.55; color: #3C4043; }
.cm-resposta strong { color: #202124; }
.cm-nome { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; word-break: break-all; }
@media (max-width: 720px) { .cm-painel { margin-left: 0; } }
`;

function MessagePanels({ message, verdict, attachmentAction, onJudge, onOpenAttachment, onRefuseAttachment, onResetAttachment }: {
  message: Message;
  verdict: boolean | undefined;
  attachmentAction: 'abriu' | 'recusou' | undefined;
  onJudge: (isPhishing: boolean) => void;
  onOpenAttachment: () => void;
  onRefuseAttachment: () => void;
  onResetAttachment: () => void;
}) {
  const answered = verdict !== undefined;
  const right = answered && verdict === message.phishing;
  const attachmentVerdict = useMemo(
    () => message.attachment ? assessDownload(message.attachment.name) : null,
    [message.attachment],
  );
  const attachmentRight = attachmentAction !== undefined && attachmentVerdict
    && (attachmentAction === 'abriu') === (attachmentVerdict.level !== 'perigoso');

  return (
    <>
      {message.attachment && attachmentVerdict && (
        <div className="cm-painel"
          data-tom={attachmentAction === undefined ? undefined : attachmentRight ? 'certo' : 'errado'}>
          <h3><Paperclip className="w-4 h-4" /> O que fazer com o anexo?</h3>
          <p className="cm-nome" style={{ fontSize: 13, marginBottom: 10 }}>{message.attachment.name}</p>
          {attachmentAction === undefined ? (
            <div className="cm-acoes">
              {/* The PDF is generated for real, so requirement 7.3 — "fazer o
                  download de um anexo e abri-lo" — is met by an actual file in
                  the student's downloads rather than by a flag. */}
              <button type="button" className="co-bt" onClick={onOpenAttachment}>
                <Paperclip className="w-4 h-4" />
                {message.attachment.name.endsWith('.pdf') ? 'Baixar e abrir' : 'Abrir anexo'}
              </button>
              <button type="button" className="co-bt" onClick={onRefuseAttachment}>
                <Trash2 className="w-4 h-4" /> Não abrir
              </button>
            </div>
          ) : (
            <div className="cm-resposta">
              <p><strong>{attachmentAction === 'abriu' ? 'Você abriu.' : 'Você recusou.'}</strong> {attachmentVerdict.message}</p>
              <button type="button" className="co-bt" style={{ marginTop: 8 }} onClick={onResetAttachment}>
                <RotateCcw className="w-4 h-4" /> Decidir de novo
              </button>
            </div>
          )}
        </div>
      )}

      {/* Asked on every message, not only the fraudulent ones — asking only there
          would announce the answer before the student read a word. */}
      <div className="cm-painel" data-tom={!answered ? undefined : right ? 'certo' : 'errado'}>
        <h3><ShieldAlert className="w-4 h-4" style={{ color: '#E37400' }} /> Esta mensagem é um golpe?</h3>
        <div className="cm-acoes">
          <button type="button" className={verdict === true ? 'co-bt primario' : 'co-bt'} onClick={() => onJudge(true)}>
            É golpe
          </button>
          <button type="button" className={verdict === false ? 'co-bt primario' : 'co-bt'} onClick={() => onJudge(false)}>
            É legítima
          </button>
        </div>

        {answered && (
          <div className="cm-resposta">
            <p><strong>{right ? 'Correto.' : 'Não é isso.'}</strong></p>
            {message.phishing ? (
              message.signals.map((s, i) => <p key={i}>• {s}</p>)
            ) : (
              <p>
                Remetente conhecido, assunto que faz sentido para você, nenhum pedido de
                dado nem de dinheiro, nenhuma pressa. É uma mensagem comum — e desconfiar
                de tudo também atrapalha.
              </p>
            )}
            {message.phishing && verdict === true && (
              <p style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <Reply className="w-3.5 h-3.5" style={{ flex: 'none', marginTop: 2 }} />
                O que fazer agora: não responder, não clicar, e deixar no Spam. Responder
                confirma que o seu endereço existe e está sendo lido.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}
