import { ShiftDto } from '../../shifts/dtos/shift.dto';

export interface ClassDto {
  id: string;
  name: string;
  grade: number;
  /** Ano letivo. */
  schoolYear: number;
  shiftId: string;
  shift?: ShiftDto;
  /** Professor regente (responsável pela turma), comum na educação infantil. */
  homeroomTeacher: { id: string; name: string; active: boolean } | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
