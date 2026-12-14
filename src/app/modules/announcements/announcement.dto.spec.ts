import { whatsappUrl } from './announcement.dto';

describe('whatsappUrl', () => {
  it('adds Brazil country code and the message', () => {
    const url = whatsappUrl('(11) 9 8765-4321', 'Aviso', 'Sem aula amanhã');
    expect(url).toBe(
      `https://wa.me/5511987654321?text=${encodeURIComponent('*Aviso*\n\nSem aula amanhã')}`,
    );
  });

  it('keeps numbers that already have a country code', () => {
    expect(whatsappUrl('5511987654321', 'a', 'b')).toContain('wa.me/5511987654321?');
  });

  it('returns null without a usable phone', () => {
    expect(whatsappUrl(null, 'a', 'b')).toBeNull();
    expect(whatsappUrl('1234', 'a', 'b')).toBeNull();
  });
});
