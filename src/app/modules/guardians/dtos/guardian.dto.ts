import { StatusFilter } from '../../../common/dtos/status-filter';

export interface GuardianStudent {
  id: string;
  name: string;
  enrollmentCode: string;
  active: boolean;
  class: { id: string; name: string } | null;
  /** Parentesco: mãe, pai, avó... */
  relationship: string | null;
}

export interface GuardianDto {
  id: string;
  name: string;
  cpf: string | null;
  rg: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  active: boolean;
  /** Conta de login ligada ao responsável. null = sem acesso ao sistema. */
  userId: string | null;
  students: GuardianStudent[];
  createdAt: string;
  updatedAt: string;
}

export interface GuardianStudentLink {
  studentId: string;
  relationship: string | null;
}

/** Campos opcionais vazios vão como null, para limpar o valor ao editar. */
export interface GuardianPayload {
  name: string;
  cpf: string | null;
  rg: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  /** Lista completa: substitui os alunos atuais. */
  students: GuardianStudentLink[];
}

export interface GuardianFilters {
  status?: StatusFilter;
  search?: string | null;
}
