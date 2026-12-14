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
import { MatSelectModule } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { debounceTime, filter, first, merge, switchMap } from 'rxjs';
import { PAYMENT_METHOD_LABELS } from '../../../../common/constants/bills';
import { ConfirmModalService } from '../../../../shared/services/confirm-modal.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { downloadCsv } from '../../../../shared/utils/csv';
import { formatDate, formatMoney, lastDayOfMonth, todayIso } from '../../../../shared/utils/format';
import {
  CashEntryDialogComponent,
  CashEntryDialogData,
} from '../../dialogs/cash-entry-dialog.component';
import { CashEntryDto, CashFlowDto, CashType, ORIGIN_LABELS } from '../../finance.dto';
import { FinanceService } from '../../finance.service';

/**
 * Fluxo de caixa: entradas e saídas do período, saldo anterior e final.
 * Pagamentos de mensalidades, contas e professores entram sozinhos.
 */
@Component({
  selector: 'app-cash-flow',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './cash-flow.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../finance-page.scss'],
})
export class CashFlowComponent implements OnInit {
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly originLabels = ORIGIN_LABELS;
  readonly methodLabels = PAYMENT_METHOD_LABELS;

  readonly data = signal<CashFlowDto | null>(null);

  private readonly month = todayIso().slice(0, 7);
  readonly from = new FormControl(`${this.month}-01`, { nonNullable: true });
  readonly to = new FormControl(lastDayOfMonth(this.month), { nonNullable: true });
  readonly type = new FormControl<CashType | null>(null);
  readonly category = new FormControl<string | null>(null);
  readonly search = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    merge(
      this.from.valueChanges,
      this.to.valueChanges,
      this.type.valueChanges,
      this.category.valueChanges,
      this.search.valueChanges.pipe(debounceTime(300)),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load());
    this.load();
  }

  load(): void {
    if (!this.from.value || !this.to.value) return;
    this.financeService
      .cashFlow({
        from: this.from.value,
        to: this.to.value,
        type: this.type.value,
        category: this.category.value,
        search: this.search.value,
      })
      .pipe(first())
      .subscribe({
        next: (data) => this.data.set(data),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar o caixa')),
      });
  }

  /** Atalhos de período. */
  setPeriod(kind: 'month' | 'last-month' | 'year'): void {
    const today = todayIso();
    let from: string;
    let to: string;
    if (kind === 'year') {
      from = `${today.slice(0, 4)}-01-01`;
      to = `${today.slice(0, 4)}-12-31`;
    } else {
      const [y, m] = today.split('-').map(Number);
      const date = kind === 'month' ? new Date(y, m - 1, 1) : new Date(y, m - 2, 1);
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      from = `${month}-01`;
      to = lastDayOfMonth(month);
    }
    this.from.setValue(from, { emitEvent: false });
    this.to.setValue(to);
  }

  open(entry?: CashEntryDto): void {
    this.dialog
      .open<CashEntryDialogComponent, CashEntryDialogData, boolean>(CashEntryDialogComponent, {
        width: '520px',
        data: { entry, categories: this.data()?.categories ?? [] },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success(entry ? 'Lançamento alterado' : 'Lançamento registrado');
        this.load();
      });
  }

  remove(entry: CashEntryDto): void {
    this.confirmModal
      .open({
        icon: 'delete',
        title: 'Excluir lançamento?',
        message: `${entry.description ?? ''} · ${formatMoney(entry.amount)} em ${formatDate(entry.date)}.`,
        submitButtonText: 'Excluir',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.financeService.removeEntry(entry.id)),
        first(),
      )
      .subscribe({
        next: () => {
          this.toastService.success('Lançamento excluído');
          this.load();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao excluir')),
      });
  }

  exportCsv(): void {
    const data = this.data();
    if (!data) return;
    downloadCsv(`fluxo-de-caixa_${this.from.value}_${this.to.value}.csv`, [
      ['Data', 'Tipo', 'Descrição', 'Categoria', 'Forma', 'Origem', 'Valor'],
      ...data.items.map((e) => [
        formatDate(e.date),
        e.type === 'ENTRADA' ? 'Entrada' : 'Saída',
        e.description ?? '',
        e.category ?? '',
        e.paymentMethod ? PAYMENT_METHOD_LABELS[e.paymentMethod] : '',
        ORIGIN_LABELS[e.origin],
        e.type === 'ENTRADA' ? e.amount : -e.amount,
      ]),
      [],
      ['Saldo anterior', '', '', '', '', '', data.openingBalance],
      ['Entradas', '', '', '', '', '', data.income],
      ['Saídas', '', '', '', '', '', -data.expense],
      ['Saldo final', '', '', '', '', '', data.closingBalance],
    ]);
  }
}
