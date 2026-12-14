import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ROLE_LABELS, UserRoles } from '../../../../common/constants/user-roles.enum';
import { ToastService } from '../../../../shared/services/toast.service';
import { AuthService } from '../../../auth/services/auth.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { RoleOption } from '../../dtos/user.dto';
import { UsersService } from '../../services/users.service';

type AccessMode = 'invite' | 'password';

/** Perfis que esta tela dá. Professor e responsável vêm dos cadastros. */
const USER_SCREEN_ROLES: string[] = [UserRoles.ADMIN, UserRoles.FINANCE];

@Component({
  selector: 'app-users-create',
  imports: [
    MatIcon,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelect,
    MatOption,
    MatRadioModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './users-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./users-create.component.scss'],
})
export class UsersCreateComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly roles = signal<RoleOption[]>([]);
  readonly saving = signal(false);
  /** Papéis dados em outros cadastros (professor, responsável): só informativo. */
  readonly otherRoles = signal<string[]>([]);
  /** Editando a si mesmo: não muda os próprios perfis. */
  readonly isSelf = signal(false);
  private readonly currentUserId = inject(AuthService).getUser()?.id;

  id?: string;

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    // Obrigatório só no cadastro: na edição, quem é professor ou responsável
    // pode ficar sem perfil desta tela.
    roles: new FormControl<string[]>([], {
      nonNullable: true,
      validators: [Validators.required],
    }),
    accessMode: new FormControl<AccessMode>('invite', { nonNullable: true }),
    password: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.usersService
      .assignableRoles()
      .pipe(first())
      .subscribe((roles) => this.roles.set(roles));

    this.form.controls.accessMode.valueChanges.subscribe((mode) => this.togglePassword(mode));

    this.id = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.id) {
      this.form.controls.roles.clearValidators();
      this.form.controls.roles.updateValueAndValidity();
      this.load(this.id);
    }
  }

  get usesPassword(): boolean {
    return this.form.controls.accessMode.value === 'password';
  }

  private togglePassword(mode: AccessMode): void {
    const password = this.form.controls.password;
    password.setValidators(
      mode === 'password' ? [Validators.required, Validators.minLength(8)] : [],
    );
    if (mode === 'invite') password.reset();
    password.updateValueAndValidity();
  }

  private load(id: string): void {
    this.usersService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (user) => {
          const assignable = (role: string) => USER_SCREEN_ROLES.includes(role);
          this.form.patchValue({
            name: user.name,
            email: user.email,
            roles: user.roles.filter(assignable),
          });
          this.otherRoles.set(
            user.roles.filter((role) => !assignable(role)).map((role) => ROLE_LABELS[role] ?? role),
          );
          this.isSelf.set(user.id === this.currentUserId);
          if (this.isSelf()) this.form.controls.roles.disable();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar usuário')),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const base = {
      name: value.name.trim(),
      email: value.email.trim().toLowerCase(),
    };
    const roles = this.isSelf() ? {} : { roles: value.roles };
    const request = this.id
      ? this.usersService.update(this.id, { ...base, ...roles })
      : this.usersService.create({
          ...base,
          roles: value.roles,
          ...(this.usesPassword ? { password: value.password } : {}),
        });

    this.saving.set(true);
    request.pipe(first()).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.success(this.successMessage());
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar usuário'));
      },
    });
  }

  private successMessage(): string {
    if (this.id) return 'Usuário atualizado';
    return this.usesPassword
      ? 'Usuário criado. Informe a senha à pessoa.'
      : 'Usuário criado. Se a pessoa ainda não tinha conta, ela recebe um convite por email.';
  }
}
