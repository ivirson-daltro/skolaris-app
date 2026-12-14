import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { AuthService } from '../auth/services/auth.service';
import { InvitationPreview, InviteService } from './invite.service';

/**
 * Situações da tela:
 *  - signed-in: a sessão aberta é a do convidado; só confirmar.
 *  - other-account: há sessão de outra pessoa; sair antes.
 *  - login: o email já tem conta; entrar com a senha.
 *  - sign-up: o email não tem conta; criar com nome e senha.
 */
type Step = 'signed-in' | 'other-account' | 'login' | 'sign-up';

function samePassword(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { passwordMismatch: true } : null;
}

@Component({
  selector: 'app-invite',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIcon,
    RouterLink,
    DatePipe,
    LogoComponent,
  ],
  templateUrl: './invite.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './invite.component.scss',
})
export class InviteComponent implements OnInit {
  private readonly inviteService = inject(InviteService);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private token = '';

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly invitation = signal<InvitationPreview | null>(null);
  readonly sessionEmail = signal<string | null>(null);

  readonly step = computed<Step>(() => {
    const invitation = this.invitation();
    const session = this.sessionEmail();
    if (session && invitation && session.toLowerCase() === invitation.email.toLowerCase()) {
      return 'signed-in';
    }
    if (session) return 'other-account';
    return invitation?.hasAccount ? 'login' : 'sign-up';
  });

  readonly schoolName = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(2)],
  });

  readonly loginPassword = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });

  readonly signUp = new FormGroup(
    {
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2)],
      }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: samePassword },
  );

  async ngOnInit(): Promise<void> {
    this.token = this.route.snapshot.paramMap.get('token') ?? '';
    try {
      const invitation = await firstValueFrom(this.inviteService.preview(this.token));
      this.invitation.set(invitation);
      this.schoolName.setValue(invitation.schoolName);
      this.signUp.controls.name.setValue(invitation.contactName);
      this.sessionEmail.set(await this.authService.sessionEmail());
    } catch (err) {
      this.error.set(apiErrorMessage(err, 'Convite não encontrado'));
    } finally {
      this.loading.set(false);
    }
  }

  async signOut(): Promise<void> {
    await this.authService.signOutQuietly();
    this.sessionEmail.set(null);
  }

  /** Conta já existe: entra com a senha e aceita. */
  async loginAndAccept(): Promise<void> {
    if (this.schoolName.invalid || this.loginPassword.invalid) {
      this.schoolName.markAsTouched();
      this.loginPassword.markAsTouched();
      return;
    }
    await this.run(async () => {
      await firstValueFrom(
        this.authService.login({
          email: this.invitation()!.email,
          password: this.loginPassword.value,
        }),
      );
      await this.acceptWithSession();
    });
  }

  /** Sessão do convidado já aberta. */
  async acceptSignedIn(): Promise<void> {
    if (this.schoolName.invalid) {
      this.schoolName.markAsTouched();
      return;
    }
    await this.run(() => this.acceptWithSession());
  }

  /** Sem conta: cria a conta e a escola, e já entra. */
  async signUpAndAccept(): Promise<void> {
    if (this.schoolName.invalid || this.signUp.invalid) {
      this.schoolName.markAsTouched();
      this.signUp.markAllAsTouched();
      return;
    }
    const { name, password } = this.signUp.getRawValue();
    await this.run(async () => {
      await firstValueFrom(
        this.inviteService.accept(this.token, {
          name: name.trim(),
          password,
          schoolName: this.schoolName.value.trim(),
        }),
      );
      await firstValueFrom(this.authService.login({ email: this.invitation()!.email, password }));
      this.finish();
    });
  }

  private async acceptWithSession(): Promise<void> {
    await firstValueFrom(
      this.inviteService.accept(this.token, { schoolName: this.schoolName.value.trim() }),
    );
    // Recarrega escola e papel: agora a pessoa é administradora da escola nova.
    await firstValueFrom(this.authService.loadCurrentUser());
    this.finish();
  }

  private finish(): void {
    this.toastService.success('Escola criada. Bem-vindo ao Skolaris!');
    this.router.navigateByUrl('/');
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch (err) {
      this.toastService.error(apiErrorMessage(err, 'Não foi possível aceitar o convite'));
    } finally {
      this.busy.set(false);
    }
  }
}
