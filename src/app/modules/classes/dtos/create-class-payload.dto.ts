export interface CreateClassDto {
  name: string;
  grade: number;
  schoolYear: number;
  shiftId: string;
  homeroomTeacherId: string | null;
  active?: boolean;
}
