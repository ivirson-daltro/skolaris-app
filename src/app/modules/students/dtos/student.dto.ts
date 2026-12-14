import { StatusFilter } from '../../../common/dtos/status-filter';

export interface StudentGuardian {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  active: boolean;
  /** Parentesco: mãe, pai, avó... */
  relationship: string | null;
}

export interface StudentDto {
  id: string;
  name: string;
  /** Matrícula. */
  enrollmentCode: string;
  birthDate: string;
  cpf: string | null;
  rg: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  classId: string | null;
  /** Data da matrícula. */
  registrationDate: string | null;
  active: boolean;
  class: { id: string; name: string; schoolYear: number } | null;
  guardians: StudentGuardian[];
  createdAt: string;
  updatedAt: string;
}

export interface StudentGuardianLink {
  guardianId: string;
  relationship: string | null;
}

/** Campos opcionais vazios vão como null, para limpar o valor ao editar. */
export interface StudentPayload {
  name: string;
  /** null: o sistema gera o próximo número do ano. */
  enrollmentCode: string | null;
  birthDate: string;
  cpf: string | null;
  rg: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  classId: string | null;
  registrationDate: string | null;
  /** Lista completa: substitui os responsáveis atuais. */
  guardians: StudentGuardianLink[];
}

export interface StudentFilters {
  status?: StatusFilter;
  classId?: string | null;
  search?: string | null;
}
