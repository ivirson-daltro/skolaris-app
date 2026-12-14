import type {
  BillSituation,
  BillStatus,
  PaymentMethod,
  SituationFilter,
  SituationTotal,
} from '../../common/constants/bills';

export type CashType = 'ENTRADA' | 'SAIDA';
export type CashOrigin = 'manual' | 'tuition' | 'payable' | 'teacher_payment';

export interface CashEntryDto {
  id: string;
  type: CashType;
  date: string;
  amount: number;
  description: string | null;
  category: string | null;
  paymentMethod: PaymentMethod | null;
  origin: CashOrigin;
  monthlyFeeId: string | null;
  payableId: string | null;
  teacherPaymentId: string | null;
}

export interface CashFlowDto {
  items: CashEntryDto[];
  openingBalance: number;
  income: number;
  expense: number;
  closingBalance: number;
  categories: string[];
}

export interface CashFlowFilters {
  from: string;
  to: string;
  type?: CashType | null;
  category?: string | null;
  search?: string | null;
}

export interface CashEntryPayload {
  type: CashType;
  date: string;
  amount: number;
  description: string;
  category?: string | null;
  paymentMethod?: PaymentMethod | null;
}

export interface FinanceReportDto {
  year: number;
  months: { month: string; income: number; expense: number; balance: number }[];
  categories: { type: CashType; category: string; amount: number }[];
  totals: { income: number; expense: number; balance: number };
  open: { receivable: number; payable: number; teacherPayments: number };
}

interface BillBase {
  id: string;
  dueDate: string;
  amount: number;
  status: BillStatus;
  situation: BillSituation;
  paymentDate: string | null;
  paidAmount: number | null;
  paymentMethod: PaymentMethod | null;
  canceledAt: string | null;
  cancelReason: string | null;
}

export interface PayableDto extends BillBase {
  description: string;
  supplier: string | null;
  category: string | null;
}

export interface PayablePayload {
  description: string;
  supplier?: string | null;
  category?: string | null;
  amount: number;
  dueDate: string;
}

export interface BillList<T> {
  items: T[];
  summary: Record<BillSituation, SituationTotal>;
}

export interface BillFilters {
  status?: SituationFilter;
  month?: string | null;
  year?: number | null;
  search?: string | null;
  category?: string | null;
  teacherId?: string | null;
}

export type ContractType = 'EMPLOYEE' | 'CONTRACTOR' | 'FREELANCER' | 'INTERN';

export const CONTRACT_TYPE_OPTIONS: { value: ContractType; label: string }[] = [
  { value: 'EMPLOYEE', label: 'CLT' },
  { value: 'CONTRACTOR', label: 'Prestador (PJ)' },
  { value: 'FREELANCER', label: 'Autônomo' },
  { value: 'INTERN', label: 'Estágio' },
];

export const CONTRACT_TYPE_LABELS = Object.fromEntries(
  CONTRACT_TYPE_OPTIONS.map((o) => [o.value, o.label]),
) as Record<ContractType, string>;

export interface ContractDto {
  id: string;
  teacherId: string;
  type: ContractType;
  hireDate: string;
  endDate: string | null;
  baseSalary: number;
  weeklyHours: number | null;
  paymentMethod: PaymentMethod | null;
  paymentDay: number | null;
  benefits: string | null;
  notes: string | null;
  active: boolean;
}

export interface ContractPayload {
  teacherId: string;
  type: ContractType;
  hireDate: string;
  endDate?: string | null;
  baseSalary: number;
  weeklyHours?: number | null;
  paymentMethod?: PaymentMethod | null;
  paymentDay?: number | null;
  benefits?: string | null;
  notes?: string | null;
}

export interface TeacherFinanceDto {
  id: string;
  name: string;
  active: boolean;
  contract: ContractDto | null;
  openCount: number;
  openAmount: number;
  lateCount: number;
}

export interface TeacherPaymentDto extends BillBase {
  referenceMonth: string;
  description: string | null;
  contractId: string;
  teacher: { id: string; name: string };
}

export interface TeacherPaymentPayload {
  contractId?: string;
  referenceMonth?: string;
  dueDate: string;
  amount: number;
  description?: string | null;
}

export interface GenerateResult {
  contracts: number;
  created: number;
  skipped: number;
  preview: boolean;
}

export const ORIGIN_LABELS: Record<CashOrigin, string> = {
  manual: 'Lançamento manual',
  tuition: 'Mensalidade',
  payable: 'Conta a pagar',
  teacher_payment: 'Pagamento de professor',
};
