import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDivider } from '@angular/material/divider';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ROLE_LABELS } from '../../common/constants/user-roles.enum';
import {
  activeEntryOf,
  isNavGroup,
  NavEntry,
  NavGroup,
  navItemsFor,
} from '../../core/navigation/app-navigation';
import { UserData } from '../../modules/auth/dtos/login-response.dto';
import { AuthService } from '../../modules/auth/services/auth.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ThemeToggleComponent } from '../../shared/components/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-main-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    MatSidenavContainer,
    MatSidenav,
    MatSidenavContent,
    MatIcon,
    MatButton,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MatDivider,
    LogoComponent,
    ThemeToggleComponent,
  ],
  templateUrl: './main-layout.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './main-layout.component.scss',
})
export class MainLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly user = signal<UserData | null>(this.loadUser());

  /** Só as áreas que os papéis do usuário podem abrir, em grupos. */
  readonly menuItems = computed(() => navItemsFor(this.user()?.roles));
  readonly isGroup = isNavGroup;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Item e grupo da página atual. */
  readonly active = computed(() => activeEntryOf(this.menuItems(), this.url()));

  /**
   * Grupos que o usuário abriu (true) ou fechou (false). Sem escolha, fica
   * aberto só o grupo da página atual.
   */
  private readonly toggled = signal<ReadonlyMap<string, boolean>>(new Map());

  isOpen(group: NavGroup): boolean {
    return this.toggled().get(group.label) ?? this.active()?.group?.label === group.label;
  }

  toggle(group: NavGroup): void {
    const next = new Map(this.toggled());
    next.set(group.label, !this.isOpen(group));
    this.toggled.set(next);
  }

  isActive(entry: NavEntry): boolean {
    const active = this.active();
    if (!active) return false;
    return isNavGroup(entry) ? active.group === entry : active.item === entry;
  }

  /** Ex.: "Professor · Responsável". */
  getUserRole(): string {
    return (this.user()?.roles ?? [])
      .map((role) => ROLE_LABELS[role] ?? '')
      .filter(Boolean)
      .join(' · ');
  }

  logout(): void {
    this.authService.logout();
  }

  private loadUser(): UserData | null {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(environment.APP_USER_KEY);
    if (!raw) return null;
    try {
      const user = JSON.parse(raw) as UserData;
      return Array.isArray(user.roles) ? user : null;
    } catch {
      return null;
    }
  }
}
