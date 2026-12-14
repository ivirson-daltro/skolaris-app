import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { first } from 'rxjs';
import { UserRoles } from '../../common/constants/user-roles.enum';
import { ConfirmModalComponent } from '../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { AuthService } from '../auth/services/auth.service';
import { AcademicPeriodDto, AcademicPeriodPayload, PERIOD_PRESETS } from './academic-period.dto';
import { AcademicPeriodsService } from './academic-periods.service';

/**
 * Períodos de avaliação (bimestres, trimestres...) de cada ano letivo. O
 * administrador gerencia; os outros papéis só consultam.
 */
@Component({
  selector: 'app-academic-periods',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelect,
    MatOption,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './academic-periods.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './academic-periods.component.scss',
})
export class AcademicPeriodsComponent implements OnInit {
  private readonly service = inject(AcademicPeriodsService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  readonly canManage = inject(AuthService).hasAnyRole([UserRoles.ADMIN]);
  readonly presets = PERIOD_PRESETS;

  private readonly all = signal<AcademicPeriodDto[]>([]);
  readonly year = signal(new Date().getFullYear());
  /** Período em edição (null = cadastro de um novo). */
  readonly editing = signal<AcademicPeriodDto | null>(null);
  readonly showForm = signal(false);

  /** Anos com períodos, mais o atual e o seguinte. */
  readonly years = computed(() => {
    const current = new Date().getFullYear();
    return [...new Set([current + 1, current, ...this.all().map((p) => p.schoolYear)])].sort(
      (a, b) => b - a,
    );
  });
  readonly periods = computed(() =>
    this.all()
      .filter((p) => p.schoolYear === this.year())
      .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
  );

  readonly yearControl = new FormControl(this.year(), { nonNullable: true });
  readonly presetControl = new FormControl<number>(4, { nonNullable: true });

  readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    position: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
    startDate: new FormControl('', { nonNullable: true }),
    endDate: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.yearControl.valueChanges.subscribe((year) => {
      this.year.set(year);
      this.closeForm();
    });
    this.load();
  }

  private load(): void {
    this.service
      .findAll()
      .pipe(first())
      .subscribe({
        next: (periods) => this.all.set(periods),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar períodos')),
      });
  }

  generate(): void {
    const count = this.presetControl.value;
    this.service
      .generate(this.year(), count)
      .pipe(first())
      .subscribe({
        next: () => {
          this.toastService.success('Períodos criados');
          this.load();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao gerar períodos')),
      });
  }

  openNew(): void {
    this.editing.set(null);
    this.form.reset({
      name: '',
      position: this.periods().length + 1,
      startDate: '',
      endDate: '',
    });
    this.showForm.set(true);
  }

  edit(period: AcademicPeriodDto): void {
    this.editing.set(period);
    this.form.reset({
      name: period.name,
      position: period.position,
      startDate: period.startDate?.slice(0, 10) ?? '',
      endDate: period.endDate?.slice(0, 10) ?? '',
    });
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.editing.set(null);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    if (value.startDate && value.endDate && value.startDate > value.endDate) {
      this.toastService.error('A data final deve ser depois da inicial');
      return;
    }
    const payload: AcademicPeriodPayload = {
      schoolYear: this.year(),
      name: value.name.trim(),
      position: value.position ?? 0,
      startDate: value.startDate || null,
      endDate: value.endDate || null,
    };
    const editing = this.editing();
    const request = editing
      ? this.service.update(editing.id, payload)
      : this.service.create(payload);

    request.pipe(first()).subscribe({
      next: () => {
        this.toastService.success(editing ? 'Período atualizado' : 'Período criado');
        this.closeForm();
        this.load();
      },
      error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar período')),
    });
  }

  remove(period: AcademicPeriodDto): void {
    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: 'Excluir período',
          message: `Excluir ${period.name} de ${period.schoolYear}? Períodos com notas lançadas não podem ser excluídos.`,
          submitButtonText: 'Excluir',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.service
          .remove(period.id)
          .pipe(first())
          .subscribe({
            next: () => {
              this.toastService.success('Período excluído');
              this.load();
            },
            error: (err) =>
              this.toastService.error(apiErrorMessage(err, 'Erro ao excluir período')),
          });
      });
  }
}
