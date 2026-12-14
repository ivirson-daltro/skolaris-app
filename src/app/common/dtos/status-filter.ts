/** Filtro de situação das listas de cadastro (alunos, responsáveis...). */
export type StatusFilter = 'active' | 'inactive' | 'all';

export const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
  { value: 'all', label: 'Todos' },
];

/** Parâmetros de situação aceitos pela API (active / includeInactive). */
export function statusParams(status: StatusFilter = 'active'): Record<string, string> {
  if (status === 'all') return { includeInactive: 'true' };
  return { active: String(status === 'active') };
}
