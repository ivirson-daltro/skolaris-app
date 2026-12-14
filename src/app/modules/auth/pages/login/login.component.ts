import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatDivider } from '@angular/material/divider';
import { MatFormField, MatLabel, MatPrefix, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { LogoComponent } from '../../../../shared/components/logo/logo.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { UserCredentials } from '../../dtos/user-credentials.dto';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatIcon,
    MatInput,
    MatButton,
    MatIconButton,
    MatCheckbox,
    MatDivider,
    MatPrefix,
    MatSuffix,
    RouterLink,
    LogoComponent,
  ],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  form!: FormGroup;
  hidePassword = true;

  ngOnInit(): void {
    this.buildForm();
  }

  buildForm(): void {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      rememberMe: [false],
    });

    const savedEmail = localStorage.getItem(environment.APP_REMEMBERED_EMAIL_KEY);
    if (savedEmail) {
      this.form.patchValue({ email: savedEmail, rememberMe: true });
    }
  }

  togglePasswordVisibility(): void {
    this.hidePassword = !this.hidePassword;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { rememberMe, ...userCredentials } = this.form.value;
    this.authService
      .login(userCredentials)
      .pipe(first())
      .subscribe({
        next: () => {
          if (this.form.value.rememberMe) {
            localStorage.setItem(environment.APP_REMEMBERED_EMAIL_KEY, userCredentials.email);
          } else {
            localStorage.removeItem(environment.APP_REMEMBERED_EMAIL_KEY);
          }

          // Volta para a página pedida antes do login, ou vai para o início
          // do papel (a raiz decide).
          const returnUrl = this.router.routerState.snapshot.root.queryParamMap.get('returnUrl');
          this.router.navigateByUrl(returnUrl?.startsWith('/') ? returnUrl : '/');
        },
        error: (error: HttpErrorResponse) => {
          this.toastService.error(error.error.message);
        },
      });
  }

  sendWhatsappMessage(): void {
    const phoneNumber = environment.WHATSAPP_SUPPORT_NUMBER;
    const message = encodeURIComponent('Olá, preciso de ajuda com o Skolaris App.');
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;
    window.open(whatsappUrl, '_blank');
  }
}
