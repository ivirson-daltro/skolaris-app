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
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { debounceTime, filter, first, merge, switchMap } from 'rxjs';
import { ConfirmModalService } from '../../shared/services/confirm-modal.service';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { ClassDto } from '../classes/dtos/class.dto';
import { ClassesService } from '../classes/services/classes.service';
import { BatchDialogComponent } from './dialogs/batch-dialog.component';
import { FeeFormDialogComponent } from './dialogs/fee-form-dialog.component';
import { PayDialogComponent } from './dialogs/pay-dialog.component';
import {
  BatchResult,
  FeeSituation,
  formatDate,
  formatMoney,
  formatMonth,
  MONTH_NAMES,
  PAYMENT_METHOD_LABELS,
  SITUATION_FILTER_OPTIONS,
  SITUATION_LABELS,
  SituationFilter,
  todayIso,
  TuitionDto,
  TuitionListDto,
} from './tuition.dto';
import { TuitionService } from './tuition.service';

/**
 * Mensalidades: geração em lote, pagamento, cancelamento e filtros. Os
 * totais do topo seguem os filtros de período, turma e busca.
 */
@Component({
  selector: 'app-tuition',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatMenuModule,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './tuition.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './tuition.component.scss',
})
export class TuitionComponent implements OnInit {
  private readonly tuitionService = inject(TuitionService);
  private readonly classesService = inject(ClassesService);
  private readonly toastService = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly month = formatMonth;
  readonly situationLabels = SITUATION_LABELS;
  readonly methodLabels = PAYMENT_METHOD_LABELS;
  readonly situationOptions = SITUATION_FILTER_OPTIONS;
  readonly monthNames = MONTH_NAMES;
  readonly summaryOrder: FeeSituation[] = ['pending', 'late', 'paid', 'canceled'];

  private readonly currentYear = Number(todayIso().slice(0, 4));
  readonly years = [
    this.currentYear + 1,
    this.currentYear,
    this.currentYear - 1,
    this.currentYear - 2,
  ];

  readonly classes = signal<ClassDto[]>([]);
  readonly data = signal<TuitionListDto | null>(null);

  readonly year = new FormControl(this.currentYear, { nonNullable: true });
  /** 1-12, ou null para o ano inteiro. */
  readonly monthNumber = new FormControl<number | null>(Number(todayIso().slice(5, 7)));
  readonly status = new FormControl<SituationFilter>('open', { nonNullable: true });
  readonly classId = new FormControl<string | null>(null);
  readonly search = new FormControl('', { nonNullable: true });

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
      this.year.valueChanges,
      this.monthNumber.valueChanges,
      this.status.valueChanges,
      this.classId.valueChanges,
      this.search.valueChanges.pipe(debounceTime(300)),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load());
    this.load();
  }

  load(): void {
    const monthNumber = this.monthNumber.value;
    this.tuitionService
      .findAll({
        status: this.status.value,
        month: monthNumber ? `${this.year.value}-${String(monthNumber).padStart(2, '0')}` : null,
        year: this.year.value,
        classId: this.classId.value,
        search: this.search.value,
      })
      .pipe(first())
      .subscribe({
        next: (data) => this.data.set(data),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar as mensalidades')),
      });
  }

  /** Clicar num total filtra por aquela situação. */
  showSituation(situation: FeeSituation): void {
    this.status.setValue(situation);
  }

  periodLabel(): string {
    const m = this.monthNumber.value;
    return m ? `${MONTH_NAMES[m - 1]} de ${this.year.value}` : `${this.year.value}`;
  }

  badgeClass(situation: FeeSituation): string {
    return {
      pending: 'badge-info',
      late: 'badge-danger',
      paid: 'badge-success',
      canceled: 'badge-warning',
    }[situation];
  }

  // ==================== AÇÕES ====================

  openBatch(): void {
    this.dialog
      .open<BatchDialogComponent, void, BatchResult>(BatchDialogComponent, { width: '560px' })
      .afterClosed()
      .pipe(filter((result): result is BatchResult => !!result))
      .subscribe((result) => {
        this.toastService.success(
          `${result.created} mensalidades geradas` +
            (result.skipped ? ` (${result.skipped} já existiam)` : ''),
        );
        this.load();
      });
  }

  openForm(fee?: TuitionDto): void {
    this.dialog
      .open<FeeFormDialogComponent, TuitionDto | undefined, TuitionDto>(FeeFormDialogComponent, {
        width: '520px',
        data: fee,
      })
      .afterClosed()
      .pipe(filter((saved): saved is TuitionDto => !!saved))
      .subscribe(() => {
        this.toastService.success(fee ? 'Mensalidade alterada' : 'Mensalidade criada');
        this.load();
      });
  }

  pay(fee: TuitionDto): void {
    this.dialog
      .open<PayDialogComponent, TuitionDto, TuitionDto>(PayDialogComponent, {
        width: '480px',
        data: fee,
      })
      .afterClosed()
      .pipe(filter((paid): paid is TuitionDto => !!paid))
      .subscribe(() => {
        this.toastService.success('Pagamento registrado');
        this.load();
      });
  }

  undoPayment(fee: TuitionDto): void {
    this.confirmThen(
      {
        icon: 'undo',
        title: 'Desfazer pagamento?',
        message: `A mensalidade de ${fee.student.name} (${formatMonth(fee.referenceMonth)}) volta a ficar em aberto e a receita sai do fluxo de caixa.`,
        submitButtonText: 'Desfazer',
      },
      () => this.tuitionService.undoPayment(fee.id),
      'Pagamento desfeito',
    );
  }

  cancel(fee: TuitionDto): void {
    this.confirmThen(
      {
        icon: 'block',
        title: 'Cancelar mensalidade?',
        message: `${fee.student.name}, referência ${formatMonth(fee.referenceMonth)}, ${formatMoney(fee.amount)}. Ela deixa de ser cobrada; dá para reativar depois.`,
        submitButtonText: 'Cancelar mensalidade',
        cancelButtonText: 'Voltar',
      },
      () => this.tuitionService.cancel(fee.id),
      'Mensalidade cancelada',
    );
  }

  reactivate(fee: TuitionDto): void {
    this.tuitionService
      .reactivate(fee.id)
      .pipe(first())
      .subscribe({
        next: () => {
          this.toastService.success('Mensalidade reativada');
          this.load();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao reativar')),
      });
  }

  private confirmThen(
    data: Parameters<ConfirmModalService['open']>[0],
    action: () => ReturnType<TuitionService['cancel']>,
    success: string,
  ): void {
    this.confirmModal
      .open(data)
      .pipe(
        filter(Boolean),
        switchMap(() => action()),
        first(),
      )
      .subscribe({
        next: () => {
          this.toastService.success(success);
          this.load();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Não foi possível concluir')),
      });
  }
}
