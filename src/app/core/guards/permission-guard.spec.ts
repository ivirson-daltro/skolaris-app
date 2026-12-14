import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { of, throwError } from 'rxjs';

import { homeRedirectGuard, permissionGuard } from './permission-guard';
import { AuthService } from '../../modules/auth/services/auth.service';

describe('permissionGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => permissionGuard(...guardParameters));

  let router: Router;
  let authenticated: boolean;
  let storedRoles: string[] | null;
  let apiUser: { roles: string[] } | null;
  let loaded: boolean;

  function createRouteSnapshot(data: Record<string, unknown> = {}): ActivatedRouteSnapshot {
    return { data } as ActivatedRouteSnapshot;
  }

  function createStateSnapshot(url: string): RouterStateSnapshot {
    return { url } as RouterStateSnapshot;
  }

  beforeEach(() => {
    authenticated = false;
    storedRoles = null;
    apiUser = null;
    loaded = false;

    const authServiceMock = {
      isAuthenticated: () => Promise.resolve(authenticated),
      getUser: () => (storedRoles !== null || loaded ? { roles: storedRoles ?? [] } : null),
      getUserRoles: () => storedRoles ?? [],
      loadCurrentUser: () => {
        if (!apiUser) return throwError(() => new Error('401'));
        storedRoles = apiUser.roles;
        loaded = true;
        return of(apiUser);
      },
      hasAnyRole: (roles: string[]) =>
        roles.some((r) => (storedRoles ?? []).includes(r.toLowerCase())),
    };

    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authServiceMock }],
    });

    router = TestBed.inject(Router);
  });

  it('should redirect to login when user is not authenticated', async () => {
    const result = await executeGuard(createRouteSnapshot(), createStateSnapshot('/teachers'));

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login?returnUrl=%2Fteachers');
  });

  it('should allow authenticated user when route has no role requirement', async () => {
    authenticated = true;
    storedRoles = ['teacher'];

    const result = await executeGuard(createRouteSnapshot(), createStateSnapshot('/dashboard'));

    expect(result).toBe(true);
  });

  it('should load the user from the API when the session has no stored user', async () => {
    authenticated = true;
    apiUser = { roles: ['admin'] };

    const result = await executeGuard(
      createRouteSnapshot({ roles: ['ADMIN'] }),
      createStateSnapshot('/settings'),
    );

    expect(result).toBe(true);
  });

  it('should redirect to login when the API rejects the session', async () => {
    authenticated = true;

    const result = await executeGuard(createRouteSnapshot(), createStateSnapshot('/dashboard'));

    expect(router.serializeUrl(result as UrlTree)).toBe('/auth/login?returnUrl=%2Fdashboard');
  });

  it('should allow authenticated user with required role', async () => {
    authenticated = true;
    storedRoles = ['admin'];

    const result = await executeGuard(
      createRouteSnapshot({ roles: ['SUPER_ADMIN', 'ADMIN'] }),
      createStateSnapshot('/settings'),
    );

    expect(result).toBe(true);
  });

  it('should show the no-access page when user role is not allowed', async () => {
    authenticated = true;
    storedRoles = ['teacher'];

    const result = await executeGuard(
      createRouteSnapshot({ roles: ['SUPER_ADMIN', 'ADMIN'] }),
      createStateSnapshot('/settings'),
    );

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/no-access?reason=forbidden');
  });

  it('should show the no-access page when the account has no school role', async () => {
    authenticated = true;
    apiUser = { roles: [] };

    const result = await executeGuard(createRouteSnapshot(), createStateSnapshot('/dashboard'));

    expect(router.serializeUrl(result as UrlTree)).toBe('/no-access');
  });

  it('should send each role to its home page', async () => {
    authenticated = true;
    const home = (...roles: string[]) => {
      storedRoles = roles;
      return TestBed.runInInjectionContext(() =>
        homeRedirectGuard(createRouteSnapshot(), createStateSnapshot('/')),
      ) as Promise<UrlTree>;
    };

    expect(router.serializeUrl(await home('super_admin'))).toBe('/admin/schools');
    expect(router.serializeUrl(await home('finance'))).toBe('/dashboard');
    expect(router.serializeUrl(await home('teacher', 'guardian'))).toBe('/dashboard');
  });

  it('should allow a route when any of the user roles is allowed', async () => {
    authenticated = true;
    storedRoles = ['teacher', 'guardian'];

    const result = await executeGuard(
      createRouteSnapshot({ roles: ['guardian'] }),
      createStateSnapshot('/my-children'),
    );

    expect(result).toBe(true);
  });
});
