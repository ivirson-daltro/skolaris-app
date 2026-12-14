import {
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { first } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { ClassDto } from '../../classes/dtos/class.dto';
import { ClassesService } from '../../classes/services/classes.service';
import { BatchPayload, BatchResult, todayIso } from '../tuition.dto';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';
import { TuitionService } from '../tuition.service';

/**
 * Geração em lote: uma mensalidade por aluno ativo e mês. Primeiro mostra
 * quantas serão criadas (prévia), depois grava. Fecha com o resultado.
 */
@Component({
  selector: 'app-batch-dialog',
  imports: [
    MoneyMaskDirective,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIcon,
  ],
  template: `
    <h2 mat-dialog-title>Gerar mensalidades em lote</h2>
    <form [formGroup]="form" (ngSubmit)="generate()">
      <mat-dialog-content>
        <p class="hint">
          Uma mensalidade por aluno ativo e por mês. Quem já tem mensalidade no mês é pulado, então
          dá para gerar de novo sem duplicar.
        </p>
        <mat-form-field appearance="outline">
          <mat-label>Alunos</mat-label>
          <mat-select formControlName="classId">
            <mat-option [value]="null">Todos os alunos ativos</mat-option>
            @for (item of classes(); track item.id) {
              <mat-option [value]="item.id"
                >Turma {{ item.name }} ({{ item.schoolYear }})</mat-option
              >
            }
          </mat-select>
        </mat-form-field>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>De (mês)</mat-label>
            <input matInput type="month" formControlName="fromMonth" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Até (mês)</mat-label>
            <input matInput type="month" formControlName="toMonth" />
          </mat-form-field>
        </div>
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Dia do vencimento</mat-label>
            <input matInput type="number" min="1" max="31" formControlName="dueDay" />
            <mat-hint>Em meses mais curtos, vence no último dia.</mat-hint>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valor (R$)</mat-label>
            <input matInput appMoneyMask formControlName="amount" />
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (opcional)</mat-label>
          <input matInput formControlName="description" maxlength="200" />
        </mat-form-field>

        @if (rangeError()) {
          <p class="error">{{ rangeError() }}</p>
        }
        @if (preview(); as result) {
          <p class="preview">
            <mat-icon>info</mat-icon>
            @if (result.created) {
              Serão criadas <strong>{{ result.created }}</strong> mensalidades ({{
                result.students
              }}
              alunos × {{ result.months }} meses).
            } @else {
              Nenhuma mensalidade a criar.
            }
            @if (result.skipped) {
              {{ result.skipped }} já existiam e serão puladas.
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
            (click)="loadPreview()"
            [disabled]="form.invalid || !!rangeError() || saving()"
          >
            Ver quantas serão criadas
          </button>
        } @else {
          <button
            mat-flat-button
            type="submit"
            [disabled]="form.invalid || !preview()!.created || saving()"
          >
            Gerar {{ preview()!.created }} mensalidades
          </button>
        }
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
    .hint {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
    .preview {
      display: flex;
      gap: 0.5rem;
      align-items: flex-start;
      flex-wrap: wrap;
      padding: 0.75rem;
      border-radius: var(--radius-md, 8px);
      background: var(--color-primary-item, rgba(0, 0, 92, 0.08));
    }
    .error {
      color: var(--color-error, #b3261e);
      font-size: 13px;
    }
  `,
})
export class BatchDialogComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<BatchDialogComponent, BatchResult>);
  private readonly tuitionService = inject(TuitionService);
  private readonly classesService = inject(ClassesService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly classes = signal<ClassDto[]>([]);
  readonly preview = signal<BatchResult | null>(null);
  readonly rangeError = signal<string | null>(null);
  readonly saving = signal(false);

  private readonly year = todayIso().slice(0, 4);

  readonly form = new FormGroup({
    classId: new FormControl<string | null>(null),
    fromMonth: new FormControl(todayIso().slice(0, 7), {
      nonNullable: true,
      validators: Validators.required,
    }),
    toMonth: new FormControl(`${this.year}-12`, {
      nonNullable: true,
      validators: Validators.required,
    }),
    dueDay: new FormControl<number | null>(10, [
      Validators.required,
      Validators.min(1),
      Validators.max(31),
    ]),
    amount: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    description: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.classesService
      .findAll()
      .pipe(first())
      .subscribe((classes) =>
        this.classes.set(
          classes
            .filter((c) => c.active)
            .sort((a, b) => b.schoolYear - a.schoolYear || a.name.localeCompare(b.name)),
        ),
      );

    // Qualquer mudança invalida a prévia.
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.preview.set(null);
      this.rangeError.set(this.checkRange());
    });
  }

  loadPreview(): void {
    this.send(true);
  }

  generate(): void {
    this.send(false);
  }

  private checkRange(): string | null {
    const { fromMonth, toMonth } = this.form.getRawValue();
    if (!fromMonth || !toMonth) return null;
    if (fromMonth > toMonth) return 'O mês inicial deve ser anterior ao final.';
    const [fy, fm] = fromMonth.split('-').map(Number);
    const [ty, tm] = toMonth.split('-').map(Number);
    if ((ty - fy) * 12 + (tm - fm) + 1 > 12) return 'Gere no máximo 12 meses de uma vez.';
    return null;
  }

  private send(preview: boolean): void {
    if (this.form.invalid || this.rangeError()) return;
    const value = this.form.getRawValue();
    const payload: BatchPayload = {
      classId: value.classId,
      fromMonth: value.fromMonth,
      toMonth: value.toMonth,
      dueDay: Number(value.dueDay),
      amount: Number(value.amount),
      description: value.description.trim() || null,
      preview,
    };
    this.saving.set(true);
    this.tuitionService
      .batch(payload)
      .pipe(first())
      .subscribe({
        next: (result) => {
          this.saving.set(false);
          if (preview) this.preview.set(result);
          else this.dialogRef.close(result);
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao gerar as mensalidades'));
        },
      });
  }
}
