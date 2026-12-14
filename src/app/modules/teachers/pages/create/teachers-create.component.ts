import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { MaskDirective } from '../../../../shared/directives/mask.directive';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { onlyDigits } from '../../../../shared/utils/masks';
import { SubjectDto } from '../../../subjects/dtos/subject.dto';
import { SubjectsService } from '../../../subjects/services/subjects.service';
import { TEACHER_DEGREES, TeacherDto, TeacherPayload } from '../../dtos/teacher.dto';
import { TeachersService } from '../../services/teachers.service';

@Component({
  selector: 'app-teachers-create',
  imports: [
    MatIcon,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelect,
    MatOption,
    ReactiveFormsModule,
    RouterLink,
    MaskDirective,
  ],
  templateUrl: './teachers-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./teachers-create.component.scss'],
})
export class TeachersCreateComponent implements OnInit {
  private readonly teachersService = inject(TeachersService);
  private readonly subjectsService = inject(SubjectsService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly degrees = TEACHER_DEGREES;
  readonly subjects = signal<SubjectDto[]>([]);
  /** Professor carregado (só na edição): usado no quadro de acesso. */
  readonly teacher = signal<TeacherDto | null>(null);
  /** Mostra o campo de senha para criar o acesso com senha definida aqui. */
  readonly settingPassword = signal(false);

  id?: string;

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cpf: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^\d{11}$/)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    rg: new FormControl('', { nonNullable: true }),
    birthDate: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d{10,11}$/)],
    }),
    address: new FormControl('', { nonNullable: true }),
    degree: new FormControl('', { nonNullable: true }),
    expertise: new FormControl('', { nonNullable: true }),
    subjectIds: new FormControl<string[]>([], { nonNullable: true }),
  });

  accessPassword = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(8)],
  });

  ngOnInit(): void {
    this.subjectsService
      .findAll()
      .pipe(first())
      .subscribe((subjects) =>
        this.subjects.set([...subjects].sort((a, b) => a.name.localeCompare(b.name))),
      );

    this.id = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.id) this.load(this.id);
  }

  private load(id: string): void {
    this.teachersService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (teacher) => {
          this.teacher.set(teacher);
          this.form.patchValue({
            name: teacher.name,
            cpf: onlyDigits(teacher.cpf),
            email: teacher.email,
            rg: teacher.rg ?? '',
            birthDate: teacher.birthDate?.slice(0, 10) ?? '',
            phone: onlyDigits(teacher.phone),
            address: teacher.address ?? '',
            degree: teacher.degree ?? '',
            expertise: teacher.expertise ?? '',
            subjectIds: teacher.subjects.map((s) => s.id),
          });
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar professor')),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const optional = (text: string) => text.trim() || null;
    const payload: TeacherPayload = {
      name: value.name.trim(),
      cpf: value.cpf,
      email: value.email.trim().toLowerCase(),
      rg: optional(value.rg),
      birthDate: optional(value.birthDate),
      phone: optional(value.phone),
      address: optional(value.address),
      degree: optional(value.degree),
      expertise: optional(value.expertise),
      subjectIds: value.subjectIds,
    };

    const request = this.id
      ? this.teachersService.update(this.id, payload)
      : this.teachersService.create(payload);

    request.pipe(first()).subscribe({
      next: (teacher) => {
        if (this.id) {
          this.toastService.success('Professor atualizado');
          this.router.navigate(['/teachers']);
        } else {
          // Vai para a edição, onde fica o quadro de acesso ao sistema. A rota
          // é outra, então a tela é recriada e carrega o professor.
          this.toastService.success('Professor cadastrado. Agora você pode dar acesso ao sistema.');
          this.router.navigate(['/teachers', teacher.id, 'edit']);
        }
      },
      error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar professor')),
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
    const teacher = this.teacher();
    if (!teacher) return;

    this.teachersService
      .grantAccess(teacher.id, password)
      .pipe(first())
      .subscribe({
        next: (updated) => {
          this.teacher.set(updated);
          this.settingPassword.set(false);
          this.accessPassword.reset();
          this.toastService.success(
            password
              ? 'Acesso criado. Informe a senha ao professor.'
              : `Convite enviado para ${updated.email}.`,
          );
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao criar acesso')),
      });
  }

  revokeAccess(): void {
    const teacher = this.teacher();
    if (!teacher) return;

    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: 'Remover acesso',
          message: `${teacher.name} não vai mais conseguir entrar como professor nesta escola. O cadastro continua.`,
          submitButtonText: 'Remover',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.teachersService
          .revokeAccess(teacher.id)
          .pipe(first())
          .subscribe({
            next: (updated) => {
              this.teacher.set(updated);
              this.toastService.success('Acesso removido');
            },
            error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao remover acesso')),
          });
      });
  }
}
