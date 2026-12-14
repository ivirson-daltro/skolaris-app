export interface IdName {
  id: string;
  name: string;
}

/** Turma em que o usuário pode lançar, com as disciplinas permitidas. */
export interface LaunchOption {
  id: string;
  name: string;
  schoolYear: number;
  /** O usuário é o professor regente: lança em todas as disciplinas. */
  isHomeroom: boolean;
  subjects: IdName[];
}

export interface SheetRow {
  student: {
    id: string;
    name: string;
    enrollmentCode: string;
    active: boolean;
    /** false: saiu da turma, mas já tinha lançamento aqui. */
    inClass: boolean;
  };
  grade: number | null;
  attendance: number | null;
}

export interface SheetDto {
  class: { id: string; name: string; schoolYear: number };
  subject: IdName;
  period: { id: string; name: string; schoolYear: number };
  rows: SheetRow[];
}

export interface SheetEntry {
  studentId: string;
  /** null apaga o lançamento (se a frequência também for null). */
  grade: number | null;
  attendance: number | null;
}

export interface SaveSheetPayload {
  classId: string;
  subjectId: string;
  periodId: string;
  entries: SheetEntry[];
}

export interface ReportCardMark {
  periodId: string;
  grade: number | null;
  attendance: number | null;
}

export interface ReportCardSubject {
  subject: IdName;
  /** Na mesma ordem de `periods`. */
  marks: ReportCardMark[];
  average: number | null;
  attendance: number | null;
}

export interface ReportCardDto {
  school: { name: string };
  student: {
    id: string;
    name: string;
    enrollmentCode: string;
    birthDate: string;
    active: boolean;
  };
  class: { id: string; name: string; schoolYear: number } | null;
  schoolYear: number;
  availableYears: number[];
  periods: IdName[];
  subjects: ReportCardSubject[];
  overall: { average: number | null; attendance: number | null };
}
