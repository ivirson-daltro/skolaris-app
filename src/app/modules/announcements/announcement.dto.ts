import { onlyDigits } from '../../shared/utils/masks';

export type AnnouncementKind = 'NOTICE' | 'CIRCULAR' | 'MESSAGE' | 'CHARGE_REMINDER';
export type Audience = 'SCHOOL' | 'CLASS' | 'GUARDIANS' | 'DEFAULTERS';
export type AnnouncementStatus = 'DRAFT' | 'SENT';

export const KIND_OPTIONS: { value: AnnouncementKind; label: string }[] = [
  { value: 'NOTICE', label: 'Aviso' },
  { value: 'CIRCULAR', label: 'Circular' },
  { value: 'MESSAGE', label: 'Recado' },
  { value: 'CHARGE_REMINDER', label: 'Lembrete de cobrança' },
];

export const KIND_LABELS = Object.fromEntries(
  KIND_OPTIONS.map((o) => [o.value, o.label]),
) as Record<AnnouncementKind, string>;

export const AUDIENCE_OPTIONS: { value: Audience; label: string; hint: string }[] = [
  {
    value: 'SCHOOL',
    label: 'Toda a escola',
    hint: 'Responsáveis de todos os alunos ativos. Professores e equipe também veem.',
  },
  { value: 'CLASS', label: 'Uma turma', hint: 'Responsáveis dos alunos ativos da turma.' },
  { value: 'GUARDIANS', label: 'Responsáveis escolhidos', hint: 'Só os que você marcar.' },
  {
    value: 'DEFAULTERS',
    label: 'Inadimplentes',
    hint: 'Responsáveis de alunos com mensalidade atrasada no momento do envio.',
  },
];

export const AUDIENCE_LABELS = Object.fromEntries(
  AUDIENCE_OPTIONS.map((o) => [o.value, o.label]),
) as Record<Audience, string>;

/** Texto sugerido para o lembrete de cobrança. */
export const CHARGE_REMINDER_TEXT = {
  title: 'Lembrete: mensalidade em atraso',
  body:
    'Olá! Consta em nosso sistema mensalidade em atraso do(a) aluno(a) sob sua responsabilidade.\n\n' +
    'Você pode conferir os valores e vencimentos em "Meus filhos" > "Mensalidades".\n\n' +
    'Se o pagamento já foi feito, por favor desconsidere esta mensagem ou envie o comprovante ' +
    'para a secretaria. Em caso de dúvida, estamos à disposição.',
};

export interface IdName {
  id: string;
  name: string;
}

export interface AnnouncementListItem {
  id: string;
  kind: AnnouncementKind;
  title: string;
  body: string;
  audience: Audience;
  class: IdName | null;
  status: AnnouncementStatus;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: IdName | null;
  recipientsCount: number;
  readCount: number;
}

export interface AnnouncementDetail extends Omit<
  AnnouncementListItem,
  'recipientsCount' | 'readCount'
> {
  guardianIds: string[];
  guardians: IdName[];
}

export interface Recipient {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  hasLogin: boolean;
  students: string[];
}

export interface SentRecipient extends Recipient {
  readAt: string | null;
  whatsappAt: string | null;
}

export interface InboxItem {
  id: string;
  kind: AnnouncementKind;
  title: string;
  body: string;
  sentAt: string;
  readAt: string | null;
  asGuardian: boolean;
}

export interface AudiencePayload {
  audience: Audience;
  classId?: string | null;
  guardianIds?: string[];
}

export interface AnnouncementPayload extends AudiencePayload {
  kind: AnnouncementKind;
  title: string;
  body: string;
  send?: boolean;
}

/**
 * Link do WhatsApp com a mensagem pronta para um responsável, ou null sem
 * telefone. Números sem DDI ganham o 55 (Brasil).
 */
export function whatsappUrl(phone: string | null, title: string, body: string): string | null {
  let digits = onlyDigits(phone);
  if (digits.length < 10) return null;
  if (digits.length <= 11) digits = `55${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(`*${title}*\n\n${body}`)}`;
}

/** "08/03/2026 14:05" no horário de Brasília. */
export function formatDateTime(value: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date(value))
    .replace(',', '');
}
