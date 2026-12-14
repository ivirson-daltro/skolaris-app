export type MaskType = 'cpf' | 'cnpj' | 'phone' | 'cep';

/** "0" é um dígito; o resto é literal. */
const PATTERNS: Record<MaskType, string> = {
  cpf: '000.000.000-00',
  cnpj: '00.000.000/0000-00',
  phone: '(00) 0 0000-0000',
  cep: '00000-000',
};

/** Telefone fixo (10 dígitos), usado só quando o número está completo. */
const LANDLINE_PATTERN = '(00) 0000-0000';

export function onlyDigits(value: unknown): string {
  return value == null ? '' : String(value).replace(/\D/g, '');
}

/** Quantidade de dígitos que a máscara aceita. */
export function maskMaxDigits(type: MaskType): number {
  return PATTERNS[type].replace(/[^0]/g, '').length;
}

/**
 * Formata os dígitos com a máscara. `complete` indica que a digitação
 * terminou: aí um telefone de 10 dígitos vira fixo, (00) 0000-0000.
 */
export function formatMask(value: unknown, type: MaskType, complete = false): string {
  const digits = onlyDigits(value).slice(0, maskMaxDigits(type));
  const pattern =
    type === 'phone' && complete && digits.length === 10 ? LANDLINE_PATTERN : PATTERNS[type];

  let result = '';
  let next = 0;
  for (const char of pattern) {
    if (next >= digits.length) break;
    result += char === '0' ? digits[next++] : char;
  }
  return result;
}

/** Até R$ 9.999.999.999,99. */
const MONEY_MAX_DIGITS = 12;

/**
 * Valor monetário a partir do que foi digitado, como numa caixa
 * registradora: os dígitos entram pelos centavos ("1" → 0,01; "150" → 1,50).
 * Sem dígitos (ou só zeros), null.
 */
export function moneyFromDigits(value: unknown): number | null {
  const digits = onlyDigits(value).replace(/^0+/, '').slice(0, MONEY_MAX_DIGITS);
  return digits ? Number(digits) / 100 : null;
}

/** 1234.5 → "1.234,50"; null → "". */
export function formatMoneyInput(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '';
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value));
}
