export interface IdName {
  id: string;
  name: string;
}

export interface MyChildDto {
  id: string;
  name: string;
  enrollmentCode: string;
  birthDate: string | null;
  active: boolean;
  /** Parentesco do responsável logado com o aluno. */
  relationship: string | null;
  class: {
    id: string;
    name: string;
    schoolYear: number;
    shift: IdName | null;
    homeroomTeacher: IdName | null;
  } | null;
  /** Mensalidades em aberto (pendentes e atrasadas). */
  tuition: { openCount: number; openAmount: number; lateCount: number };
}
