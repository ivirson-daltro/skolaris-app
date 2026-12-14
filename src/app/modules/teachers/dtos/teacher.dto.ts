export interface TeacherSubject {
  id: string;
  name: string;
}

export interface TeacherDto {
  id: string;
  name: string;
  cpf: string;
  email: string;
  rg: string | null;
  birthDate: string | null;
  phone: string | null;
  address: string | null;
  degree: string | null;
  expertise: string | null;
  active: boolean;
  /** Conta de login ligada ao professor. null = sem acesso ao sistema. */
  userId: string | null;
  subjects: TeacherSubject[];
  createdAt: string;
  updatedAt: string;
}

/** Campos opcionais vazios vão como null, para limpar o valor ao editar. */
export interface TeacherPayload {
  name: string;
  cpf: string;
  email: string;
  rg: string | null;
  birthDate: string | null;
  phone: string | null;
  address: string | null;
  degree: string | null;
  expertise: string | null;
  subjectIds: string[];
}

export const TEACHER_DEGREES = ['Graduação', 'Especialização', 'Mestrado', 'Doutorado'];
