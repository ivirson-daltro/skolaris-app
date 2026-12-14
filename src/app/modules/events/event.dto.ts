export interface EventDto {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  /** AAAA-MM-DD */
  startDate: string;
  /** Vazio: um dia só. */
  endDate: string | null;
  /** HH:MM; vazios: dia inteiro. */
  startTime: string | null;
  endTime: string | null;
  /** Vazio: escola inteira. */
  class: { id: string; name: string } | null;
}

export interface EventPayload {
  title: string;
  description?: string | null;
  location?: string | null;
  startDate: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  classId?: string | null;
}

/** "19:00" ou "19:00 às 21:00"; vazio para dia inteiro. */
export function eventTime(event: Pick<EventDto, 'startTime' | 'endTime'>): string {
  if (!event.startTime) return '';
  return event.endTime ? `${event.startTime} às ${event.endTime}` : event.startTime;
}

/** O evento acontece nesse dia (AAAA-MM-DD)? */
export function happensOn(event: Pick<EventDto, 'startDate' | 'endDate'>, day: string): boolean {
  return event.startDate <= day && (event.endDate ?? event.startDate) >= day;
}
