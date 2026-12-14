import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../modules/auth/services/auth.service';
import { homeFor } from '../navigation/app-navigation';

/**
 * Garante sessão e dados do usuário (escola e papel). Devolve o usuário ou
 * o redirecionamento para o login.
 */
async function ensureUser(url: string): Promise<UrlTree | null> {
  const authService = inject(AuthService);
  const router = inject(Router);
  const loginUrl = router.createUrlTree(['/auth/login'], {
    queryParams: { returnUrl: url },
  });

  if (!(await authService.isAuthenticated())) {
    return loginUrl;
  }

  // Sessão do Supabase sem os dados da escola (ex.: aba nova): busca na API.
  if (!authService.getUser()) {
    try {
      await firstValueFrom(authService.loadCurrentUser());
    } catch {
      return loginUrl;
    }
  }
  return null;
}

/**
 * Rotas internas: exige login e um papel. Se a rota tem data.roles, o
 * usuário precisa ter um dos papéis da lista; senão vai para a página de sem acesso.
 */
export const permissionGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const redirect = await ensureUser(state.url);
  if (redirect) return redirect;

  // Conta sem escola nem papel: não acessa nada interno.
  if (!authService.getUserRoles().length) {
    return router.createUrlTree(['/no-access']);
  }

  const requiredRoles = (route.data?.['roles'] as string[] | undefined) ?? [];
  if (requiredRoles.length === 0 || authService.hasAnyRole(requiredRoles)) {
    return true;
  }

  return router.createUrlTree(['/no-access'], { queryParams: { reason: 'forbidden' } });
};

/** Carrega o usuário se houver sessão, sem bloquear (página de sem acesso). */
export const loadUserGuard: CanActivateFn = async (_route, state) => {
  await ensureUser(state.url);
  return true;
};

/** Raiz do sistema: manda cada papel para a sua página inicial. */
export const homeRedirectGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const redirect = await ensureUser(state.url);
  if (redirect) return redirect;

  return router.parseUrl(homeFor(authService.getUserRoles()));
};
