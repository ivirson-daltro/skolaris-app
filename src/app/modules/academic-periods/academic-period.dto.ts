export interface AcademicPeriodDto {
  id: string;
  schoolYear: number;
  name: string;
  /** Ordem dentro do ano. */
  position: number;
  startDate: string | null;
  endDate: string | null;
}

export interface AcademicPeriodPayload {
  schoolYear: number;
  name: string;
  position: number;
  startDate: string | null;
  endDate: string | null;
}

/** Períodos padrão que o administrador pode gerar de uma vez. */
export const PERIOD_PRESETS = [
  { count: 4, label: '4 bimestres' },
  { count: 3, label: '3 trimestres' },
  { count: 2, label: '2 semestres' },
] as const;

/** O período que contém a data (padrão: hoje), ou o primeiro do ano. */
export function currentPeriod<T extends AcademicPeriodDto>(
  periods: T[],
  today = new Date().toISOString().slice(0, 10),
): T | null {
  return (
    periods.find(
      (p) => p.startDate && p.endDate && p.startDate <= today && today <= p.endDate.slice(0, 10),
    ) ??
    periods[0] ??
    null
  );
}
