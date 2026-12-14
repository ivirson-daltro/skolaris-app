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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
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
import { ClassDto } from '../../../classes/dtos/class.dto';
import { ClassesService } from '../../../classes/services/classes.service';
import { GuardianDto } from '../../../guardians/dtos/guardian.dto';
import { GuardiansService } from '../../../guardians/services/guardians.service';
import { StudentDto, StudentPayload } from '../../dtos/student.dto';
import { StudentsService } from '../../services/students.service';

@Component({
  selector: 'app-students-create',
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
    LinkListComponent,
  ],
  templateUrl: './students-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./students-create.component.scss'],
})
export class StudentsCreateComponent implements OnInit {
  private readonly studentsService = inject(StudentsService);
  private readonly classesService = inject(ClassesService);
  private readonly guardiansService = inject(GuardiansService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly classes = signal<ClassDto[]>([]);
  private readonly guardians = signal<GuardianDto[]>([]);
  readonly student = signal<StudentDto | null>(null);

  /** Turmas ativas, mais a atual do aluno (mesmo se desativada). */
  readonly classOptions = computed(() => {
    const currentId = this.student()?.classId;
    return this.classes()
      .filter((item) => item.active || item.id === currentId)
      .sort((a, b) => b.schoolYear - a.schoolYear || a.name.localeCompare(b.name));
  });

  readonly guardianOptions = computed<LinkOption[]>(() =>
    this.guardians().map((guardian) => ({
      id: guardian.id,
      label: guardian.name,
      hint: guardian.email ?? guardian.phone,
      inactive: !guardian.active,
    })),
  );

  id?: string;

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    birthDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    enrollmentCode: new FormControl('', { nonNullable: true }),
    registrationDate: new FormControl('', { nonNullable: true }),
    classId: new FormControl<string | null>(null),
    cpf: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d{11}$/)],
    }),
    rg: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^\d{10,11}$/)],
    }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    address: new FormControl('', { nonNullable: true }),
    guardians: new FormArray<LinkRowForm>([]),
  });

  ngOnInit(): void {
    this.classesService
      .findAll()
      .pipe(first())
      .subscribe((classes) => this.classes.set(classes));

    // Todos (também os inativos), para mostrar o nome dos já vinculados.
    this.guardiansService
      .findAll({ status: 'all' })
      .pipe(first())
      .subscribe((guardians) => this.guardians.set(guardians));

    this.id = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.id) {
      this.load(this.id);
    } else {
      this.form.controls.guardians.push(linkRow());
    }
  }

  private load(id: string): void {
    this.studentsService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (student) => {
          this.student.set(student);
          this.form.patchValue({
            name: student.name,
            birthDate: student.birthDate?.slice(0, 10) ?? '',
            enrollmentCode: student.enrollmentCode,
            registrationDate: student.registrationDate?.slice(0, 10) ?? '',
            classId: student.classId,
            cpf: onlyDigits(student.cpf),
            rg: student.rg ?? '',
            phone: onlyDigits(student.phone),
            email: student.email ?? '',
            address: student.address ?? '',
          });
          const rows = this.form.controls.guardians;
          rows.clear();
          student.guardians.forEach((g) => rows.push(linkRow(g.id, g.relationship)));
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar aluno')),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const optional = (text: string) => text.trim() || null;
    const payload: StudentPayload = {
      name: value.name.trim(),
      enrollmentCode: optional(value.enrollmentCode),
      birthDate: value.birthDate,
      cpf: optional(value.cpf),
      rg: optional(value.rg),
      address: optional(value.address),
      phone: optional(value.phone),
      email: optional(value.email.toLowerCase()),
      classId: value.classId,
      registrationDate: optional(value.registrationDate),
      guardians: linkValues(this.form.controls.guardians).map((link) => ({
        guardianId: link.id,
        relationship: link.relationship,
      })),
    };

    const request = this.id
      ? this.studentsService.update(this.id, payload)
      : this.studentsService.create(payload);

    request.pipe(first()).subscribe({
      next: (student) => {
        this.toastService.success(
          this.id
            ? 'Aluno atualizado'
            : `Aluno cadastrado com a matrícula ${student.enrollmentCode}`,
        );
        this.router.navigate(['/students']);
      },
      error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar aluno')),
    });
  }
}
