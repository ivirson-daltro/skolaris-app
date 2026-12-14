/** Situações de cobranças e contas (mensalidades, contas a pagar, professores). */
export type BillStatus = 'PENDING' | 'PAID' | 'CANCELED';

/** "late" = pendente com vencimento passado. */
export type BillSituation = 'pending' | 'late' | 'paid' | 'canceled';

export type SituationFilter = 'all' | 'open' | BillSituation;

export type PaymentMethod = 'PIX' | 'CASH' | 'CARD' | 'BOLETO' | 'TRANSFER' | 'OTHER';

export interface SituationTotal {
  count: number;
  amount: number;
}

export interface PayPayload {
  paymentDate: string;
  paidAmount?: number | null;
  paymentMethod: PaymentMethod;
}

export const SITUATION_LABELS: Record<BillSituation, string> = {
  pending: 'Pendente',
  late: 'Atrasada',
  paid: 'Paga',
  canceled: 'Cancelada',
};

/** Para contas no masculino (pagamentos de professor). */
export const SITUATION_LABELS_MASCULINE: Record<BillSituation, string> = {
  pending: 'Pendente',
  late: 'Atrasado',
  paid: 'Pago',
  canceled: 'Cancelado',
};

export const SITUATION_BADGES: Record<BillSituation, string> = {
  pending: 'badge-info',
  late: 'badge-danger',
  paid: 'badge-success',
  canceled: 'badge-warning',
};

export const SITUATION_FILTER_OPTIONS: { value: SituationFilter; label: string }[] = [
  { value: 'open', label: 'Em aberto' },
  { value: 'pending', label: 'Pendentes (a vencer)' },
  { value: 'late', label: 'Atrasadas' },
  { value: 'paid', label: 'Pagas' },
  { value: 'canceled', label: 'Canceladas' },
  { value: 'all', label: 'Todas' },
];

export const SITUATION_FILTER_OPTIONS_MASCULINE: { value: SituationFilter; label: string }[] = [
  { value: 'open', label: 'Em aberto' },
  { value: 'pending', label: 'Pendentes (a vencer)' },
  { value: 'late', label: 'Atrasados' },
  { value: 'paid', label: 'Pagos' },
  { value: 'canceled', label: 'Cancelados' },
  { value: 'all', label: 'Todos' },
];

export const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'PIX', label: 'Pix' },
  { value: 'CASH', label: 'Dinheiro' },
  { value: 'CARD', label: 'Cartão' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'TRANSFER', label: 'Transferência' },
  { value: 'OTHER', label: 'Outra' },
];

export const PAYMENT_METHOD_LABELS = Object.fromEntries(
  PAYMENT_METHOD_OPTIONS.map((o) => [o.value, o.label]),
) as Record<PaymentMethod, string>;

/** Sugestões de categoria (o campo aceita outro texto). */
export const INCOME_CATEGORIES = [
  'Mensalidades',
  'Matrículas',
  'Material escolar',
  'Eventos',
  'Outras receitas',
];

export const EXPENSE_CATEGORIES = [
  'Salários',
  'Aluguel',
  'Contas de consumo',
  'Material',
  'Manutenção',
  'Impostos',
  'Serviços',
  'Outras despesas',
];
