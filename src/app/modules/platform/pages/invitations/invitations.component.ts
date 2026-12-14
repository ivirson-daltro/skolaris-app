import { Clipboard } from '@angular/cdk/clipboard';
import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import {
  Invitation,
  InvitationState,
  InvitationWithLink,
  PlatformService,
} from '../../platform.service';

const STATE_LABELS: Record<InvitationState, { label: string; badge: string }> = {
  pending: { label: 'Pendente', badge: 'badge-info' },
  accepted: { label: 'Aceito', badge: 'badge-success' },
  revoked: { label: 'Revogado', badge: 'badge-danger' },
  expired: { label: 'Vencido', badge: 'badge-warning' },
};

/**
 * Convites para novas escolas. O link só aparece ao criar ou ao gerar um
 * novo (o servidor guarda apenas o hash do token). Enquanto o envio por
 * email não estiver ativo, o link é copiado e enviado manualmente.
 */
@Component({
  selector: 'app-invitations',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIcon,
    MatTooltip,
    MatTableModule,
    RouterLink,
    DatePipe,
  ],
  templateUrl: './invitations.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../platform-pages.scss',
})
export class InvitationsComponent implements OnInit {
  private readonly platformService = inject(PlatformService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);
  private readonly clipboard = inject(Clipboard);

  readonly saving = signal(false);
  /** Link do último convite criado ou renovado. */
  readonly lastLink = signal<InvitationWithLink | null>(null);

  displayedColumns = ['school', 'contact', 'state', 'expires', 'actions'];
  dataSource = new MatTableDataSource<Invitation>([]);

  form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    schoolName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    contactName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    expiresInDays: new FormControl(7, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(60)],
    }),
  });

  ngOnInit(): void {
    this.findAll();
  }

  stateOf(invitation: Invitation): { label: string; badge: string } {
    return STATE_LABELS[invitation.state];
  }

  findAll(): void {
    this.platformService
      .findInvitations()
      .pipe(first())
      .subscribe({
        next: (invitations) => (this.dataSource.data = invitations),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar convites')),
      });
  }

  create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.platformService
      .createInvitation({
        email: value.email.trim().toLowerCase(),
        schoolName: value.schoolName.trim(),
        contactName: value.contactName.trim(),
        expiresInDays: Number(value.expiresInDays),
      })
      .pipe(first())
      .subscribe({
        next: (invitation) => {
          this.saving.set(false);
          this.form.reset();
          this.showLink(invitation);
          this.findAll();
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(apiErrorMessage(err, 'Erro ao criar convite'));
        },
      });
  }

  reissue(invitation: Invitation): void {
    this.confirm(
      'Gerar novo link',
      `O link anterior de ${invitation.schoolName} deixa de valer e a validade é renovada.`,
      'Gerar link',
    ).subscribe((confirmed) => {
      if (!confirmed) return;
      this.platformService
        .reissueInvitation(invitation.id)
        .pipe(first())
        .subscribe({
          next: (updated) => {
            this.showLink(updated);
            this.findAll();
          },
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao gerar link')),
        });
    });
  }

  revoke(invitation: Invitation): void {
    this.confirm(
      'Revogar convite',
      `O link enviado para ${invitation.email} deixa de funcionar.`,
      'Revogar',
    ).subscribe((confirmed) => {
      if (!confirmed) return;
      this.platformService
        .revokeInvitation(invitation.id)
        .pipe(first())
        .subscribe({
          next: () => {
            if (this.lastLink()?.id === invitation.id) this.lastLink.set(null);
            this.toastService.success('Convite revogado');
            this.findAll();
          },
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao revogar convite')),
        });
    });
  }

  copyLink(): void {
    const link = this.lastLink()?.link;
    if (link && this.clipboard.copy(link)) {
      this.toastService.success('Link copiado');
    }
  }

  private showLink(invitation: InvitationWithLink): void {
    this.lastLink.set(invitation);
    this.toastService.success(
      invitation.emailSent
        ? `Convite enviado para ${invitation.email}`
        : 'Convite criado. Copie o link e envie para a escola.',
    );
  }

  private confirm(title: string, message: string, submitButtonText: string) {
    return this.dialog
      .open(ConfirmModalComponent, { width: '420px', data: { title, message, submitButtonText } })
      .afterClosed();
  }
}
