import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { first } from 'rxjs';
import { PAYMENT_METHOD_LABELS } from '../../../common/constants/bills';
import { formatDate, formatMoney } from '../../../shared/utils/format';
import { CONTRACT_TYPE_LABELS, ContractDto } from '../finance.dto';
import { FinanceService } from '../finance.service';

/** Todos os contratos do professor. */
@Component({
  selector: 'app-contracts-history-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>Contratos de {{ data.name }}</h2>
    <mat-dialog-content>
      @if (contracts(); as list) {
        @if (!list.length) {
          <p>Nenhum contrato.</p>
        }
        @for (c of list; track c.id) {
          <div class="contract">
            <strong>{{ typeLabels[c.type] }} · {{ money(c.baseSalary) }}/mês</strong>
            @if (c.active) {
              <span class="badge badge-success ms-1">Ativo</span>
            }
            <div class="muted">
              {{ date(c.hireDate) }} até {{ c.endDate ? date(c.endDate) : 'hoje' }}
              @if (c.paymentMethod) {
                · {{ methodLabels[c.paymentMethod] }}
              }
              @if (c.paymentDay) {
                · dia {{ c.paymentDay }}
              }
            </div>
            @if (c.notes) {
              <div class="muted">{{ c.notes }}</div>
            }
          </div>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button matButton type="button" mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    .contract {
      padding: 0.6rem 0;
      border-bottom: 1px solid var(--color-border-subtle);
    }
    .muted {
      font-size: 13px;
      color: var(--color-on-surface-variant);
    }
  `,
})
export class ContractsHistoryDialogComponent implements OnInit {
  private readonly financeService = inject(FinanceService);
  readonly data: { id: string; name: string } = inject(MAT_DIALOG_DATA);
  readonly contracts = signal<ContractDto[] | null>(null);
  readonly money = formatMoney;
  readonly date = formatDate;
  readonly typeLabels = CONTRACT_TYPE_LABELS;
  readonly methodLabels = PAYMENT_METHOD_LABELS;

  ngOnInit(): void {
    this.financeService
      .contracts(this.data.id)
      .pipe(first())
      .subscribe({ next: (list) => this.contracts.set(list), error: () => this.contracts.set([]) });
  }
}
