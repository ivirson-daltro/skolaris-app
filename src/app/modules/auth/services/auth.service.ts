import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AuthError } from '@supabase/supabase-js';
import { catchError, from, map, Observable, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { MessageDto } from '../../../common/dtos/message.dto';
import { SupabaseService } from '../../../core/services/supabase.service';
import { UserData } from '../dtos/login-response.dto';
import { UserCredentials } from '../dtos/user-credentials.dto';

const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'Email ou senha incorretos',
  email_not_confirmed: 'Confirme seu email antes de entrar',
  user_banned: 'Usuário inativo',
  over_request_rate_limit: 'Muitas tentativas. Aguarde alguns minutos.',
  over_email_send_rate_limit: 'Muitos emails enviados. Aguarde alguns minutos.',
  same_password: 'A nova senha precisa ser diferente da atual',
  weak_password: 'Senha fraca. Use uma senha mais forte.',
};

/**
 * Login, sessão e senha ficam no Supabase Auth. Depois do login, a API diz
 * a escola e os papéis do usuário (GET /auth/me).
 *
 * Os erros são devolvidos como HttpErrorResponse com error.message, o mesmo
 * formato dos erros da API, para as telas tratarem tudo igual.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly supabase = inject(SupabaseService).client;
  private readonly apiUrl = environment.apiUrl;

  login(userCredentials: UserCredentials): Observable<UserData> {
    return from(
      this.supabase.auth.signInWithPassword({
        email: userCredentials.email,
        password: userCredentials.password,
      }),
    ).pipe(
      switchMap(({ error }) => {
        if (error) return throwError(() => this.toHttpError(error));
        return this.loadCurrentUser().pipe(
          // Logou no Supabase, mas a API recusou (ex.: usuário desativado).
          catchError((apiError) => {
            this.clearSession();
            return throwError(() => apiError);
          }),
        );
      }),
    );
  }

  /** Busca escola e papéis na API e guarda para o menu e os guards. */
  loadCurrentUser(): Observable<UserData> {
    return this.http
      .get<UserData>(`${this.apiUrl}/auth/me`)
      .pipe(tap((user) => localStorage.setItem(environment.APP_USER_KEY, JSON.stringify(user))));
  }

  forgotPassword(email: string): Observable<MessageDto> {
    return from(
      this.supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      }),
    ).pipe(
      map(({ error }) => {
        if (error) throw this.toHttpError(error);
        // Mesma resposta exista ou não a conta, para não revelar emails.
        return {
          message:
            'Se o email estiver cadastrado, você vai receber um link para redefinir a senha.',
        } as MessageDto;
      }),
    );
  }

  /** true quando a página foi aberta pelo link de redefinição de senha. */
  async hasRecoverySession(): Promise<boolean> {
    const { data } = await this.supabase.auth.getSession();
    return !!data.session;
  }

  resetPassword(password: string): Observable<MessageDto> {
    return from(this.supabase.auth.updateUser({ password })).pipe(
      switchMap(({ error }) => {
        if (error) return throwError(() => this.toHttpError(error));
        // Encerra a sessão de recuperação: a pessoa entra de novo com a senha nova.
        return from(this.clearSession()).pipe(
          map(() => ({ message: 'Senha redefinida com sucesso' }) as MessageDto),
        );
      }),
    );
  }

  /** Email da sessão atual do Supabase, se houver. */
  async sessionEmail(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    return data.session?.user.email ?? null;
  }

  /** Encerra a sessão sem sair da página (ex.: aceitar convite com outra conta). */
  signOutQuietly(): Promise<void> {
    return this.clearSession();
  }

  /** Token de acesso atual. O supabase-js renova sozinho quando expira. */
  async getAccessToken(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    return data.session?.access_token ?? null;
  }

  async isAuthenticated(): Promise<boolean> {
    return !!(await this.getAccessToken());
  }

  getUser(): UserData | null {
    const rawUser = localStorage.getItem(environment.APP_USER_KEY);
    if (!rawUser) {
      return null;
    }

    try {
      const user = JSON.parse(rawUser) as UserData;
      // Dado salvo por uma versão antiga (um papel só): busca de novo na API.
      return Array.isArray(user.roles) ? user : null;
    } catch {
      return null;
    }
  }

  /** Papéis do usuário logado, em minúsculas (admin, teacher...). */
  getUserRoles(): string[] {
    return (this.getUser()?.roles ?? []).map((role) => role.toLowerCase());
  }

  /** true se o usuário tem pelo menos um dos papéis. */
  hasAnyRole(roles: string[]): boolean {
    const userRoles = this.getUserRoles();
    return roles.some((role) => userRoles.includes(role.toLowerCase()));
  }

  logout(): void {
    void this.clearSession();
    this.router.navigate(['/auth/login']);
  }

  private async clearSession(): Promise<void> {
    localStorage.removeItem(environment.APP_USER_KEY);
    await this.supabase.auth.signOut();
  }

  private toHttpError(error: AuthError): HttpErrorResponse {
    let message = AUTH_ERRORS[error.code ?? ''];

    if (!message) {
      // Erro inesperado: registra o detalhe para quem estiver depurando.
      console.error('[Supabase Auth]', error);
      message = /api key/i.test(error.message)
        ? 'Configuração do Supabase inválida: confira supabasePublishableKey no environment.'
        : 'Não foi possível concluir. Tente novamente.';
    }

    return new HttpErrorResponse({ status: error.status ?? 400, error: { message } });
  }
}
