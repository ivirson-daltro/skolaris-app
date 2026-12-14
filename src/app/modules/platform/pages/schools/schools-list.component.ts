import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { PlatformSchool, PlatformService } from '../../platform.service';

export const PLAN_LABELS: Partial<Record<string, string>> = {
  essencial: 'Essencial',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

export const SUBSCRIPTION_LABELS: Partial<Record<string, string>> = {
  trialing: 'Em teste',
  active: 'Ativa',
  past_due: 'Em atraso',
  canceled: 'Cancelada',
  blocked: 'Bloqueada',
};

@Component({
  selector: 'app-schools-list',
  imports: [MatTableModule, MatButtonModule, MatIcon, MatTooltip, RouterLink, DatePipe],
  templateUrl: './schools-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../platform-pages.scss',
})
export class SchoolsListComponent implements OnInit {
  private readonly platformService = inject(PlatformService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  readonly planLabels = PLAN_LABELS;
  readonly subscriptionLabels = SUBSCRIPTION_LABELS;

  displayedColumns = ['name', 'admins', 'students', 'plan', 'subscription', 'status', 'actions'];
  dataSource = new MatTableDataSource<PlatformSchool>([]);

  ngOnInit(): void {
    this.findAll();
  }

  findAll(): void {
    this.platformService
      .findSchools()
      .pipe(first())
      .subscribe({
        next: (schools) => (this.dataSource.data = schools),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar escolas')),
      });
  }

  adminNames(school: PlatformSchool): string {
    return school.admins.map((a) => a.name).join(', ') || '—';
  }

  toggleActive(school: PlatformSchool): void {
    const deactivating = school.active;
    this.dialog
      .open(ConfirmModalComponent, {
        width: '420px',
        data: {
          title: deactivating ? 'Desativar escola' : 'Ativar escola',
          message: deactivating
            ? `Ninguém de ${school.name} vai conseguir entrar enquanto a escola estiver desativada. Os dados são mantidos.`
            : `Os usuários de ${school.name} voltam a entrar.`,
          submitButtonText: deactivating ? 'Desativar' : 'Ativar',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.platformService
          .updateSchool(school.id, { active: !deactivating })
          .pipe(first())
          .subscribe({
            next: () => this.findAll(),
            error: (err) =>
              this.toastService.error(apiErrorMessage(err, 'Erro ao alterar a escola')),
          });
      });
  }
}
