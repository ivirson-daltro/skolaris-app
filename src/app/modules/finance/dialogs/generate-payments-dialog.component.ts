import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { first } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { todayIso } from '../../../shared/utils/format';
import { GenerateResult } from '../finance.dto';
import { FinanceService } from '../finance.service';

/** Gera os pagamentos do mês para os contratos vigentes (prévia antes). */
@Component({
  selector: 'app-generate-payments-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIcon,
  ],
  template: `
    <h2 mat-dialog-title>Gerar pagamentos do mês</h2>
    <mat-dialog-content>
      <p class="hint">
        Um pagamento por contrato vigente no mês, no valor do contrato, com vencimento no dia de
        pagamento do mês seguinte. Quem já tem pagamento no mês é pulado.
      </p>
      <mat-form-field appearance="outline">
        <mat-label>Mês trabalhado</mat-label>
        <input matInput type="month" [formControl]="month" />
      </mat-form-field>
      @if (preview(); as result) {
        <p class="preview">
          <mat-icon>info</mat-icon>
          @if (result.created) {
            Serão criados <strong>{{ result.created }}</strong> pagamentos ({{ result.contracts }}
            contratos vigentes).
          } @else {
            Nenhum pagamento a criar.
          }
          @if (result.skipped) {
            {{ result.skipped }} já existiam.
          }
        </p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close>Cancelar</button>
      @if (!preview()) {
        <button
          mat-flat-button
          type="button"
          (click)="send(true)"
          [disabled]="month.invalid || saving()"
        >
          Ver quantos serão criados
        </button>
      } @else {
        <button
          mat-flat-button
          type="button"
          (click)="send(false)"
          [disabled]="!preview()!.created || saving()"
        >
          Gerar {{ preview()!.created }} pagamentos
        </button>
      }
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
    .preview {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
      padding: 0.75rem;
      border-radius: var(--radius-md, 8px);
      background: var(--color-primary-item);
    }
  `,
})
export class GeneratePaymentsDialogComponent {
  private readonly dialogRef = inject(
    MatDialogRef<GeneratePaymentsDialogComponent, GenerateResult>,
  );
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  readonly preview = signal<GenerateResult | null>(null);
  readonly saving = signal(false);
  readonly month = new FormControl(todayIso().slice(0, 7), {
    nonNullable: true,
    validators: Validators.required,
  });

  constructor() {
    this.month.valueChanges.subscribe(() => this.preview.set(null));
  }

  send(preview: boolean): void {
    this.saving.set(true);
    this.financeService
      .generateTeacherPayments(this.month.value, preview)
      .pipe(first())
      .subscribe({
        next: (result) => {
          this.saving.set(false);
          if (preview) this.preview.set(result);
          else this.dialogRef.close(result);
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao gerar os pagamentos'));
        },
      });
  }
}
