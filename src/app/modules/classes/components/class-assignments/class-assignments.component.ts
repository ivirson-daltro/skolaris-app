import { Component, inject, input, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { first, forkJoin } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { SubjectDto } from '../../../subjects/dtos/subject.dto';
import { SubjectsService } from '../../../subjects/services/subjects.service';
import { TeacherDto } from '../../../teachers/dtos/teacher.dto';
import { TeachersService } from '../../../teachers/services/teachers.service';
import { ClassAssignmentDto } from '../../dtos/class-assignment.dto';
import { ClassesService } from '../../services/classes.service';

type AssignmentRow = FormGroup<{
  subjectId: FormControl<string>;
  teacherId: FormControl<string | null>;
}>;

/**
 * Disciplinas da turma e o professor de cada uma. Só aparecem, para cada
 * disciplina, os professores que a lecionam (cadastro do professor).
 */
@Component({
  selector: 'app-class-assignments',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelect,
    MatOption,
    MatButtonModule,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './class-assignments.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './class-assignments.component.scss',
})
export class ClassAssignmentsComponent implements OnInit {
  private readonly classesService = inject(ClassesService);
  private readonly subjectsService = inject(SubjectsService);
  private readonly teachersService = inject(TeachersService);
  private readonly toastService = inject(ToastService);

  readonly classId = input.required<string>();

  readonly subjects = signal<SubjectDto[]>([]);
  readonly teachers = signal<TeacherDto[]>([]);
  readonly saving = signal(false);

  readonly rows = new FormArray<AssignmentRow>([]);

  ngOnInit(): void {
    forkJoin({
      subjects: this.subjectsService.findAll(),
      teachers: this.teachersService.findAll({ onlyActive: true }),
      assignments: this.classesService.getAssignments(this.classId()),
    })
      .pipe(first())
      .subscribe({
        next: ({ subjects, teachers, assignments }) => {
          this.subjects.set([...subjects].sort((a, b) => a.name.localeCompare(b.name)));
          this.teachers.set(teachers);
          this.setRows(assignments);
        },
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar disciplinas da turma')),
      });
  }

  /** Professores ativos que lecionam a disciplina. */
  teachersFor(subjectId: string): TeacherDto[] {
    return this.teachers().filter((t) => t.subjects.some((s) => s.id === subjectId));
  }

  /** A disciplina já foi escolhida em outra linha. */
  isTaken(subjectId: string, rowIndex: number): boolean {
    return this.rows.controls.some(
      (row, i) => i !== rowIndex && row.controls.subjectId.value === subjectId,
    );
  }

  addRow(): void {
    this.rows.push(this.newRow('', null));
  }

  removeRow(index: number): void {
    this.rows.removeAt(index);
    this.rows.markAsDirty();
  }

  /** Ao trocar a disciplina, o professor escolhido pode não lecioná-la. */
  onSubjectChange(row: AssignmentRow): void {
    const teacherId = row.controls.teacherId.value;
    const subjectId = row.controls.subjectId.value;
    if (teacherId && !this.teachersFor(subjectId).some((t) => t.id === teacherId)) {
      row.controls.teacherId.setValue(null);
    }
  }

  save(): void {
    if (this.rows.invalid) {
      this.rows.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const assignments = this.rows.controls.map((row) => ({
      subjectId: row.controls.subjectId.value,
      teacherId: row.controls.teacherId.value || null,
    }));

    this.classesService
      .setAssignments(this.classId(), assignments)
      .pipe(first())
      .subscribe({
        next: (saved) => {
          this.setRows(saved);
          this.saving.set(false);
          this.toastService.success('Disciplinas da turma salvas');
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao salvar disciplinas da turma'));
        },
      });
  }

  private setRows(assignments: ClassAssignmentDto[]): void {
    this.rows.clear();
    for (const a of assignments) {
      if (a.subject) this.rows.push(this.newRow(a.subject.id, a.teacher?.id ?? null));
    }
    this.rows.markAsPristine();
  }

  private newRow(subjectId: string, teacherId: string | null): AssignmentRow {
    return new FormGroup({
      subjectId: new FormControl(subjectId, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      teacherId: new FormControl<string | null>(teacherId),
    });
  }
}
