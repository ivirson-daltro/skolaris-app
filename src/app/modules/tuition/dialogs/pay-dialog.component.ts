import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { first } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import {
  formatDate,
  formatMoney,
  formatMonth,
  PAYMENT_METHOD_OPTIONS,
  PaymentMethod,
  todayIso,
  TuitionDto,
} from '../tuition.dto';
import { TuitionService } from '../tuition.service';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';

/** Registra o pagamento de uma mensalidade. Fecha com a mensalidade paga. */
@Component({
  selector: 'app-pay-dialog',
  imports: [
    MoneyMaskDirective,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>Registrar pagamento</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <p class="summary">
          <strong>{{ fee.student.name }}</strong> · referência {{ month }}<br />
          Valor {{ money(fee.amount) }} · vencimento {{ date(fee.dueDate) }}
        </p>
        <mat-form-field appearance="outline">
          <mat-label>Data do pagamento</mat-label>
          <input matInput type="date" formControlName="paymentDate" [max]="today" />
          @if (form.controls.paymentDate.hasError('required')) {
            <mat-error>Informe a data</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Valor pago (R$)</mat-label>
          <input matInput appMoneyMask formControlName="paidAmount" />
          <mat-hint>Com desconto ou juros, informe o valor recebido.</mat-hint>
          @if (form.controls.paidAmount.invalid) {
            <mat-error>Informe um valor maior que zero</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Forma de pagamento</mat-label>
          <mat-select formControlName="paymentMethod">
            @for (option of methods; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <p class="hint">O valor entra no fluxo de caixa como receita.</p>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">
          Registrar
        </button>
      </mat-dialog-actions>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    mat-form-field {
      width: 100%;
    }
    .summary {
      margin-bottom: 1rem;
    }
    .hint {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
  `,
})
export class PayDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<PayDialogComponent, TuitionDto>);
  private readonly tuitionService = inject(TuitionService);
  private readonly toastService = inject(ToastService);
  readonly fee: TuitionDto = inject(MAT_DIALOG_DATA);

  readonly methods = PAYMENT_METHOD_OPTIONS;
  readonly today = todayIso();
  readonly month = formatMonth(this.fee.referenceMonth);
  readonly money = formatMoney;
  readonly date = formatDate;
  readonly saving = signal(false);

  readonly form = new FormGroup({
    paymentDate: new FormControl(this.today, {
      nonNullable: true,
      validators: Validators.required,
    }),
    paidAmount: new FormControl<number | null>(this.fee.amount, [
      Validators.required,
      Validators.min(0.01),
    ]),
    paymentMethod: new FormControl<PaymentMethod>('PIX', { nonNullable: true }),
  });

  save(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.tuitionService
      .pay(this.fee.id, {
        paymentDate: value.paymentDate,
        paidAmount: value.paidAmount,
        paymentMethod: value.paymentMethod,
      })
      .pipe(first())
      .subscribe({
        next: (fee) => this.dialogRef.close(fee),
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao registrar o pagamento'));
        },
      });
  }
}
