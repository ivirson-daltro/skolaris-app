import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { first } from 'rxjs';
import { PAYMENT_METHOD_OPTIONS, PaymentMethod } from '../../../common/constants/bills';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { todayIso } from '../../../shared/utils/format';
import { CONTRACT_TYPE_OPTIONS, ContractDto, ContractType } from '../finance.dto';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';
import { FinanceService } from '../finance.service';

export interface ContractDialogData {
  teacher: { id: string; name: string };
  contract?: ContractDto | null;
}

/** Contrato do professor: tipo, valor, forma e dia de pagamento. */
@Component({
  selector: 'app-contract-dialog',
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
    <h2 mat-dialog-title>{{ contract ? 'Alterar contrato' : 'Novo contrato' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <p>
          <strong>{{ data.teacher.name }}</strong>
        </p>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Tipo</mat-label>
            <mat-select formControlName="type">
              @for (option of types; track option.value) {
                <mat-option [value]="option.value">{{ option.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valor mensal (R$)</mat-label>
            <input matInput appMoneyMask formControlName="baseSalary" />
            @if (form.controls.baseSalary.invalid) {
              <mat-error>Maior que zero</mat-error>
            }
          </mat-form-field>
        </div>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Início</mat-label>
            <input matInput type="date" formControlName="hireDate" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Fim previsto (opcional)</mat-label>
            <input matInput type="date" formControlName="endDate" />
          </mat-form-field>
        </div>
        <div class="three">
          <mat-form-field appearance="outline">
            <mat-label>Forma de pagamento</mat-label>
            <mat-select formControlName="paymentMethod">
              <mat-option [value]="null">—</mat-option>
              @for (option of methods; track option.value) {
                <mat-option [value]="option.value">{{ option.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Dia de pagamento</mat-label>
            <input matInput type="number" min="1" max="31" formControlName="paymentDay" />
            <mat-hint>Do mês seguinte. Padrão: 5.</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Horas semanais</mat-label>
            <input matInput type="number" min="1" max="80" formControlName="weeklyHours" />
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Benefícios (opcional)</mat-label>
          <input
            matInput
            formControlName="benefits"
            maxlength="300"
            placeholder="Ex.: vale-transporte"
          />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Observações (opcional)</mat-label>
          <textarea matInput rows="2" formControlName="notes" maxlength="500"></textarea>
        </mat-form-field>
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
    .two,
    .three {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
    .three {
      grid-template-columns: 1fr 1fr 1fr;
    }
  `,
})
export class ContractDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ContractDialogComponent, boolean>);
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  readonly data: ContractDialogData = inject(MAT_DIALOG_DATA);
  readonly contract = this.data.contract ?? null;

  readonly types = CONTRACT_TYPE_OPTIONS;
  readonly methods = PAYMENT_METHOD_OPTIONS;
  readonly saving = signal(false);

  readonly form = new FormGroup({
    type: new FormControl<ContractType>(this.contract?.type ?? 'EMPLOYEE', { nonNullable: true }),
    baseSalary: new FormControl<number | null>(this.contract?.baseSalary ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    hireDate: new FormControl(this.contract?.hireDate ?? todayIso(), {
      nonNullable: true,
      validators: Validators.required,
    }),
    endDate: new FormControl(this.contract?.endDate ?? '', { nonNullable: true }),
    paymentMethod: new FormControl<PaymentMethod | null>(this.contract?.paymentMethod ?? 'PIX'),
    paymentDay: new FormControl<number | null>(this.contract?.paymentDay ?? 5, [
      Validators.min(1),
      Validators.max(31),
    ]),
    weeklyHours: new FormControl<number | null>(this.contract?.weeklyHours ?? null, [
      Validators.min(1),
      Validators.max(80),
    ]),
    benefits: new FormControl(this.contract?.benefits ?? '', { nonNullable: true }),
    notes: new FormControl(this.contract?.notes ?? '', { nonNullable: true }),
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const payload = {
      teacherId: this.data.teacher.id,
      type: v.type,
      baseSalary: Number(v.baseSalary),
      hireDate: v.hireDate,
      endDate: v.endDate || null,
      paymentMethod: v.paymentMethod,
      paymentDay: v.paymentDay ? Number(v.paymentDay) : null,
      weeklyHours: v.weeklyHours ? Number(v.weeklyHours) : null,
      benefits: v.benefits.trim() || null,
      notes: v.notes.trim() || null,
    };
    const request = this.contract
      ? this.financeService.updateContract(this.contract.id, payload)
      : this.financeService.createContract(payload);
    this.saving.set(true);
    request.pipe(first()).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar o contrato'));
      },
    });
  }
}
