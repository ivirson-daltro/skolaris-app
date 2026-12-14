import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { ShiftDto } from '../../../shifts/dtos/shift.dto';
import { ShiftsService } from '../../../shifts/services/shifts.service';
import { TeacherDto } from '../../../teachers/dtos/teacher.dto';
import { TeachersService } from '../../../teachers/services/teachers.service';
import { ClassAssignmentsComponent } from '../../components/class-assignments/class-assignments.component';
import { CreateClassDto } from '../../dtos/create-class-payload.dto';
import { ClassesService } from '../../services/classes.service';

@Component({
  selector: 'app-classes-create',
  imports: [
    MatIcon,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    RouterLink,
    MatSelect,
    MatOption,
    ClassAssignmentsComponent,
  ],
  templateUrl: './classes-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./classes-create.component.scss'],
})
export class ClassesCreateComponent implements OnInit {
  private readonly classesService = inject(ClassesService);
  private readonly shiftsService = inject(ShiftsService);
  private readonly teachersService = inject(TeachersService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly shifts = signal<ShiftDto[]>([]);
  readonly teachers = signal<TeacherDto[]>([]);

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    grade: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    schoolYear: new FormControl<number | null>(new Date().getFullYear(), [
      Validators.required,
      Validators.min(2000),
      Validators.max(2100),
    ]),
    shiftId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    homeroomTeacherId: new FormControl<string | null>(null),
  });

  id?: string;

  ngOnInit(): void {
    this.shiftsService
      .findAllActive()
      .pipe(first())
      .subscribe((shifts) => this.shifts.set(shifts));
    this.teachersService
      .findAll({ onlyActive: true })
      .pipe(first())
      .subscribe((teachers) =>
        this.teachers.set([...teachers].sort((a, b) => a.name.localeCompare(b.name))),
      );

    this.id = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.id) this.load(this.id);
  }

  private load(id: string): void {
    this.classesService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (turma) => {
          this.form.patchValue({
            name: turma.name,
            grade: turma.grade,
            schoolYear: turma.schoolYear,
            shiftId: turma.shift?.id ?? '',
            homeroomTeacherId: turma.homeroomTeacher?.id ?? null,
          });
          // Regente inativo não vem na lista de ativos: mostra para não sumir.
          const homeroom = turma.homeroomTeacher;
          if (homeroom && !this.teachers().some((t) => t.id === homeroom.id)) {
            this.teachers.update((list) => [...list, homeroom as TeacherDto]);
          }
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar turma')),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: CreateClassDto = {
      name: value.name.trim(),
      grade: Number(value.grade),
      schoolYear: Number(value.schoolYear),
      shiftId: value.shiftId,
      homeroomTeacherId: value.homeroomTeacherId || null,
    };

    const request = this.id
      ? this.classesService.updateClass(this.id, payload)
      : this.classesService.createClass(payload);

    request.pipe(first()).subscribe({
      next: (turma) => {
        if (this.id) {
          this.toastService.success('Turma atualizada');
          this.router.navigate(['/classes']);
        } else {
          // Na edição ficam as disciplinas e os professores da turma.
          this.toastService.success('Turma criada. Agora defina as disciplinas e os professores.');
          this.router.navigate(['/classes', turma.id, 'edit']);
        }
      },
      error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar turma')),
    });
  }
}
