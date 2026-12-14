import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { first } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { todayIso } from '../../../shared/utils/format';
import { ContractDto } from '../finance.dto';
import { FinanceService } from '../finance.service';

/** Encerra o contrato numa data. Pagamentos já lançados continuam. */
@Component({
  selector: 'app-end-contract-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>Encerrar contrato</h2>
    <mat-dialog-content>
      <p>{{ data.teacherName }}</p>
      <mat-form-field appearance="outline">
        <mat-label>Data de encerramento</mat-label>
        <input matInput type="date" [formControl]="endDate" [min]="data.contract.hireDate" />
      </mat-form-field>
      <p class="hint">
        Pagamentos já lançados continuam. Os meses depois desta data não geram mais pagamento.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close>Voltar</button>
      <button
        mat-flat-button
        type="button"
        (click)="save()"
        [disabled]="endDate.invalid || saving()"
      >
        Encerrar
      </button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    mat-form-field {
      width: 100%;
    }
    .hint {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
  `,
})
export class EndContractDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<EndContractDialogComponent, boolean>);
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  readonly data: { contract: ContractDto; teacherName: string } = inject(MAT_DIALOG_DATA);
  readonly saving = signal(false);
  readonly endDate = new FormControl(todayIso(), {
    nonNullable: true,
    validators: Validators.required,
  });

  save(): void {
    this.saving.set(true);
    this.financeService
      .endContract(this.data.contract.id, this.endDate.value)
      .pipe(first())
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao encerrar o contrato'));
        },
      });
  }
}
