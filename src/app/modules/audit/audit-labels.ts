import { ROLE_LABELS } from '../../common/constants/user-roles.enum';
import { AuditAction, AuditEntry } from './audit.service';

/** Nome de cada tabela auditada, como aparece para a escola. */
export const TABLE_LABELS: Record<string, string> = {
  students: 'Aluno',
  guardians: 'Responsável',
  students_guardians: 'Vínculo aluno-responsável',
  teachers: 'Professor',
  teachers_subjects: 'Disciplina do professor',
  teachers_contracts: 'Contrato de professor',
  teachers_payments: 'Pagamento de professor',
  classes: 'Turma',
  class_assignments: 'Professor da turma',
  shifts: 'Turno',
  turnos: 'Turno',
  subjects: 'Disciplina',
  academic_periods: 'Período de avaliação',
  periods: 'Período',
  grades: 'Nota',
  monthly_fees: 'Mensalidade',
  payables: 'Conta a pagar',
  cash_flow: 'Lançamento de caixa',
  events: 'Evento',
  announcements: 'Comunicado',
  financial_settings: 'Configuração financeira',
  user_roles: 'Acesso de usuário',
  schools: 'Escola',
  invitations: 'Convite',
};

/** Tabelas oferecidas no filtro, em ordem alfabética do nome. */
export const TABLE_OPTIONS = Object.entries(TABLE_LABELS)
  .filter(([table]) => !['turnos', 'periods', 'invitations'].includes(table))
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

export const ACTION_LABELS: Record<AuditAction, string> = {
  INSERT: 'Inclusão',
  UPDATE: 'Alteração',
  DELETE: 'Exclusão',
};

/** Campos (já em camelCase, como a API devolve). */
const FIELD_LABELS: Record<string, string> = {
  name: 'Nome',
  cpf: 'CPF',
  rg: 'RG',
  phone: 'Telefone',
  email: 'Email',
  address: 'Endereço',
  active: 'Ativo',
  birthDate: 'Nascimento',
  enrollmentCode: 'Matrícula',
  registrationDate: 'Data da matrícula',
  classId: 'Turma',
  studentId: 'Aluno',
  guardianId: 'Responsável',
  teacherId: 'Professor',
  subjectId: 'Disciplina',
  periodId: 'Período',
  shiftId: 'Turno',
  contractId: 'Contrato',
  schoolYear: 'Ano letivo',
  homeroomTeacherId: 'Professor regente',
  grade: 'Série',
  workload: 'Carga horária',
  degree: 'Formação',
  expertise: 'Área de atuação',
  amount: 'Valor',
  dueDate: 'Vencimento',
  paymentDate: 'Pagamento',
  status: 'Situação',
  description: 'Descrição',
  supplier: 'Fornecedor',
  type: 'Tipo',
  date: 'Data',
  monthlyFeeId: 'Mensalidade',
  payableId: 'Conta a pagar',
  teacherPaymentId: 'Pagamento de professor',
  latePaymentInterest: 'Juros por atraso',
  earlyPaymentDiscount: 'Desconto por antecipação',
  defaultDueDate: 'Dia de vencimento',
  hireDate: 'Admissão',
  endDate: 'Término',
  startDate: 'Início',
  position: 'Ordem',
  weeklyHours: 'Horas semanais',
  baseSalary: 'Salário base',
  benefits: 'Benefícios',
  role: 'Perfil',
  userId: 'Usuário',
  primaryColor: 'Cor',
  plan: 'Plano',
  subscriptionStatus: 'Assinatura',
  trialEndsAt: 'Fim do teste',
  schoolName: 'Nome da escola',
  contactName: 'Contato',
  expiresAt: 'Validade',
  acceptedAt: 'Aceito em',
  acceptedBy: 'Aceito por',
  createdBy: 'Criado por',
  emailSentAt: 'Email enviado em',
  category: 'Categoria',
  paymentDay: 'Dia do pagamento',
  notes: 'Observações',
  paymentMethod: 'Forma de pagamento',
  paidAmount: 'Valor pago',
  title: 'Título',
  body: 'Mensagem',
  kind: 'Tipo',
  audience: 'Público',
  guardianIds: 'Responsáveis escolhidos',
  sentAt: 'Enviado em',
  sentBy: 'Enviado por',
  location: 'Local',
  startTime: 'Início',
  endTime: 'Término',
  id: 'Identificador',
};

/** O mesmo nome de campo com outro sentido em certas tabelas. */
const TABLE_FIELD_LABELS: Record<string, Record<string, string>> = {
  grades: { grade: 'Nota', attendance: 'Frequência (%)' },
  monthly_fees: {
    referenceMonth: 'Mês de referência',
    paidAmount: 'Valor pago',
    paymentMethod: 'Forma de pagamento',
    canceledAt: 'Cancelada em',
    cancelReason: 'Motivo do cancelamento',
  },
  payables: { canceledAt: 'Cancelada em', cancelReason: 'Motivo do cancelamento' },
  teachers_payments: {
    referenceMonth: 'Mês trabalhado',
    canceledAt: 'Cancelado em',
    cancelReason: 'Motivo do cancelamento',
  },
};

/** Campos que não ajudam a ler o histórico. */
const HIDDEN_FIELDS = new Set(['schoolId', 'createdAt', 'updatedAt']);

export function fieldLabel(table: string, field: string): string {
  return TABLE_FIELD_LABELS[table]?.[field] ?? FIELD_LABELS[field] ?? field;
}

export interface FieldChange {
  field: string;
  label: string;
  before: string;
  after: string;
}

/** Linhas "campo | antes | depois" de uma alteração. */
export function changesOf(entry: AuditEntry): FieldChange[] {
  const before = entry.oldData ?? {};
  const after = entry.newData ?? {};
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(
    (field) => !HIDDEN_FIELDS.has(field),
  );
  return fields
    .map((field) => ({
      field,
      label: fieldLabel(entry.tableName, field),
      before: entry.oldData ? formatValue(field, before[field]) : '',
      after: entry.newData ? formatValue(field, after[field]) : '',
    }))
    .sort((a, b) => (a.field === 'id' ? 1 : b.field === 'id' ? -1 : 0));
}

/** Resumo de uma linha da lista: quais campos mudaram. */
export function summaryOf(entry: AuditEntry): string {
  if (entry.action !== 'UPDATE') return '';
  return changesOf(entry)
    .map((change) => change.label)
    .join(', ');
}

const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function formatValue(field: string, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  if (field === 'role' && typeof value === 'string') return ROLE_LABELS[value] ?? value;
  if (typeof value === 'string') {
    if (ISO_DATE_TIME.test(value)) return new Date(value).toLocaleString('pt-BR');
    if (ISO_DATE.test(value)) return value.split('-').reverse().join('/');
    return value;
  }
  if (typeof value === 'number') return value.toLocaleString('pt-BR');
  return JSON.stringify(value);
}
