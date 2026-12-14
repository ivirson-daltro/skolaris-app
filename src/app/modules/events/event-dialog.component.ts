import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { filter, first, switchMap } from 'rxjs';
import { ConfirmModalService } from '../../shared/services/confirm-modal.service';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { formatDate } from '../../shared/utils/format';
import { ClassDto } from '../classes/dtos/class.dto';
import { EventDto, eventTime } from './event.dto';
import { EventsService } from './events.service';

export interface EventDialogData {
  event?: EventDto;
  /** Novo evento neste dia. */
  date?: string;
  /** Administrador: cria, altera e exclui. Os outros só veem. */
  canManage: boolean;
  classes: ClassDto[];
}

/** Ver, criar ou alterar um evento. Fecha com true quando algo mudou. */
@Component({
  selector: 'app-event-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIcon,
  ],
  template: `
    @if (editing()) {
      <h2 mat-dialog-title>{{ data.event ? 'Alterar evento' : 'Novo evento' }}</h2>
      <form [formGroup]="form" (ngSubmit)="save()">
        <mat-dialog-content>
          <mat-form-field appearance="outline">
            <mat-label>Título</mat-label>
            <input matInput formControlName="title" maxlength="150" />
            @if (form.controls.title.hasError('required')) {
              <mat-error>Informe o título</mat-error>
            }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Para quem</mat-label>
            <mat-select formControlName="classId">
              <mat-option [value]="null">Escola inteira</mat-option>
              @for (c of data.classes; track c.id) {
                <mat-option [value]="c.id">{{ c.name }} ({{ c.schoolYear }})</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <div class="two">
            <mat-form-field appearance="outline">
              <mat-label>Data</mat-label>
              <input matInput type="date" formControlName="startDate" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Até (opcional)</mat-label>
              <input
                matInput
                type="date"
                formControlName="endDate"
                [min]="form.controls.startDate.value"
              />
              <mat-hint>Para eventos de vários dias.</mat-hint>
            </mat-form-field>
          </div>
          <div class="two">
            <mat-form-field appearance="outline">
              <mat-label>Início (opcional)</mat-label>
              <input matInput type="time" formControlName="startTime" />
              <mat-hint>Vazio: dia inteiro.</mat-hint>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Término (opcional)</mat-label>
              <input matInput type="time" formControlName="endTime" />
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline">
            <mat-label>Local (opcional)</mat-label>
            <input matInput formControlName="location" maxlength="200" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Descrição (opcional)</mat-label>
            <textarea matInput formControlName="description" rows="4" maxlength="2000"></textarea>
          </mat-form-field>
        </mat-dialog-content>
        <mat-dialog-actions align="end">
          @if (data.event) {
            <button matButton type="button" class="text-danger me-auto" (click)="remove()">
              Excluir
            </button>
          }
          <button matButton type="button" mat-dialog-close>Cancelar</button>
          <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">
            Salvar
          </button>
        </mat-dialog-actions>
      </form>
    } @else if (data.event; as event) {
      <h2 mat-dialog-title>{{ event.title }}</h2>
      <mat-dialog-content>
        <p class="line">
          <mat-icon>event</mat-icon>
          {{ date(event.startDate) }}
          @if (event.endDate) {
            até {{ date(event.endDate) }}
          }
          @if (time(event); as t) {
            · {{ t }}
          } @else {
            · dia inteiro
          }
        </p>
        <p class="line">
          <mat-icon>groups</mat-icon>
          {{ event.class ? 'Turma ' + event.class.name : 'Escola inteira' }}
        </p>
        @if (event.location) {
          <p class="line"><mat-icon>place</mat-icon> {{ event.location }}</p>
        }
        @if (event.description) {
          <p class="description">{{ event.description }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        @if (data.canManage) {
          <button matButton type="button" (click)="editing.set(true)">Alterar</button>
        }
        <button mat-flat-button type="button" mat-dialog-close>Fechar</button>
      </mat-dialog-actions>
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: `
    mat-form-field {
      width: 100%;
    }
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.75rem;
    }
    .line {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0 0 0.5rem;
    }
    .line mat-icon {
      color: var(--color-on-surface-variant);
    }
    .description {
      white-space: pre-line;
      margin-top: 1rem;
    }
  `,
})
export class EventDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<EventDialogComponent, boolean>);
  private readonly eventsService = inject(EventsService);
  private readonly toastService = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  readonly data: EventDialogData = inject(MAT_DIALOG_DATA);

  readonly date = formatDate;
  readonly time = eventTime;
  readonly editing = signal(this.data.canManage && !this.data.event);
  readonly saving = signal(false);

  private readonly event = this.data.event;
  readonly form = new FormGroup({
    title: new FormControl(this.event?.title ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    classId: new FormControl<string | null>(this.event?.class?.id ?? null),
    startDate: new FormControl(this.event?.startDate ?? this.data.date ?? '', {
      nonNullable: true,
      validators: Validators.required,
    }),
    endDate: new FormControl<string | null>(this.event?.endDate ?? null),
    startTime: new FormControl<string | null>(this.event?.startTime ?? null),
    endTime: new FormControl<string | null>(this.event?.endTime ?? null),
    location: new FormControl(this.event?.location ?? '', { nonNullable: true }),
    description: new FormControl(this.event?.description ?? '', { nonNullable: true }),
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const payload = {
      title: v.title,
      classId: v.classId,
      startDate: v.startDate,
      endDate: v.endDate || null,
      startTime: v.startTime || null,
      endTime: v.endTime || null,
      location: v.location || null,
      description: v.description || null,
    };
    this.saving.set(true);
    const request = this.event
      ? this.eventsService.update(this.event.id, payload)
      : this.eventsService.create(payload);
    request.pipe(first()).subscribe({
      next: () => {
        this.toastService.success(this.event ? 'Evento alterado' : 'Evento criado');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar o evento'));
      },
    });
  }

  remove(): void {
    const event = this.event;
    if (!event) return;
    this.confirmModal
      .open({
        title: 'Excluir evento?',
        message: `${event.title}, ${formatDate(event.startDate)}.`,
        submitButtonText: 'Excluir',
        cancelButtonText: 'Voltar',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.eventsService.remove(event.id)),
        first(),
      )
      .subscribe({
        next: () => {
          this.toastService.success('Evento excluído');
          this.dialogRef.close(true);
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao excluir')),
      });
  }
}
