import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import {
  MatFormField,
  MatLabel,
  MatPrefix,
  MatSuffix,
  MatError,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { delay, first, tap } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { LogoComponent } from '../../../../shared/components/logo/logo.component';
import { UserCredentials } from '../../dtos/user-credentials.dto';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-reset-password',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatIcon,
    MatInput,
    MatButton,
    MatIconButton,
    MatPrefix,
    MatSuffix,
    MatError,
    RouterLink,
    LogoComponent,
  ],
  templateUrl: './reset-password.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './reset-password.component.scss',
})
export class ResetPasswordComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  form!: FormGroup;
  hidePassword = true;
  hideConfirmPassword = true;

  ngOnInit(): void {
    this.buildForm();
    void this.checkRecoveryLink();
  }

  buildForm(): void {
    this.form = this.fb.group(
      {
        password: [
          '',
          [Validators.required, Validators.minLength(8), Validators.pattern(/(?=.*\d)/)],
        ],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: this.passwordsMatchValidator },
    );
  }

  /**
   * O link do email traz a sessão de recuperação do Supabase, que o
   * supabase-js lê da URL ao carregar. Sem ela, o link é inválido ou venceu.
   */
  private async checkRecoveryLink(): Promise<void> {
    if (!(await this.authService.hasRecoverySession())) {
      this.toastService.error('Link inválido ou expirado. Peça um novo.');
      this.router.navigate(['/auth/forgot-password']);
    }
  }

  private passwordsMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    if (password && confirmPassword && password !== confirmPassword) {
      return { passwordsMismatch: true };
    }
    return null;
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.hideConfirmPassword = !this.hideConfirmPassword;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const userCredentials: UserCredentials = this.form.value;
    this.authService
      .resetPassword(userCredentials.password)
      .pipe(
        first(),
        tap(() =>
          this.toastService.success(
            'Sua senha foi redefinida com sucesso! Você será redirecionado para a página de login.',
          ),
        ),
        delay(2000),
      )
      .subscribe({
        next: () => {
          this.router.navigate(['/auth/login']);
        },
        error: (error: HttpErrorResponse) => {
          this.toastService.error(error.error.message);
        },
      });
  }
}
