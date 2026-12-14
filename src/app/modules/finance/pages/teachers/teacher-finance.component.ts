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
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { filter, first, merge, Observable, switchMap } from 'rxjs';
import {
  PAYMENT_METHOD_LABELS,
  SITUATION_BADGES,
  SITUATION_FILTER_OPTIONS_MASCULINE,
  SITUATION_LABELS_MASCULINE,
  SituationFilter,
} from '../../../../common/constants/bills';
import {
  PayBillDialogComponent,
  PayBillDialogData,
} from '../../../../shared/components/pay-bill-dialog/pay-bill-dialog.component';
import { ConfirmModalService } from '../../../../shared/services/confirm-modal.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import {
  formatDate,
  formatMoney,
  formatMonth,
  MONTH_NAMES,
  todayIso,
} from '../../../../shared/utils/format';
import { BillSummaryComponent } from '../../components/bill-summary.component';
import {
  ContractDialogComponent,
  ContractDialogData,
} from '../../dialogs/contract-dialog.component';
import { ContractsHistoryDialogComponent } from '../../dialogs/contracts-history-dialog.component';
import { EndContractDialogComponent } from '../../dialogs/end-contract-dialog.component';
import { GeneratePaymentsDialogComponent } from '../../dialogs/generate-payments-dialog.component';
import {
  TeacherPaymentDialogComponent,
  TeacherPaymentDialogData,
} from '../../dialogs/teacher-payment-dialog.component';
import {
  BillList,
  CONTRACT_TYPE_LABELS,
  GenerateResult,
  TeacherFinanceDto,
  TeacherPaymentDto,
} from '../../finance.dto';
import { FinanceService } from '../../finance.service';

/**
 * Professores: contrato de cada um (valor e forma de pagamento) e os
 * pagamentos feitos a eles. Todo pagamento é de um contrato.
 */
@Component({
  selector: 'app-teacher-finance',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatMenuModule,
    MatIcon,
    MatTooltip,
    BillSummaryComponent,
  ],
  templateUrl: './teacher-finance.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../finance-page.scss', './teacher-finance.component.scss'],
})
export class TeacherFinanceComponent implements OnInit {
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly month = formatMonth;
  readonly typeLabels = CONTRACT_TYPE_LABELS;
  readonly methodLabels = PAYMENT_METHOD_LABELS;
  readonly labels = SITUATION_LABELS_MASCULINE;
  readonly badges = SITUATION_BADGES;
  readonly situationOptions = SITUATION_FILTER_OPTIONS_MASCULINE;
  readonly monthNames = MONTH_NAMES;

  private readonly currentYear = Number(todayIso().slice(0, 4));
  readonly years = [
    this.currentYear + 1,
    this.currentYear,
    this.currentYear - 1,
    this.currentYear - 2,
  ];

  readonly teachers = signal<TeacherFinanceDto[] | null>(null);
  readonly payments = signal<BillList<TeacherPaymentDto> | null>(null);

  readonly year = new FormControl(this.currentYear, { nonNullable: true });
  readonly monthNumber = new FormControl<number | null>(null);
  readonly status = new FormControl<SituationFilter>('open', { nonNullable: true });
  readonly teacherId = new FormControl<string | null>(null);

  ngOnInit(): void {
    merge(
      this.year.valueChanges,
      this.monthNumber.valueChanges,
      this.status.valueChanges,
      this.teacherId.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadPayments());
    this.reload();
  }

  reload(): void {
    this.financeService
      .teachers()
      .pipe(first())
      .subscribe({
        next: (list) => this.teachers.set(list),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os professores')),
      });
    this.loadPayments();
  }

  loadPayments(): void {
    const m = this.monthNumber.value;
    this.financeService
      .teacherPayments({
        status: this.status.value,
        month: m ? `${this.year.value}-${String(m).padStart(2, '0')}` : null,
        year: this.year.value,
        teacherId: this.teacherId.value,
      })
      .pipe(first())
      .subscribe({
        next: (data) => this.payments.set(data),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os pagamentos')),
      });
  }

  // ==================== CONTRATOS ====================

  editContract(teacher: TeacherFinanceDto): void {
    this.dialog
      .open<ContractDialogComponent, ContractDialogData, boolean>(ContractDialogComponent, {
        width: '620px',
        data: { teacher, contract: teacher.contract },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success(teacher.contract ? 'Contrato alterado' : 'Contrato criado');
        this.reload();
      });
  }

  endContract(teacher: TeacherFinanceDto): void {
    if (!teacher.contract) return;
    this.dialog
      .open(EndContractDialogComponent, {
        width: '440px',
        data: { contract: teacher.contract, teacherName: teacher.name },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success('Contrato encerrado');
        this.reload();
      });
  }

  history(teacher: TeacherFinanceDto): void {
    this.dialog.open(ContractsHistoryDialogComponent, { width: '520px', data: teacher });
  }

  // ==================== PAGAMENTOS ====================

  generate(): void {
    this.dialog
      .open<GeneratePaymentsDialogComponent, void, GenerateResult>(
        GeneratePaymentsDialogComponent,
        {
          width: '480px',
        },
      )
      .afterClosed()
      .pipe(filter((r): r is GenerateResult => !!r))
      .subscribe((result) => {
        this.toastService.success(`${result.created} pagamentos gerados`);
        this.reload();
      });
  }

  editPayment(payment?: TeacherPaymentDto): void {
    this.dialog
      .open<TeacherPaymentDialogComponent, TeacherPaymentDialogData, boolean>(
        TeacherPaymentDialogComponent,
        { width: '520px', data: { payment, teachers: this.teachers() ?? [] } },
      )
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success(payment ? 'Pagamento alterado' : 'Pagamento criado');
        this.reload();
      });
  }

  pay(payment: TeacherPaymentDto): void {
    const method = this.teachers()?.find((t) => t.id === payment.teacher.id)?.contract
      ?.paymentMethod;
    this.dialog
      .open<PayBillDialogComponent, PayBillDialogData, boolean>(PayBillDialogComponent, {
        width: '480px',
        data: {
          title: 'Pagar professor',
          lines: [
            payment.teacher.name,
            `Referência ${formatMonth(payment.referenceMonth)} · ${formatMoney(payment.amount)} · vence ${formatDate(payment.dueDate)}`,
          ],
          amount: payment.amount,
          defaultMethod: method,
          note: 'O valor sai do fluxo de caixa como "Salários".',
          submit: (payload) => this.financeService.payTeacher(payment.id, payload),
        },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => {
        this.toastService.success('Pagamento registrado');
        this.reload();
      });
  }

  undo(payment: TeacherPaymentDto): void {
    this.confirmThen(
      'Desfazer pagamento?',
      `${payment.teacher.name}, ${formatMonth(payment.referenceMonth)}: volta a ficar em aberto e a saída sai do caixa.`,
      'Desfazer',
      () => this.financeService.teacherPaymentAction(payment.id, 'undo-payment'),
      'Pagamento desfeito',
    );
  }

  cancel(payment: TeacherPaymentDto): void {
    this.confirmThen(
      'Cancelar pagamento?',
      `${payment.teacher.name}, ${formatMonth(payment.referenceMonth)}, ${formatMoney(payment.amount)}. Dá para reativar depois.`,
      'Cancelar pagamento',
      () => this.financeService.teacherPaymentAction(payment.id, 'cancel'),
      'Pagamento cancelado',
    );
  }

  reactivate(payment: TeacherPaymentDto): void {
    this.financeService
      .teacherPaymentAction(payment.id, 'reactivate')
      .pipe(first())
      .subscribe({
        next: () => {
          this.toastService.success('Pagamento reativado');
          this.reload();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao reativar')),
      });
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
          this.reload();
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Não foi possível concluir')),
      });
  }
}
