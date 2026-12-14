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
import { debounceTime, filter, first, merge, Observable, switchMap } from 'rxjs';
import {
  PAYMENT_METHOD_LABELS,
  SITUATION_BADGES,
  SITUATION_FILTER_OPTIONS,
  SITUATION_LABELS,
  SituationFilter,
} from '../../../../common/constants/bills';
import {
  PayBillDialogComponent,
  PayBillDialogData,
} from '../../../../shared/components/pay-bill-dialog/pay-bill-dialog.component';
import { ConfirmModalService } from '../../../../shared/services/confirm-modal.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { downloadCsv } from '../../../../shared/utils/csv';
import { formatDate, formatMoney, MONTH_NAMES, todayIso } from '../../../../shared/utils/format';
import { BillSummaryComponent } from '../../components/bill-summary.component';
import { PayableDialogComponent } from '../../dialogs/payable-dialog.component';
import { BillList, PayableDto } from '../../finance.dto';
import { FinanceService } from '../../finance.service';

/** Contas a pagar: despesas com vencimento. Ao pagar, a saída vai para o caixa. */
@Component({
  selector: 'app-payables',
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
    BillSummaryComponent,
  ],
  templateUrl: './payables.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../finance-page.scss'],
})
export class PayablesComponent implements OnInit {
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly labels = SITUATION_LABELS;
  readonly badges = SITUATION_BADGES;
  readonly methodLabels = PAYMENT_METHOD_LABELS;
  readonly situationOptions = SITUATION_FILTER_OPTIONS;
  readonly monthNames = MONTH_NAMES;

  private readonly currentYear = Number(todayIso().slice(0, 4));
  readonly years = [
    this.currentYear + 1,
    this.currentYear,
    this.currentYear - 1,
    this.currentYear - 2,
  ];

  readonly data = signal<BillList<PayableDto> | null>(null);

  readonly year = new FormControl(this.currentYear, { nonNullable: true });
  readonly monthNumber = new FormControl<number | null>(Number(todayIso().slice(5, 7)));
  readonly status = new FormControl<SituationFilter>('open', { nonNullable: true });
  readonly search = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    merge(
      this.year.valueChanges,
      this.monthNumber.valueChanges,
      this.status.valueChanges,
      this.search.valueChanges.pipe(debounceTime(300)),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.load());
    this.load();
  }

  load(): void {
    const m = this.monthNumber.value;
    this.financeService
      .payables({
        status: this.status.value,
        month: m ? `${this.year.value}-${String(m).padStart(2, '0')}` : null,
        year: this.year.value,
        search: this.search.value,
      })
      .pipe(first())
      .subscribe({
        next: (data) => this.data.set(data),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar as contas')),
      });
  }

  open(payable?: PayableDto): void {
    this.dialog
      .open(PayableDialogComponent, { width: '560px', data: payable })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success(payable ? 'Conta alterada' : 'Conta criada');
        this.load();
      });
  }

  pay(payable: PayableDto): void {
    this.dialog
      .open<PayBillDialogComponent, PayBillDialogData, boolean>(PayBillDialogComponent, {
        width: '480px',
        data: {
          title: 'Pagar conta',
          lines: [
            payable.description,
            `${payable.supplier ? payable.supplier + ' · ' : ''}${formatMoney(payable.amount)} · vence ${formatDate(payable.dueDate)}`,
          ],
          amount: payable.amount,
          note: 'O valor sai do fluxo de caixa como despesa.',
          submit: (payload) => this.financeService.payPayable(payable.id, payload),
        },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success('Pagamento registrado');
        this.load();
      });
  }

  undo(payable: PayableDto): void {
    this.confirmThen(
      'Desfazer pagamento?',
      `${payable.description}: a conta volta a ficar em aberto e a saída sai do caixa.`,
      'Desfazer',
      () => this.financeService.payableAction(payable.id, 'undo-payment'),
      'Pagamento desfeito',
    );
  }

  cancel(payable: PayableDto): void {
    this.confirmThen(
      'Cancelar conta?',
      `${payable.description}, ${formatMoney(payable.amount)}. Dá para reativar depois.`,
      'Cancelar conta',
      () => this.financeService.payableAction(payable.id, 'cancel'),
      'Conta cancelada',
    );
  }

  reactivate(payable: PayableDto): void {
    this.financeService
      .payableAction(payable.id, 'reactivate')
      .pipe(first())
      .subscribe({
        next: () => {
          this.toastService.success('Conta reativada');
          this.load();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao reativar')),
      });
  }

  exportCsv(): void {
    const data = this.data();
    if (!data) return;
    downloadCsv('contas-a-pagar.csv', [
      [
        'Vencimento',
        'Descrição',
        'Fornecedor',
        'Categoria',
        'Situação',
        'Valor',
        'Pago em',
        'Valor pago',
      ],
      ...data.items.map((p) => [
        formatDate(p.dueDate),
        p.description,
        p.supplier ?? '',
        p.category ?? '',
        SITUATION_LABELS[p.situation],
        p.amount,
        p.paymentDate ? formatDate(p.paymentDate) : '',
        p.paidAmount,
      ]),
    ]);
  }

  private confirmThen(
    title: string,
    message: string,
    submitButtonText: string,
    action: () => Observable<unknown>,
    success: string,
  ): void {
    this.confirmModal
      .open({ title, message, submitButtonText, cancelButtonText: 'Voltar' })
      .pipe(filter(Boolean), switchMap(action), first())
      .subscribe({
        next: () => {
          this.toastService.success(success);
          this.load();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Não foi possível concluir')),
      });
  }
}
