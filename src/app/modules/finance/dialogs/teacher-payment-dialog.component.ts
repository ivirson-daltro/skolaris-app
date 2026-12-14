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
import { todayIso } from '../../../shared/utils/format';
import { TeacherFinanceDto, TeacherPaymentDto } from '../finance.dto';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';
import { FinanceService } from '../finance.service';

export interface TeacherPaymentDialogData {
  /** Alterar um pendente. */
  payment?: TeacherPaymentDto;
  /** Novo: professores com contrato ativo. */
  teachers?: TeacherFinanceDto[];
}

/** Pagamento avulso de um professor, ou alteração de um pendente. */
@Component({
  selector: 'app-teacher-payment-dialog',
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
    <h2 mat-dialog-title>{{ payment ? 'Alterar pagamento' : 'Novo pagamento' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        @if (payment) {
          <p>
            <strong>{{ payment.teacher.name }}</strong>
          </p>
        } @else {
          <mat-form-field appearance="outline">
            <mat-label>Professor</mat-label>
            <mat-select formControlName="teacherId" (selectionChange)="onTeacher($event.value)">
              @for (t of withContract; track t.id) {
                <mat-option [value]="t.id">{{ t.name }}</mat-option>
              }
            </mat-select>
            <mat-hint>Só professores com contrato ativo.</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Mês de referência</mat-label>
            <input matInput type="month" formControlName="referenceMonth" />
          </mat-form-field>
        }
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Vencimento</mat-label>
            <input matInput type="date" formControlName="dueDate" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valor (R$)</mat-label>
            <input matInput appMoneyMask formControlName="amount" />
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (opcional)</mat-label>
          <input
            matInput
            formControlName="description"
            maxlength="200"
            placeholder="Ex.: aulas extras"
          />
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
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
  `,
})
export class TeacherPaymentDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<TeacherPaymentDialogComponent, boolean>);
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  readonly data: TeacherPaymentDialogData = inject(MAT_DIALOG_DATA);
  readonly payment = this.data.payment;
  readonly withContract = (this.data.teachers ?? []).filter((t) => t.contract);
  readonly saving = signal(false);

  readonly form = new FormGroup({
    teacherId: new FormControl<string | null>(null, this.payment ? [] : [Validators.required]),
    referenceMonth: new FormControl(todayIso().slice(0, 7), { nonNullable: true }),
    dueDate: new FormControl(this.payment?.dueDate ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    amount: new FormControl<number | null>(this.payment?.amount ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    description: new FormControl(this.payment?.description ?? '', { nonNullable: true }),
  });

  /** Sugere o valor do contrato. */
  onTeacher(id: string): void {
    const teacher = this.withContract.find((t) => t.id === id);
    if (teacher?.contract && !this.form.controls.amount.value) {
      this.form.controls.amount.setValue(teacher.contract.baseSalary);
    }
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const base = {
      dueDate: v.dueDate,
      amount: Number(v.amount),
      description: v.description.trim() || null,
    };
    const contractId = this.withContract.find((t) => t.id === v.teacherId)?.contract?.id;
    const request = this.payment
      ? this.financeService.updateTeacherPayment(this.payment.id, base)
      : this.financeService.createTeacherPayment({
          ...base,
          contractId,
          referenceMonth: v.referenceMonth,
        });
    this.saving.set(true);
    request.pipe(first()).subscribe({
      next: () => this.dialogRef.close(true),
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar o pagamento'));
      },
    });
  }
}
