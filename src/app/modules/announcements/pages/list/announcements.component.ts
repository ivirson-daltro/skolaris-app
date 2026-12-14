import { NgTemplateOutlet } from '@angular/common';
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
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { debounceTime, first, merge } from 'rxjs';
import { UserRoles } from '../../../../common/constants/user-roles.enum';
import { AREA_ROLES } from '../../../../core/navigation/app-navigation';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { AuthService } from '../../../auth/services/auth.service';
import {
  AnnouncementListItem,
  AnnouncementStatus,
  AUDIENCE_LABELS,
  formatDateTime,
  InboxItem,
  KIND_LABELS,
} from '../../announcement.dto';
import { AnnouncementsService } from '../../announcements.service';

/**
 * Comunicados. Administrador e financeiro veem os da escola (rascunhos e
 * enviados); quem recebe (responsável, professor) vê a caixa de entrada.
 */
@Component({
  selector: 'app-announcements',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTabsModule,
    MatIcon,
  ],
  templateUrl: './announcements.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../../../shared/styles/page.scss', './announcements.component.scss'],
})
export class AnnouncementsComponent implements OnInit {
  private readonly service = inject(AnnouncementsService);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);

  readonly canManage = this.auth.hasAnyRole(AREA_ROLES.announcementsManage);
  /** Caixa de entrada: quem recebe (responsável) ou vê os gerais (professor). */
  readonly hasInbox = this.auth.hasAnyRole([UserRoles.GUARDIAN, UserRoles.TEACHER]);

  readonly kindLabels = KIND_LABELS;
  readonly audienceLabels = AUDIENCE_LABELS;
  readonly dateTime = formatDateTime;

  readonly items = signal<AnnouncementListItem[] | null>(null);
  readonly inbox = signal<InboxItem[] | null>(null);

  readonly status = new FormControl<AnnouncementStatus | 'all'>('all', { nonNullable: true });
  readonly search = new FormControl('', { nonNullable: true });

  ngOnInit(): void {
    if (this.canManage) {
      merge(this.status.valueChanges, this.search.valueChanges.pipe(debounceTime(300)))
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.load());
      this.load();
    }
    if (this.hasInbox || !this.canManage) this.loadInbox();
  }

  load(): void {
    this.service
      .list({ status: this.status.value, search: this.search.value })
      .pipe(first())
      .subscribe({
        next: (items) => this.items.set(items),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os comunicados')),
      });
  }

  loadInbox(): void {
    this.service
      .inbox()
      .pipe(first())
      .subscribe({
        next: (items) => this.inbox.set(items),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os comunicados')),
      });
  }

  unreadCount(): number {
    return (this.inbox() ?? []).filter((item) => !item.readAt).length;
  }

  /** Abriu um comunicado recebido: marca como lido. */
  opened(item: InboxItem): void {
    if (item.readAt || !item.asGuardian) return;
    this.service
      .markRead(item.id)
      .pipe(first())
      .subscribe(() =>
        this.inbox.update((list) =>
          (list ?? []).map((i) =>
            i.id === item.id ? { ...i, readAt: new Date().toISOString() } : i,
          ),
        ),
      );
  }
}
