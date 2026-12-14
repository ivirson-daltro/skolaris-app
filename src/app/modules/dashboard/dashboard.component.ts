import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { formatDateTime, KIND_LABELS } from '../announcements/announcement.dto';
import { AuthService } from '../auth/services/auth.service';
import { eventTime } from '../events/event.dto';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { formatDate, formatMoney, formatMonth, MONTH_NAMES } from '../../shared/utils/format';
import { DashboardDto, subscriptionBanner } from './dashboard.dto';
import { DashboardService } from './dashboard.service';

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

/**
 * Visão geral da escola. Mostra só os blocos dos papéis da pessoa: escola
 * (administrador), financeiro, turmas (professor), filhos (responsável),
 * próximos eventos e comunicados.
 */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, MatButtonModule, MatIcon],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../shared/styles/page.scss', './dashboard.component.scss'],
})
export class DashboardComponent implements OnInit {
  private readonly service = inject(DashboardService);
  private readonly toastService = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly money = formatMoney;
  readonly date = formatDate;
  readonly month = formatMonth;
  readonly dateTime = formatDateTime;
  readonly time = eventTime;
  readonly kindLabels = KIND_LABELS;

  readonly firstName = (this.auth.getUser()?.name ?? '').trim().split(/\s+/)[0] ?? '';
  readonly data = signal<DashboardDto | null>(null);
  readonly banner = computed(() => subscriptionBanner(this.data()?.subscription ?? null));

  readonly todayLabel = computed(() => {
    const today = this.data()?.today;
    if (!today) return '';
    const [y, m, d] = today.split('-').map(Number);
    const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${weekday}, ${d} de ${MONTH_NAMES[m - 1].toLowerCase()} de ${y}`;
  });

  ngOnInit(): void {
    this.service
      .get()
      .pipe(first())
      .subscribe({
        next: (data) => this.data.set(data),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar a visão geral')),
      });
  }

  /** "dia 10" ou "10 a 12/03" para a lista de eventos. */
  eventDay(event: DashboardDto['events'][number]): string {
    const start = formatDate(event.startDate).slice(0, 5);
    if (!event.endDate) return start;
    return `${start} a ${formatDate(event.endDate).slice(0, 5)}`;
  }
}
