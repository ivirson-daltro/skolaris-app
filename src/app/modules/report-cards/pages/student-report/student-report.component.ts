import { Location } from '@angular/common';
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
import { MatOption, MatSelect } from '@angular/material/select';
import { ActivatedRoute, Router } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { ReportCardViewComponent } from '../../components/report-card-view/report-card-view.component';
import { ReportCardDto } from '../../report-card.dto';
import { ReportCardsService } from '../../report-cards.service';

/**
 * Boletim do aluno: notas e frequência por disciplina e período do ano letivo.
 * "Imprimir / salvar PDF" usa a impressão do navegador (o CSS global de
 * impressão esconde menu e cabeçalho).
 */
@Component({
  selector: 'app-student-report',
  imports: [
    ReportCardViewComponent,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelect,
    MatOption,
    MatIcon,
  ],
  templateUrl: './student-report.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './student-report.component.scss',
})
export class StudentReportComponent implements OnInit {
  private readonly reportCards = inject(ReportCardsService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly destroyRef = inject(DestroyRef);

  readonly report = signal<ReportCardDto | null>(null);
  readonly failed = signal(false);
  readonly yearControl = new FormControl<number | null>(null);

  private studentId = '';

  ngOnInit(): void {
    this.studentId = this.route.snapshot.paramMap.get('id') ?? '';
    const year = Number(this.route.snapshot.queryParamMap.get('schoolYear'));
    this.load(Number.isInteger(year) && year > 0 ? year : undefined);

    this.yearControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      if (value && value !== this.report()?.schoolYear) this.load(value);
    });
  }

  private load(year?: number): void {
    this.reportCards
      .studentReport(this.studentId, year)
      .pipe(first())
      .subscribe({
        next: (report) => {
          this.failed.set(false);
          this.report.set(report);
          this.yearControl.setValue(report.schoolYear, { emitEvent: false });
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { schoolYear: report.schoolYear },
            replaceUrl: true,
          });
        },
        error: (err) => {
          this.failed.set(true);
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar o boletim'));
        },
      });
  }

  back(): void {
    this.location.back();
  }

  print(): void {
    window.print();
  }
}
