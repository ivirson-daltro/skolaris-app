import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';
import { BillSituation, SITUATION_LABELS, SituationTotal } from '../../../common/constants/bills';
import { formatMoney } from '../../../shared/utils/format';

/** Totais por situação (pendentes, atrasadas, pagas, canceladas). Clicar filtra. */
@Component({
  selector: 'app-bill-summary',
  template: `
    <div class="summary">
      @for (key of order; track key) {
        <button
          type="button"
          class="summary-card"
          [class]="key"
          [class.selected]="selected() === key"
          (click)="pick.emit(key)"
        >
          <span class="label">{{ labels()[key] }}s</span>
          <span class="amount">{{ money(summary()[key].amount) }}</span>
          <span class="count">
            {{ summary()[key].count }} {{ summary()[key].count === 1 ? one() : many() }}
          </span>
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .summary {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1rem;
      margin: 1rem 0;
    }
    @media (max-width: 900px) {
      .summary {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    .summary-card {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 14px 16px;
      border: 1px solid var(--color-border-subtle);
      border-left: 4px solid var(--accent);
      border-radius: var(--radius-md);
      background: var(--color-surface);
      color: var(--color-on-surface);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .summary-card:hover {
      box-shadow: 0 1px 6px rgba(0, 0, 0, 0.08);
    }
    .summary-card.selected {
      background: var(--color-primary-item);
    }
    .pending {
      --accent: #1e88e5;
    }
    .late {
      --accent: #d32f2f;
    }
    .paid {
      --accent: #2e7d32;
    }
    .canceled {
      --accent: #9e9e9e;
    }
    .label,
    .count {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
    .count {
      font-size: 12px;
    }
    .amount {
      font-size: 22px;
      font-weight: 600;
    }
  `,
})
export class BillSummaryComponent {
  readonly summary = input.required<Record<BillSituation, SituationTotal>>();
  readonly selected = input<string | null>(null);
  /** Nome no singular e plural: "conta"/"contas". */
  readonly one = input('registro');
  readonly many = input('registros');
  readonly pick = output<BillSituation>();

  readonly order: BillSituation[] = ['pending', 'late', 'paid', 'canceled'];
  readonly labels = input<Record<BillSituation, string>>(SITUATION_LABELS);
  readonly money = formatMoney;
}
