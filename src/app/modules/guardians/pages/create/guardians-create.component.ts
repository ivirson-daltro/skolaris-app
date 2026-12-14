import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import {
  LinkListComponent,
  LinkOption,
  LinkRowForm,
  linkRow,
  linkValues,
} from '../../../../shared/components/link-list/link-list.component';
import { MaskDirective } from '../../../../shared/directives/mask.directive';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { onlyDigits } from '../../../../shared/utils/masks';
import { StudentDto } from '../../../students/dtos/student.dto';
import { StudentsService } from '../../../students/services/students.service';
import { GuardianDto, GuardianPayload } from '../../dtos/guardian.dto';
import { GuardiansService } from '../../services/guardians.service';

@Component({
  selector: 'app-guardians-create',
  imports: [
    MatIcon,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    RouterLink,
    MaskDirective,
    LinkListComponent,
  ],
  templateUrl: './guardians-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./guardians-create.component.scss'],
})
export class GuardiansCreateComponent implements OnInit {
  private readonly guardiansService = inject(GuardiansService);
  private readonly studentsService = inject(StudentsService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly students = signal<StudentDto[]>([]);
  /** Responsável carregado (só na edição): usado no quadro de acesso. */
  readonly guardian = signal<GuardianDto | null>(null);
  /** Mostra o campo de senha para criar o acesso com senha definida aqui. */
  readonly settingPassword = signal(false);

  readonly studentOptions = computed<LinkOption[]>(() =>
    this.students().map((student) => ({
      id: student.id,
      label: student.name,
      hint: student.class ? student.class.name : student.enrollmentCode,
      inactive: !student.active,
    })),
  );

  id?: string;

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cpf: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d{11}$/)],
    }),
    rg: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d{10,11}$/)],
    }),
    address: new FormControl('', { nonNullable: true }),
    students: new FormArray<LinkRowForm>([]),
  });

  accessPassword = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(8)],
  });

  ngOnInit(): void {
    // Todos (também os inativos), para mostrar o nome dos já vinculados.
    this.studentsService
      .findAll({ status: 'all' })
      .pipe(first())
      .subscribe((students) => this.students.set(students));

    this.id = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.id) {
      this.load(this.id);
    } else {
      this.form.controls.students.push(linkRow());
    }
  }

  private load(id: string): void {
    this.guardiansService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (guardian) => this.fill(guardian),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar responsável')),
      });
  }

  private fill(guardian: GuardianDto): void {
    this.guardian.set(guardian);
    this.form.patchValue({
      name: guardian.name,
      cpf: onlyDigits(guardian.cpf),
      rg: guardian.rg ?? '',
      email: guardian.email ?? '',
      phone: onlyDigits(guardian.phone),
      address: guardian.address ?? '',
    });
    const rows = this.form.controls.students;
    rows.clear();
    guardian.students.forEach((s) => rows.push(linkRow(s.id, s.relationship)));
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const optional = (text: string) => text.trim() || null;
    const payload: GuardianPayload = {
      name: value.name.trim(),
      cpf: optional(value.cpf),
      rg: optional(value.rg),
      email: optional(value.email.toLowerCase()),
      phone: optional(value.phone),
      address: optional(value.address),
      students: linkValues(this.form.controls.students).map((link) => ({
        studentId: link.id,
        relationship: link.relationship,
      })),
    };

    const request = this.id
      ? this.guardiansService.update(this.id, payload)
      : this.guardiansService.create(payload);

    request.pipe(first()).subscribe({
      next: (guardian) => {
        if (this.id) {
          this.toastService.success('Responsável atualizado');
          this.router.navigate(['/guardians']);
        } else {
          // Vai para a edição, onde fica o quadro de acesso ao sistema.
          this.toastService.success(
            'Responsável cadastrado. Agora você pode dar acesso ao sistema.',
          );
          this.router.navigate(['/guardians', guardian.id, 'edit']);
        }
      },
      error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar responsável')),
    });
  }

  // ==================== ACESSO AO SISTEMA ====================

  sendInvite(): void {
    this.grantAccess();
  }

  createWithPassword(): void {
    if (this.accessPassword.invalid) {
      this.accessPassword.markAsTouched();
      return;
    }
    this.grantAccess(this.accessPassword.value);
  }

  private grantAccess(password?: string): void {
    const guardian = this.guardian();
    if (!guardian) return;

    this.guardiansService
      .grantAccess(guardian.id, password)
      .pipe(first())
      .subscribe({
        next: (updated) => {
          this.guardian.set(updated);
          this.settingPassword.set(false);
          this.accessPassword.reset();
          this.toastService.success(
            password
              ? 'Acesso criado. Informe a senha ao responsável.'
              : `Convite enviado para ${updated.email}.`,
          );
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao criar acesso')),
      });
  }

  revokeAccess(): void {
    const guardian = this.guardian();
    if (!guardian) return;

    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: 'Remover acesso',
          message: `${guardian.name} não vai mais conseguir entrar como responsável nesta escola. O cadastro continua.`,
          submitButtonText: 'Remover',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.guardiansService
          .revokeAccess(guardian.id)
          .pipe(first())
          .subscribe({
            next: (updated) => {
              this.guardian.set(updated);
              this.toastService.success('Acesso removido');
            },
            error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao remover acesso')),
          });
      });
  }
}
