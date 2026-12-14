import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { homeFor } from '../../core/navigation/app-navigation';
import { AuthService } from '../auth/services/auth.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';

/**
 * Sem acesso. Dois casos:
 *  - a conta não tem escola nem papel (ou o acesso foi desativado);
 *  - nenhum dos papéis pode abrir a página pedida (?reason=forbidden).
 */
@Component({
  selector: 'app-no-access',
  imports: [MatButtonModule, MatIcon, RouterLink, LogoComponent],
  templateUrl: './no-access.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './no-access.component.scss',
})
export class NoAccessComponent {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  private readonly reason = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('reason'))),
  );

  readonly user = this.authService.getUser();
  readonly hasRole = !!this.user?.roles.length;
  readonly home = homeFor(this.user?.roles);

  readonly forbidden = computed(() => this.hasRole && this.reason() === 'forbidden');

  logout(): void {
    this.authService.logout();
  }
}
