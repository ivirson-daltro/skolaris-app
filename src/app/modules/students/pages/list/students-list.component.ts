import {
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, first, merge } from 'rxjs';
import { STATUS_FILTER_OPTIONS, StatusFilter } from '../../../../common/dtos/status-filter';
import { AREA_ROLES } from '../../../../core/navigation/app-navigation';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { AuthService } from '../../../auth/services/auth.service';
import { ClassDto } from '../../../classes/dtos/class.dto';
import { ClassesService } from '../../../classes/services/classes.service';
import { StudentDto } from '../../dtos/student.dto';
import { StudentsService } from '../../services/students.service';

@Component({
  selector: 'app-students-list',
  imports: [
    MatTableModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelect,
    MatOption,
    ReactiveFormsModule,
    RouterLink,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './students-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./students-list.component.scss'],
})
export class StudentsListComponent implements OnInit {
  private readonly studentsService = inject(StudentsService);
  private readonly classesService = inject(ClassesService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  /** Só o administrador cadastra e edita; os outros papéis consultam. */
  readonly canManage = inject(AuthService).hasAnyRole(AREA_ROLES.studentsManage);
  /** Administrador e professor abrem o boletim. */
  readonly canSeeReport = inject(AuthService).hasAnyRole(AREA_ROLES.reportCards);
  readonly statusOptions = STATUS_FILTER_OPTIONS;
  readonly classes = signal<ClassDto[]>([]);

  readonly search = new FormControl('', { nonNullable: true });
  readonly classId = new FormControl<string | null>(null);
  readonly status = new FormControl<StatusFilter>('active', { nonNullable: true });

  readonly displayedColumns =
    this.canManage || this.canSeeReport
      ? ['name', 'enrollmentCode', 'class', 'guardians', 'status', 'actions']
      : ['name', 'enrollmentCode', 'class', 'guardians', 'status'];
  readonly dataSource = new MatTableDataSource<StudentDto>([]);

  ngOnInit(): void {
    this.classesService
      .findAll()
      .pipe(first())
      .subscribe((classes) =>
        this.classes.set(
          [...classes].sort((a, b) => b.schoolYear - a.schoolYear || a.name.localeCompare(b.name)),
        ),
      );

    merge(
      this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
      this.classId.valueChanges,
      this.status.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.findAll());

    this.findAll();
  }

  findAll(): void {
    this.studentsService
      .findAll({
        search: this.search.value,
        classId: this.classId.value,
        status: this.status.value,
      })
      .pipe(first())
      .subscribe({
        next: (students) => (this.dataSource.data = students),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar alunos')),
      });
  }

  guardianNames(student: StudentDto): string {
    return (
      student.guardians
        .map((g) => (g.relationship ? `${g.name} (${g.relationship})` : g.name))
        .join(', ') || '—'
    );
  }

  toggleActive(student: StudentDto): void {
    const deactivating = student.active;
    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: deactivating ? 'Desativar aluno' : 'Ativar aluno',
          message: deactivating
            ? `${student.name} deixa de aparecer nas turmas e listas de alunos ativos. O histórico continua.`
            : `Tem certeza que deseja ativar ${student.name}?`,
          submitButtonText: deactivating ? 'Desativar' : 'Ativar',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        const request = deactivating
          ? this.studentsService.deactivate(student.id)
          : this.studentsService.activate(student.id);
        request.pipe(first()).subscribe({
          next: () => this.findAll(),
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao alterar status')),
        });
      });
  }
}
