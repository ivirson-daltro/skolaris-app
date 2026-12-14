import { formatDate, formatMoney, formatMonth, todayIso } from './tuition.dto';

describe('tuition formatting', () => {
  it('formats money, dates and months in Brazilian format', () => {
    expect(formatMoney(1450.5).replace(/\s/g, ' ')).toBe('R$ 1.450,50');
    expect(formatMoney(null)).toBe('—');
    expect(formatDate('2026-03-01')).toBe('01/03/2026');
    expect(formatDate(null)).toBe('—');
    expect(formatMonth('2026-03-01')).toBe('03/2026');
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
