import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { UserRoles } from '../../../../common/constants/user-roles.enum';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { AcademicPeriodDto, currentPeriod } from '../../../academic-periods/academic-period.dto';
import { AcademicPeriodsService } from '../../../academic-periods/academic-periods.service';
import { AuthService } from '../../../auth/services/auth.service';
import { LaunchOption, SheetDto, SheetEntry } from '../../report-card.dto';
import { ReportCardsService } from '../../report-cards.service';

type RowForm = FormGroup<{
  studentId: FormControl<string>;
  grade: FormControl<number | null>;
  attendance: FormControl<number | null>;
}>;

/**
 * Lançamento de notas e frequência: escolhe turma, disciplina e período e
 * edita a planilha dos alunos. O professor só vê as turmas e disciplinas
 * dele (ou todas as da turma em que é regente).
 */
@Component({
  selector: 'app-report-card-sheet',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelect,
    MatOption,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './report-card-sheet.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './report-card-sheet.component.scss',
})
export class ReportCardSheetComponent implements OnInit {
  private readonly reportCards = inject(ReportCardsService);
  private readonly periodsService = inject(AcademicPeriodsService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly isAdmin = inject(AuthService).hasAnyRole([UserRoles.ADMIN]);

  readonly options = signal<LaunchOption[] | null>(null);
  readonly periods = signal<AcademicPeriodDto[] | null>(null);
  readonly sheet = signal<SheetDto | null>(null);
  readonly saving = signal(false);

  readonly classId = new FormControl<string | null>(null);
  readonly subjectId = new FormControl<string | null>(null);
  readonly periodId = new FormControl<string | null>(null);

  readonly rows = new FormArray<RowForm>([]);

  private readonly selectedClassId = signal<string | null>(null);
  readonly selectedClass = computed(
    () => this.options()?.find((o) => o.id === this.selectedClassId()) ?? null,
  );

  ngOnInit(): void {
    const query = this.route.snapshot.queryParamMap;

    this.classId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((id) => this.onClassChange(id));
    this.subjectId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadSheet());
    this.periodId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadSheet());

    this.reportCards
      .options()
      .pipe(first())
      .subscribe({
        next: (options) => {
          this.options.set(options);
          const fromUrl = options.find((o) => o.id === query.get('classId'));
          const initial = fromUrl ?? (options.length === 1 ? options[0] : null);
          if (initial) {
            this.pending = {
              subjectId: query.get('subjectId'),
              periodId: query.get('periodId'),
            };
            this.classId.setValue(initial.id);
          }
        },
        error: (err) => {
          this.options.set([]);
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar suas turmas'));
        },
      });
  }

  /** Disciplina e período pedidos na URL, aplicados quando a turma carrega. */
  private pending: { subjectId: string | null; periodId: string | null } | null = null;

  private onClassChange(classId: string | null): void {
    this.selectedClassId.set(classId);
    this.sheet.set(null);
    this.rows.clear();
    this.periods.set(null);

    const option = this.selectedClass();
    const pending = this.pending;
    this.pending = null;

    const subjectIds = option?.subjects.map((s) => s.id) ?? [];
    const subject =
      (pending?.subjectId && subjectIds.includes(pending.subjectId) && pending.subjectId) ||
      (subjectIds.length === 1 ? subjectIds[0] : null);
    this.subjectId.setValue(subject, { emitEvent: false });
    this.periodId.setValue(null, { emitEvent: false });
    if (!option) return;

    this.periodsService
      .findAll(option.schoolYear)
      .pipe(first())
      .subscribe({
        next: (periods) => {
          const sorted = [...periods].sort((a, b) => a.position - b.position);
          this.periods.set(sorted);
          const fromUrl = sorted.find((p) => p.id === pending?.periodId);
          this.periodId.setValue((fromUrl ?? currentPeriod(sorted))?.id ?? null);
        },
        error: (err) => {
          this.periods.set([]);
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar períodos'));
        },
      });
  }

  private loadSheet(): void {
    const classId = this.classId.value;
    const subjectId = this.subjectId.value;
    const periodId = this.periodId.value;
    this.sheet.set(null);
    this.rows.clear();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { classId, subjectId, periodId },
      replaceUrl: true,
    });
    if (!classId || !subjectId || !periodId) return;

    this.reportCards
      .getSheet(classId, subjectId, periodId)
      .pipe(first())
      .subscribe({
        next: (sheet) => this.fill(sheet),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar a planilha')),
      });
  }

  private fill(sheet: SheetDto): void {
    this.sheet.set(sheet);
    this.rows.clear();
    for (const row of sheet.rows) {
      this.rows.push(
        new FormGroup({
          studentId: new FormControl(row.student.id, { nonNullable: true }),
          grade: new FormControl(row.grade, [Validators.min(0), Validators.max(10)]),
          attendance: new FormControl(row.attendance, [Validators.min(0), Validators.max(100)]),
        }),
      );
    }
    this.rows.markAsPristine();
  }

  /** Frequência 100% para quem ainda está sem frequência. */
  fillFullAttendance(): void {
    for (const row of this.rows.controls) {
      if (row.controls.attendance.value === null) {
        row.controls.attendance.setValue(100);
        row.controls.attendance.markAsDirty();
      }
    }
    this.rows.markAsDirty();
  }

  discard(): void {
    const sheet = this.sheet();
    if (sheet) this.fill(sheet);
  }

  save(): void {
    const sheet = this.sheet();
    if (!sheet || this.rows.invalid) {
      this.rows.markAllAsTouched();
      return;
    }

    // Só as linhas alteradas. Campo apagado vai como null.
    const entries: SheetEntry[] = this.rows.controls
      .filter((row) => row.dirty)
      .map((row) => ({
        studentId: row.controls.studentId.value,
        grade: this.toValue(row.controls.grade.value),
        attendance: this.toValue(row.controls.attendance.value),
      }));
    if (!entries.length) return;

    this.saving.set(true);
    this.reportCards
      .saveSheet({
        classId: sheet.class.id,
        subjectId: sheet.subject.id,
        periodId: sheet.period.id,
        entries,
      })
      .pipe(first())
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.fill(updated);
          this.toastService.success('Notas e frequência salvas');
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao salvar'));
        },
      });
  }

  private toValue(value: number | null): number | null {
    return value === null || Number.isNaN(value) ? null : Math.round(value * 100) / 100;
  }
}
