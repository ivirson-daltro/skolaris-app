import { Component, DestroyRef, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, first, merge } from 'rxjs';
import { STATUS_FILTER_OPTIONS, StatusFilter } from '../../../../common/dtos/status-filter';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { formatMask } from '../../../../shared/utils/masks';
import { GuardianDto } from '../../dtos/guardian.dto';
import { GuardiansService } from '../../services/guardians.service';

@Component({
  selector: 'app-guardians-list',
  imports: [
    MatTableModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelect,
    MatOption,
    ReactiveFormsModule,
    RouterLink,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './guardians-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./guardians-list.component.scss'],
})
export class GuardiansListComponent implements OnInit {
  private readonly guardiansService = inject(GuardiansService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  readonly statusOptions = STATUS_FILTER_OPTIONS;
  readonly search = new FormControl('', { nonNullable: true });
  readonly status = new FormControl<StatusFilter>('active', { nonNullable: true });

  readonly displayedColumns = ['name', 'contact', 'students', 'access', 'status', 'actions'];
  readonly dataSource = new MatTableDataSource<GuardianDto>([]);

  ngOnInit(): void {
    merge(
      this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
      this.status.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.findAll());

    this.findAll();
  }

  findAll(): void {
    this.guardiansService
      .findAll({ search: this.search.value, status: this.status.value })
      .pipe(first())
      .subscribe({
        next: (guardians) => (this.dataSource.data = guardians),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar responsáveis')),
      });
  }

  contact(guardian: GuardianDto): string {
    const phone = guardian.phone ? formatMask(guardian.phone, 'phone', true) : null;
    return [guardian.email, phone].filter(Boolean).join(' · ') || '—';
  }

  studentNames(guardian: GuardianDto): string {
    return guardian.students
      .map((s) => (s.relationship ? `${s.name} (${s.relationship})` : s.name))
      .join(', ');
  }

  toggleActive(guardian: GuardianDto): void {
    const deactivating = guardian.active;
    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: deactivating ? 'Desativar responsável' : 'Ativar responsável',
          message: deactivating
            ? `Tem certeza que deseja desativar ${guardian.name}?` +
              (guardian.userId ? ' O acesso ao sistema também será removido.' : '')
            : `Tem certeza que deseja ativar ${guardian.name}?`,
          submitButtonText: deactivating ? 'Desativar' : 'Ativar',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        const request = deactivating
          ? this.guardiansService.deactivate(guardian.id)
          : this.guardiansService.activate(guardian.id);
        request.pipe(first()).subscribe({
          next: () => this.findAll(),
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao alterar status')),
        });
      });
  }
}
