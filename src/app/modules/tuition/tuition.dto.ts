import type {
  BillSituation,
  BillStatus,
  PaymentMethod,
  SituationFilter,
  SituationTotal,
} from '../../common/constants/bills';

export type FeeStatus = BillStatus;
/** Situação mostrada: "late" = pendente com vencimento passado. */
export type FeeSituation = BillSituation;
export type { PaymentMethod, SituationFilter, SituationTotal };
export {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  SITUATION_FILTER_OPTIONS,
  SITUATION_LABELS,
} from '../../common/constants/bills';
export type { PayPayload } from '../../common/constants/bills';
export {
  formatDate,
  formatMoney,
  formatMonth,
  MONTH_NAMES,
  todayIso,
} from '../../shared/utils/format';

export interface TuitionDto {
  id: string;
  /** Primeiro dia do mês de referência (AAAA-MM-01). */
  referenceMonth: string;
  dueDate: string;
  amount: number;
  description: string | null;
  status: FeeStatus;
  situation: FeeSituation;
  paymentDate: string | null;
  paidAmount: number | null;
  paymentMethod: PaymentMethod | null;
  canceledAt: string | null;
  cancelReason: string | null;
  student: {
    id: string;
    name: string;
    enrollmentCode: string;
    active: boolean;
    class: { id: string; name: string } | null;
  };
}

export interface TuitionListDto {
  items: TuitionDto[];
  summary: Record<FeeSituation, SituationTotal>;
}

export interface TuitionFilters {
  status?: SituationFilter;
  /** AAAA-MM. Sem mês, o ano inteiro. */
  month?: string | null;
  year?: number | null;
  classId?: string | null;
  search?: string | null;
}

export interface TuitionPayload {
  studentId?: string;
  referenceMonth: string;
  dueDate: string;
  amount: number;
  description?: string | null;
}

export interface BatchPayload {
  classId: string | null;
  fromMonth: string;
  toMonth: string;
  dueDay: number;
  amount: number;
  description?: string | null;
  preview?: boolean;
}

export interface BatchResult {
  students: number;
  months: number;
  created: number;
  skipped: number;
  preview: boolean;
}

