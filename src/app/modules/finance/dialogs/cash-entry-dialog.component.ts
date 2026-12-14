import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { first } from 'rxjs';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_OPTIONS,
  PaymentMethod,
} from '../../../common/constants/bills';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { todayIso } from '../../../shared/utils/format';
import { CashEntryDto, CashType } from '../finance.dto';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';
import { FinanceService } from '../finance.service';

export interface CashEntryDialogData {
  entry?: CashEntryDto;
  /** Categorias já usadas na escola, para sugerir. */
  categories: string[];
}

/** Lançamento manual no caixa (entrada ou saída já realizada). */
@Component({
  selector: 'app-cash-entry-dialog',
  imports: [
    MoneyMaskDirective,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.entry ? 'Alterar lançamento' : 'Novo lançamento' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <mat-button-toggle-group formControlName="type" class="type" aria-label="Tipo">
          <mat-button-toggle value="ENTRADA">Entrada</mat-button-toggle>
          <mat-button-toggle value="SAIDA">Saída</mat-button-toggle>
        </mat-button-toggle-group>
        <mat-form-field appearance="outline">
          <mat-label>Descrição</mat-label>
          <input matInput formControlName="description" maxlength="200" />
          @if (form.controls.description.hasError('required')) {
            <mat-error>Informe a descrição</mat-error>
          }
        </mat-form-field>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Data</mat-label>
            <input matInput type="date" formControlName="date" [max]="today" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valor (R$)</mat-label>
            <input matInput appMoneyMask formControlName="amount" />
            @if (form.controls.amount.invalid) {
              <mat-error>Maior que zero</mat-error>
            }
          </mat-form-field>
        </div>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Categoria</mat-label>
            <input matInput formControlName="category" [matAutocomplete]="auto" maxlength="60" />
            <mat-autocomplete #auto="matAutocomplete">
              @for (option of suggestions(); track option) {
                <mat-option [value]="option">{{ option }}</mat-option>
              }
            </mat-autocomplete>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Forma</mat-label>
            <mat-select formControlName="paymentMethod">
              <mat-option [value]="null">—</mat-option>
              @for (option of methods; track option.value) {
                <mat-option [value]="option.value">{{ option.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        <p class="hint">
          Para uma despesa que ainda vai vencer, use Contas a pagar. Mensalidades e pagamentos de
          professores entram aqui sozinhos quando são pagos.
        </p>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">Salvar</button>
      </mat-dialog-actions>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    mat-form-field {
      width: 100%;
    }
    .type {
      margin-bottom: 1rem;
    }
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
    .hint {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
  `,
})
export class CashEntryDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<CashEntryDialogComponent, boolean>);
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  readonly data: CashEntryDialogData = inject(MAT_DIALOG_DATA);

  readonly methods = PAYMENT_METHOD_OPTIONS;
  readonly today = todayIso();
  readonly saving = signal(false);

  private readonly entry = this.data.entry;
  readonly form = new FormGroup({
    type: new FormControl<CashType>(this.entry?.type ?? 'SAIDA', { nonNullable: true }),
    description: new FormControl(this.entry?.description ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    date: new FormControl(this.entry?.date ?? this.today, {
      nonNullable: true,
      validators: Validators.required,
    }),
    amount: new FormControl<number | null>(this.entry?.amount ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    category: new FormControl(this.entry?.category ?? '', { nonNullable: true }),
    paymentMethod: new FormControl<PaymentMethod | null>(this.entry?.paymentMethod ?? null),
  });

  private readonly type = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  private readonly typed = toSignal(this.form.controls.category.valueChanges, {
    initialValue: this.form.controls.category.value,
  });

  /** Sugestões do tipo escolhido mais as já usadas, filtradas pelo que foi digitado. */
  readonly suggestions = computed(() => {
    const base = this.type() === 'ENTRADA' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const all = [...new Set([...base, ...this.data.categories])];
    const text = this.typed().trim().toLowerCase();
    return text ? all.filter((c) => c.toLowerCase().includes(text)) : all;
  });

  save(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const payload = {
      type: value.type,
      date: value.date,
      amount: Number(value.amount),
      description: value.description.trim(),
      category: value.category.trim() || null,
      paymentMethod: value.paymentMethod,
    };
    const request = this.entry
      ? this.financeService.updateEntry(this.entry.id, payload)
      : this.financeService.createEntry(payload);
    this.saving.set(true);
    request.pipe(first()).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar o lançamento'));
      },
    });
  }
}
