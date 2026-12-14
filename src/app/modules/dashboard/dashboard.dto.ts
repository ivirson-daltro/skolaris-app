import { InboxItem } from '../announcements/announcement.dto';
import { EventDto } from '../events/event.dto';
import { MyChildDto } from '../my-children/my-child.dto';

export interface Totals {
  count: number;
  amount: number;
}

export interface DueSummary {
  late: Totals;
  upcoming: Totals;
}

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'blocked';

/** Cada bloco vem só para os papéis que podem vê-lo (senão, null). */
export interface DashboardDto {
  today: string;
  subscription: {
    plan: string;
    status: SubscriptionStatus;
    trialEndsAt: string | null;
    trialDaysLeft: number | null;
  } | null;
  overview: {
    students: number;
    classes: number;
    schoolYear: number;
    teachers: number;
    guardiansWithoutLogin: number;
  } | null;
  finance: {
    month: string;
    income: number;
    expense: number;
    balance: number;
    tuition: { open: Totals; late: Totals };
    payables: DueSummary;
    teacherPayments: DueSummary;
  } | null;
  myClasses:
    | {
        id: string;
        name: string;
        schoolYear: number;
        studentsCount: number;
        isHomeroom: boolean;
      }[]
    | null;
  myChildren: MyChildDto[] | null;
  events: EventDto[];
  announcements: {
    unread: number;
    latest: InboxItem[];
    drafts: number | null;
    lastSent: {
      id: string;
      title: string;
      sentAt: string | null;
      recipientsCount: number;
      readCount: number;
    } | null;
  };
}

export interface Banner {
  tone: 'info' | 'warning' | 'danger';
  icon: string;
  text: string;
}

/** Aviso de assinatura no topo (só administrador), ou null. */
export function subscriptionBanner(sub: DashboardDto['subscription']): Banner | null {
  if (!sub) return null;
  switch (sub.status) {
    case 'trialing': {
      const days = sub.trialDaysLeft;
      if (days === null) return null;
      if (days < 0) {
        return { tone: 'danger', icon: 'timer_off', text: 'O período de teste terminou.' };
      }
      const when = days === 0 ? 'hoje' : days === 1 ? 'amanhã' : `em ${days} dias`;
      return {
        tone: days <= 3 ? 'warning' : 'info',
        icon: 'timer',
        text: `Período de teste: termina ${when}.`,
      };
    }
    case 'past_due':
      return {
        tone: 'warning',
        icon: 'credit_card_off',
        text: 'Pagamento da assinatura pendente. Regularize para evitar o bloqueio.',
      };
    case 'blocked':
      return {
        tone: 'danger',
        icon: 'block',
        text: 'Assinatura bloqueada por falta de pagamento.',
      };
    case 'canceled':
      return { tone: 'danger', icon: 'cancel', text: 'Assinatura cancelada.' };
    default:
      return null;
  }
}
