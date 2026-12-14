import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../modules/auth/services/auth.service';
import { ToastService } from '../../shared/services/toast.service';

/** Envia o token de sessão do Supabase Auth em toda chamada à API. */
export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toastService = inject(ToastService);

  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  // Durante o login, quem trata o erro de /auth/me é a própria tela de login.
  const isLoginCheck = req.url.endsWith('/auth/me') && !authService.getUser();

  return from(authService.getAccessToken()).pipe(
    switchMap((token) => {
      const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

      return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status === 401 && !isLoginCheck) {
            authService.logout();
            toastService.error('Sessão expirada. Faça login novamente.');

            router.navigate(['/auth/login'], {
              queryParams: { returnUrl: router.url },
            });
          }

          return throwError(() => error);
        }),
      );
    }),
  );
};
