import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { filter, first } from 'rxjs';
import { UserRoles } from '../../common/constants/user-roles.enum';
import { AREA_ROLES } from '../../core/navigation/app-navigation';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { formatDate, MONTH_NAMES, todayIso } from '../../shared/utils/format';
import { AuthService } from '../auth/services/auth.service';
import { ClassDto } from '../classes/dtos/class.dto';
import { ClassesService } from '../classes/services/classes.service';
import { addMonths, CalendarDay, monthGrid, WEEKDAYS } from './calendar';
import { EventDialogComponent, EventDialogData } from './event-dialog.component';
import { EventDto, eventTime, happensOn } from './event.dto';
import { EventsService } from './events.service';

/** Até quantos eventos aparecem dentro do dia; o resto vira "+N". */
const PER_DAY = 3;

/**
 * Calendário de eventos: gerais (escola inteira) e de turma. O
 * administrador cadastra; os outros consultam (o responsável vê os gerais
 * e os das turmas dos filhos, filtrados pela API).
 */
@Component({
  selector: 'app-events',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './events.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../shared/styles/page.scss', './events.component.scss'],
})
export class EventsComponent implements OnInit {
  private readonly eventsService = inject(EventsService);
  private readonly classesService = inject(ClassesService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthService);

  readonly canManage = this.auth.hasAnyRole(AREA_ROLES.eventsManage);
  /** Filtro por turma: só para a equipe (o responsável já vê só as dele). */
  readonly canFilter = this.auth.hasAnyRole([
    UserRoles.ADMIN,
    UserRoles.TEACHER,
    UserRoles.FINANCE,
  ]);

  readonly weekdays = WEEKDAYS;
  readonly perDay = PER_DAY;
  readonly date = formatDate;
  readonly time = eventTime;
  readonly today = todayIso();

  readonly month = signal(this.today.slice(0, 7));
  readonly events = signal<EventDto[] | null>(null);
  readonly classes = signal<ClassDto[]>([]);
  readonly classId = new FormControl<string | null>(null);

  readonly weeks = computed(() => monthGrid(this.month()));
  readonly monthLabel = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    return `${MONTH_NAMES[m - 1]} de ${y}`;
  });

  /** Eventos de cada dia da grade. */
  readonly byDay = computed(() => {
    const map = new Map<string, EventDto[]>();
    const events = this.events() ?? [];
    for (const week of this.weeks()) {
      for (const day of week) {
        map.set(
          day.date,
          events.filter((e) => happensOn(e, day.date)),
        );
      }
    }
    return map;
  });

  /** Lista do mês, abaixo do calendário. */
  readonly monthEvents = computed(() => {
    const month = this.month();
    return (this.events() ?? []).filter(
      (e) => e.startDate.slice(0, 7) <= month && (e.endDate ?? e.startDate).slice(0, 7) >= month,
    );
  });

  ngOnInit(): void {
    if (this.canFilter || this.canManage) {
      this.classesService
        .findAll()
        .pipe(first())
        .subscribe({
          next: (classes) =>
            this.classes.set(
              [...classes].sort(
                (a, b) => b.schoolYear - a.schoolYear || a.name.localeCompare(b.name),
              ),
            ),
          error: () => this.classes.set([]),
        });
    }
    this.classId.valueChanges.subscribe(() => this.load());
    this.load();
  }

  load(): void {
    const weeks = this.weeks();
    const from = weeks[0][0].date;
    const to = weeks[weeks.length - 1][6].date;
    this.eventsService
      .list(from, to, this.classId.value)
      .pipe(first())
      .subscribe({
        next: (events) => this.events.set(events),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os eventos')),
      });
  }

  move(delta: number): void {
    this.month.set(addMonths(this.month(), delta));
    this.load();
  }

  goToday(): void {
    this.month.set(this.today.slice(0, 7));
    this.load();
  }

  eventsOn(day: CalendarDay): EventDto[] {
    return this.byDay().get(day.date) ?? [];
  }

  /** Clique no dia vazio: o administrador cria um evento nele. */
  pickDay(day: CalendarDay): void {
    if (this.canManage) this.open({ date: day.date });
  }

  open(options: { event?: EventDto; date?: string }): void {
    this.dialog
      .open<EventDialogComponent, EventDialogData, boolean>(EventDialogComponent, {
        width: '560px',
        data: { ...options, canManage: this.canManage, classes: this.classes() },
      })
      .afterClosed()
      .pipe(filter(Boolean))
      .subscribe(() => this.load());
  }
}
