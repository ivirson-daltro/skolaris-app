import { DatePipe, LowerCasePipe } from '@angular/common';
import {
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorIntl, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, first } from 'rxjs';
import { providePortuguesePaginatorIntl } from '../../shared/providers/paginator-intl.provider';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { SchoolUserDto } from '../users/dtos/user.dto';
import { UsersService } from '../users/services/users.service';
import {
  ACTION_LABELS,
  changesOf,
  FieldChange,
  summaryOf,
  TABLE_LABELS,
  TABLE_OPTIONS,
} from './audit-labels';
import { AuditAction, AuditEntry, AuditService } from './audit.service';

/**
 * Histórico de alterações da escola (somente consulta).
 *
 * Aceita ?tableName=...&recordId=... na URL, para outras telas abrirem o
 * histórico de um registro (ex.: "Histórico" no cadastro do professor).
 */
@Component({
  selector: 'app-audit',
  imports: [
    DatePipe,
    LowerCasePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIcon,
    MatInputModule,
    MatPaginatorModule,
    MatSelectModule,
    MatTableModule,
    MatTooltip,
  ],
  providers: [{ provide: MatPaginatorIntl, useFactory: providePortuguesePaginatorIntl }],
  templateUrl: './audit.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './audit.component.scss',
})
export class AuditComponent implements OnInit {
  private readonly auditService = inject(AuditService);
  private readonly usersService = inject(UsersService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly tableOptions = TABLE_OPTIONS;
  readonly tableLabels = TABLE_LABELS;
  readonly actionLabels = ACTION_LABELS;
  readonly actions = Object.keys(ACTION_LABELS) as AuditAction[];
  readonly displayedColumns = ['changedAt', 'user', 'action', 'record', 'summary', 'expand'];

  readonly entries = signal<AuditEntry[]>([]);
  readonly total = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(25);
  readonly users = signal<SchoolUserDto[]>([]);
  readonly expandedId = signal<string | null>(null);
  /** Filtro vindo de outra tela: um registro específico. */
  readonly recordFilter = signal<{ tableName: string; recordId: string } | null>(null);

  readonly filters = new FormGroup({
    tableName: new FormControl<string | null>(null),
    action: new FormControl<AuditAction | null>(null),
    changedBy: new FormControl<string | null>(null),
    from: new FormControl<string | null>(null),
    to: new FormControl<string | null>(null),
    search: new FormControl<string | null>(null),
  });

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const tableName = params.get('tableName');
    const recordId = params.get('recordId');
    if (tableName) this.filters.controls.tableName.setValue(tableName, { emitEvent: false });
    if (tableName && recordId) this.recordFilter.set({ tableName, recordId });

    this.usersService
      .findAll()
      .pipe(first())
      .subscribe({ next: (users) => this.users.set(users), error: () => this.users.set([]) });

    this.filters.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.pageIndex.set(0);
        this.load();
      });

    this.load();
  }

  load(): void {
    const value = this.filters.getRawValue();
    const record = this.recordFilter();
    this.auditService
      .findAll({
        ...value,
        recordId: record?.recordId,
        page: this.pageIndex() + 1,
        pageSize: this.pageSize(),
      })
      .pipe(first())
      .subscribe({
        next: (page) => {
          this.entries.set(page.items);
          this.total.set(page.total);
        },
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar o histórico')),
      });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  clearFilters(): void {
    this.recordFilter.set(null);
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
    this.filters.reset();
  }

  clearRecordFilter(): void {
    this.recordFilter.set(null);
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
    this.pageIndex.set(0);
    this.load();
  }

  toggle(entry: AuditEntry): void {
    this.expandedId.update((id) => (id === entry.id ? null : entry.id));
  }

  changes(entry: AuditEntry): FieldChange[] {
    return changesOf(entry);
  }

  summary(entry: AuditEntry): string {
    return summaryOf(entry);
  }

  tableLabel(table: string): string {
    return this.tableLabels[table] ?? table;
  }

  actionLabel(action: AuditAction): string {
    return this.actionLabels[action] ?? action;
  }

  actionClass(action: AuditAction): string {
    return { INSERT: 'badge-success', UPDATE: 'badge-info', DELETE: 'badge-danger' }[action];
  }

  author(entry: AuditEntry): string {
    if (entry.changedByName) return entry.changedByName;
    if (entry.changedByEmail) return entry.changedByEmail;
    return entry.source === 'database' ? 'Direto no banco' : 'Sistema';
  }
}
