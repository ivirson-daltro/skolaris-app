import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/** O que o convidado vê antes de aceitar. */
export interface InvitationPreview {
  email: string;
  schoolName: string;
  contactName: string;
  expiresAt: string;
  /** Já existe conta com o email: o convidado entra antes de aceitar. */
  hasAccount: boolean;
}

export interface AcceptInvitationPayload {
  name?: string;
  password?: string;
  schoolName?: string;
}

/** Endpoints públicos do convite (só funcionam com o token do link). */
@Injectable({ providedIn: 'root' })
export class InviteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/invitations`;

  preview(token: string): Observable<InvitationPreview> {
    return this.http.get<InvitationPreview>(`${this.apiUrl}/${encodeURIComponent(token)}`);
  }

  /**
   * Com sessão aberta, o interceptor manda o token e a API usa a conta
   * logada. Sem sessão, a API cria a conta com nome e senha.
   */
  accept(
    token: string,
    payload: AcceptInvitationPayload,
  ): Observable<{ schoolId: string; createdAccount: boolean }> {
    return this.http.post<{ schoolId: string; createdAccount: boolean }>(
      `${this.apiUrl}/${encodeURIComponent(token)}/accept`,
      payload,
    );
  }
}
