import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { ReportCardDto } from '../../report-card.dto';

const GRADE = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
const PERCENT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/**
 * Boletim (cabeçalho e tabela de disciplinas × períodos). Só exibe: quem
 * usa busca os dados (equipe da escola ou painel do responsável).
 */
@Component({
  selector: 'app-report-card-view',
  templateUrl: './report-card-view.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './report-card-view.component.scss',
})
export class ReportCardViewComponent {
  readonly report = input.required<ReportCardDto>();

  /** 8.5 → "8,5". */
  grade(value: number | null): string {
    return value === null ? '—' : GRADE.format(value);
  }

  /** 95 → "95%". */
  percent(value: number | null): string {
    return value === null ? '—' : `${PERCENT.format(value)}%`;
  }
}
