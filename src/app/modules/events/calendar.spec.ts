import { addMonths, monthGrid } from './calendar';
import { eventTime, happensOn } from './event.dto';

describe('calendar', () => {
  it('covers the month in whole weeks, Sunday first', () => {
    // Março de 2026 começa num domingo e termina numa terça.
    const weeks = monthGrid('2026-03');
    expect(weeks[0][0]).toEqual({ date: '2026-03-01', day: 1, inMonth: true });
    expect(weeks).toHaveLength(5);
    expect(weeks[4][6]).toEqual({ date: '2026-04-04', day: 4, inMonth: false });
    expect(weeks.every((w) => w.length === 7)).toBe(true);

    // Fevereiro de 2026 começa num domingo: 4 semanas.
    expect(monthGrid('2026-02')).toHaveLength(4);
    // Maio de 2026 começa numa sexta: a grade começa em 26/04.
    expect(monthGrid('2026-05')[0][0].date).toBe('2026-04-26');
  });

  it('moves between months and years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });

  it('knows on which days an event happens and its time', () => {
    const event = { startDate: '2026-03-10', endDate: '2026-03-12' };
    expect(happensOn(event, '2026-03-09')).toBe(false);
    expect(happensOn(event, '2026-03-11')).toBe(true);
    expect(happensOn({ startDate: '2026-03-10', endDate: null }, '2026-03-10')).toBe(true);
    expect(eventTime({ startTime: '19:00', endTime: '21:00' })).toBe('19:00 às 21:00');
    expect(eventTime({ startTime: null, endTime: null })).toBe('');
  });
});
