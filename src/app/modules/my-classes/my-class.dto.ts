export interface IdName {
  id: string;
  name: string;
}

export interface MyClassSubject {
  id: string;
  name: string;
  teacher: IdName | null;
  /** O professor logado leciona esta disciplina na turma. */
  mine: boolean;
}

export interface MyClassDto {
  id: string;
  name: string;
  grade: number | null;
  schoolYear: number;
  shift: IdName | null;
  homeroomTeacher: IdName | null;
  /** O professor logado é o regente: lança em todas as disciplinas. */
  isHomeroom: boolean;
  studentsCount: number;
  subjects: MyClassSubject[];
}

export interface MyClassesDto {
  /** null: o login não está ligado a um professor ativo da escola. */
  teacher: IdName | null;
  classes: MyClassDto[];
}
