import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { first } from 'rxjs';
import { EXPENSE_CATEGORIES } from '../../../common/constants/bills';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { PayableDto } from '../finance.dto';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';
import { FinanceService } from '../finance.service';

/** Nova conta a pagar ou alteração de uma pendente. */
@Component({
  selector: 'app-payable-dialog',
  imports: [
    MoneyMaskDirective,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ payable ? 'Alterar conta' : 'Nova conta a pagar' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <mat-form-field appearance="outline">
          <mat-label>Descrição</mat-label>
          <input
            matInput
            formControlName="description"
            maxlength="200"
            placeholder="Ex.: Conta de luz de março"
          />
          @if (form.controls.description.hasError('required')) {
            <mat-error>Informe a descrição</mat-error>
          }
        </mat-form-field>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Fornecedor (opcional)</mat-label>
            <input matInput formControlName="supplier" maxlength="120" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Categoria</mat-label>
            <input matInput formControlName="category" [matAutocomplete]="auto" maxlength="60" />
            <mat-autocomplete #auto="matAutocomplete">
              @for (option of suggestions(); track option) {
                <mat-option [value]="option">{{ option }}</mat-option>
              }
            </mat-autocomplete>
          </mat-form-field>
        </div>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Vencimento</mat-label>
            <input matInput type="date" formControlName="dueDate" />
            @if (form.controls.dueDate.hasError('required')) {
              <mat-error>Informe o vencimento</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valor (R$)</mat-label>
            <input matInput appMoneyMask formControlName="amount" />
            @if (form.controls.amount.invalid) {
              <mat-error>Maior que zero</mat-error>
            }
          </mat-form-field>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">
          {{ payable ? 'Salvar' : 'Criar' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    mat-form-field {
      width: 100%;
    }
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
  `,
})
export class PayableDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<PayableDialogComponent, boolean>);
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  readonly payable: PayableDto | null = inject(MAT_DIALOG_DATA, { optional: true });
  readonly saving = signal(false);

  readonly form = new FormGroup({
    description: new FormControl(this.payable?.description ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    supplier: new FormControl(this.payable?.supplier ?? '', { nonNullable: true }),
    category: new FormControl(this.payable?.category ?? '', { nonNullable: true }),
    dueDate: new FormControl(this.payable?.dueDate ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    amount: new FormControl<number | null>(this.payable?.amount ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
  });

  private readonly typed = toSignal(this.form.controls.category.valueChanges, {
    initialValue: this.form.controls.category.value,
  });
  readonly suggestions = computed(() => {
    const text = this.typed().trim().toLowerCase();
    return EXPENSE_CATEGORIES.filter((c) => !text || c.toLowerCase().includes(text));
  });

  save(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const payload = {
      description: value.description.trim(),
      supplier: value.supplier.trim() || null,
      category: value.category.trim() || null,
      dueDate: value.dueDate,
      amount: Number(value.amount),
    };
    const request = this.payable
      ? this.financeService.updatePayable(this.payable.id, payload)
      : this.financeService.createPayable(payload);
    this.saving.set(true);
    request.pipe(first()).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar a conta'));
      },
    });
  }
}
