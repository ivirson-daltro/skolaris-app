import {
  Component,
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
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { ReportCardViewComponent } from '../../../report-cards/components/report-card-view/report-card-view.component';
import { ReportCardDto } from '../../../report-cards/report-card.dto';
import {
  formatDate,
  formatMoney,
  formatMonth,
  PAYMENT_METHOD_LABELS,
  SITUATION_LABELS,
  TuitionDto,
} from '../../../tuition/tuition.dto';
import { MyChildrenService } from '../../my-children.service';

/** Um aluno do responsável: boletim e mensalidades (só consulta). */
@Component({
  selector: 'app-child',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatTabsModule,
    MatIcon,
    ReportCardViewComponent,
  ],
  templateUrl: './child.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './child.component.scss',
})
export class ChildComponent implements OnInit {
  private readonly myChildrenService = inject(MyChildrenService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly month = formatMonth;
  readonly situationLabels = SITUATION_LABELS;
  readonly methodLabels = PAYMENT_METHOD_LABELS;

  readonly report = signal<ReportCardDto | null>(null);
  readonly fees = signal<TuitionDto[] | null>(null);
  readonly failed = signal(false);
  readonly tabIndex = signal(0);
  readonly yearControl = new FormControl<number | null>(null);

  private studentId = '';

  ngOnInit(): void {
    const snapshot = this.route.snapshot;
    this.studentId = snapshot.paramMap.get('id') ?? '';
    this.tabIndex.set(snapshot.queryParamMap.get('tab') === 'tuition' ? 1 : 0);

    this.loadReport();
    this.myChildrenService
      .tuition(this.studentId)
      .pipe(first())
      .subscribe({
        next: (fees) => this.fees.set(fees),
        error: () => this.fees.set([]),
      });

    this.yearControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((year) => {
      if (year && year !== this.report()?.schoolYear) this.loadReport(year);
    });
  }

  onTabChange(index: number): void {
    this.tabIndex.set(index);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: index === 1 ? 'tuition' : null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  print(): void {
    window.print();
  }

  badgeClass(fee: TuitionDto): string {
    return {
      pending: 'badge-info',
      late: 'badge-danger',
      paid: 'badge-success',
      canceled: 'badge-warning',
    }[fee.situation];
  }

  private loadReport(year?: number): void {
    this.myChildrenService
      .reportCard(this.studentId, year)
      .pipe(first())
      .subscribe({
        next: (report) => {
          this.failed.set(false);
          this.report.set(report);
          this.yearControl.setValue(report.schoolYear, { emitEvent: false });
        },
        error: (err) => {
          this.failed.set(true);
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar o boletim'));
        },
      });
  }
}
