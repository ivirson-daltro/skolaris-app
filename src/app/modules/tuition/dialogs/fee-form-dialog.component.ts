import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { first } from 'rxjs';
import { ToastService } from '../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../shared/utils/api-error';
import { StudentDto } from '../../students/dtos/student.dto';
import { StudentsService } from '../../students/services/students.service';
import { todayIso, TuitionDto } from '../tuition.dto';
import { MoneyMaskDirective } from '../../../shared/directives/money-mask.directive';
import { TuitionService } from '../tuition.service';

/** Nova mensalidade avulsa, ou alteração de uma pendente (data = a mensalidade). */
@Component({
  selector: 'app-fee-form-dialog',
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
    <h2 mat-dialog-title>{{ fee ? 'Alterar mensalidade' : 'Nova mensalidade' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        @if (fee) {
          <p>
            <strong>{{ fee.student.name }}</strong>
          </p>
        } @else {
          <mat-form-field appearance="outline">
            <mat-label>Aluno</mat-label>
            <mat-select formControlName="studentId">
              @for (student of students(); track student.id) {
                <mat-option [value]="student.id">
                  {{ student.name }}
                  @if (student.class) {
                    <span class="hint">· {{ student.class.name }}</span>
                  }
                </mat-option>
              }
            </mat-select>
            @if (form.controls.studentId.hasError('required')) {
              <mat-error>Escolha o aluno</mat-error>
            }
          </mat-form-field>
        }
        <div class="two">
          <mat-form-field appearance="outline">
            <mat-label>Mês de referência</mat-label>
            <input matInput type="month" formControlName="referenceMonth" />
            @if (form.controls.referenceMonth.hasError('required')) {
              <mat-error>Informe o mês</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Vencimento</mat-label>
            <input matInput type="date" formControlName="dueDate" />
            @if (form.controls.dueDate.hasError('required')) {
              <mat-error>Informe o vencimento</mat-error>
            }
          </mat-form-field>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Valor (R$)</mat-label>
          <input matInput appMoneyMask formControlName="amount" />
          @if (form.controls.amount.invalid) {
            <mat-error>Informe um valor maior que zero</mat-error>
          }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Descrição (opcional)</mat-label>
          <input matInput formControlName="description" maxlength="200" />
        </mat-form-field>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">
          {{ fee ? 'Salvar' : 'Criar' }}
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
    .hint {
      color: var(--color-on-surface-variant);
      font-size: 0.85em;
    }
  `,
})
export class FeeFormDialogComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<FeeFormDialogComponent, TuitionDto>);
  private readonly tuitionService = inject(TuitionService);
  private readonly studentsService = inject(StudentsService);
  private readonly toastService = inject(ToastService);
  readonly fee: TuitionDto | null = inject(MAT_DIALOG_DATA, { optional: true });

  readonly students = signal<StudentDto[]>([]);
  readonly saving = signal(false);

  readonly form = new FormGroup({
    studentId: new FormControl<string | null>(null, this.fee ? [] : [Validators.required]),
    referenceMonth: new FormControl(
      this.fee ? this.fee.referenceMonth.slice(0, 7) : todayIso().slice(0, 7),
      { nonNullable: true, validators: Validators.required },
    ),
    dueDate: new FormControl(this.fee?.dueDate ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    amount: new FormControl<number | null>(this.fee?.amount ?? null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    description: new FormControl(this.fee?.description ?? '', { nonNullable: true }),
  });

  ngOnInit(): void {
    if (this.fee) return;
    this.studentsService
      .findAll({ status: 'active' })
      .pipe(first())
      .subscribe((students) =>
        this.students.set([...students].sort((a, b) => a.name.localeCompare(b.name))),
      );
  }

  save(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const payload = {
      referenceMonth: value.referenceMonth,
      dueDate: value.dueDate,
      amount: Number(value.amount),
      description: value.description.trim() || null,
    };
    const request = this.fee
      ? this.tuitionService.update(this.fee.id, payload)
      : this.tuitionService.create({ ...payload, studentId: value.studentId ?? undefined });

    this.saving.set(true);
    request.pipe(first()).subscribe({
      next: (fee) => this.dialogRef.close(fee),
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar a mensalidade'));
      },
    });
  }
}
