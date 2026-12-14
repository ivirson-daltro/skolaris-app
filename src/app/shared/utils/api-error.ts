import { HttpErrorResponse } from '@angular/common/http';

/**
 * Mensagem para mostrar ao usuário a partir de um erro da API. A API devolve
 * { message: string } ou, em erros de validação, { message: string[] }.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const message = (error.error as { message?: string | string[] } | null)?.message;
    if (Array.isArray(message) && message.length) return message[0];
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}
