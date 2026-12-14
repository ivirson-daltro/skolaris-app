export interface ClassAssignmentDto {
  id: string;
  subject: { id: string; name: string; workload: number | null } | null;
  teacher: { id: string; name: string; active: boolean } | null;
}

export interface ClassAssignmentItem {
  subjectId: string;
  teacherId: string | null;
}
