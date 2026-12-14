import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { first, Observable } from 'rxjs';
import { PAYMENT_METHOD_OPTIONS, PaymentMethod, PayPayload } from '../../../common/constants/bills';
import { ToastService } from '../../services/toast.service';
import { apiErrorMessage } from '../../utils/api-error';
import { MoneyMaskDirective } from '../../directives/money-mask.directive';
import { todayIso } from '../../utils/format';

export interface PayBillDialogData {
  title: string;
  /** Resumo do que está sendo pago (uma linha por item). */
  lines: string[];
  amount: number;
  defaultMethod?: PaymentMethod | null;
  /** Texto de rodapé, ex.: "O valor sai do fluxo de caixa como despesa." */
  note: string;
  submit: (payload: PayPayload) => Observable<unknown>;
}

/** Registrar pagamento de uma conta ou pagamento de professor. Fecha com true. */
@Component({
  selector: 'app-pay-bill-dialog',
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
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <p class="summary">
          @for (line of data.lines; track $index) {
            <span>{{ line }}</span>
          }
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
        <p class="hint">{{ data.note }}</p>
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
      display: flex;
      flex-direction: column;
      margin-bottom: 1rem;
    }
    .summary span:first-child {
      font-weight: 600;
    }
    .hint {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
  `,
})
export class PayBillDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<PayBillDialogComponent, boolean>);
  private readonly toastService = inject(ToastService);
  readonly data: PayBillDialogData = inject(MAT_DIALOG_DATA);

  readonly methods = PAYMENT_METHOD_OPTIONS;
  readonly today = todayIso();
  readonly saving = signal(false);

  readonly form = new FormGroup({
    paymentDate: new FormControl(this.today, {
      nonNullable: true,
      validators: Validators.required,
    }),
    paidAmount: new FormControl<number | null>(this.data.amount, [
      Validators.required,
      Validators.min(0.01),
    ]),
    paymentMethod: new FormControl<PaymentMethod>(this.data.defaultMethod ?? 'PIX', {
      nonNullable: true,
    }),
  });

  save(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.data
      .submit({
        paymentDate: value.paymentDate,
        paidAmount: value.paidAmount,
        paymentMethod: value.paymentMethod,
      })
      .pipe(first())
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao registrar o pagamento'));
        },
      });
  }
}
