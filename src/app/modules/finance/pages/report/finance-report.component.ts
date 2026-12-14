import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { downloadCsv } from '../../../../shared/utils/csv';
import { formatMoney, formatMonth, todayIso } from '../../../../shared/utils/format';
import { FinanceReportDto } from '../../finance.dto';
import { FinanceService } from '../../finance.service';

/** Resumo do ano: entradas e saídas por mês e por categoria, e o que está em aberto. */
@Component({
  selector: 'app-finance-report',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIcon,
  ],
  templateUrl: './finance-report.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../finance-page.scss', './finance-report.component.scss'],
})
export class FinanceReportComponent implements OnInit {
  private readonly financeService = inject(FinanceService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = formatMoney;
  readonly month = formatMonth;

  private readonly currentYear = Number(todayIso().slice(0, 4));
  readonly years = [
    this.currentYear,
    this.currentYear - 1,
    this.currentYear - 2,
    this.currentYear - 3,
  ];
  readonly year = new FormControl(this.currentYear, { nonNullable: true });

  readonly report = signal<FinanceReportDto | null>(null);

  /** Maior valor do ano, para a escala das barras. */
  readonly scale = computed(() => {
    const months = this.report()?.months ?? [];
    return Math.max(1, ...months.map((m) => Math.max(m.income, m.expense)));
  });

  readonly incomeCategories = computed(() =>
    (this.report()?.categories ?? []).filter((c) => c.type === 'ENTRADA'),
  );
  readonly expenseCategories = computed(() =>
    (this.report()?.categories ?? []).filter((c) => c.type === 'SAIDA'),
  );

  ngOnInit(): void {
    this.year.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.load());
    this.load();
  }

  load(): void {
    this.financeService
      .report(this.year.value)
      .pipe(first())
      .subscribe({
        next: (data) => this.report.set(data),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar o relatório')),
      });
  }

  width(value: number): string {
    return `${Math.round((value / this.scale()) * 100)}%`;
  }

  share(value: number, total: number): string {
    return total ? `${Math.round((value / total) * 100)}%` : '—';
  }

  exportCsv(): void {
    const report = this.report();
    if (!report) return;
    downloadCsv(`relatorio-financeiro-${report.year}.csv`, [
      ['Mês', 'Entradas', 'Saídas', 'Saldo'],
      ...report.months.map((m) => [formatMonth(m.month), m.income, m.expense, m.balance]),
      ['Total', report.totals.income, report.totals.expense, report.totals.balance],
    ]);
  }
}
