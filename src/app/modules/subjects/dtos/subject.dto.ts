export interface SubjectDto {
  id: string;
  name: string;
  /** Carga horária em horas. */
  workload: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubjectPayload {
  name: string;
  workload: number | null;
}
