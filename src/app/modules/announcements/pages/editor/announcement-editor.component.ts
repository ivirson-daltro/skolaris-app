import {
  Component,
  computed,
  inject,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { filter, first, Observable, switchMap } from 'rxjs';
import { ConfirmModalService } from '../../../../shared/services/confirm-modal.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { ClassDto } from '../../../classes/dtos/class.dto';
import { ClassesService } from '../../../classes/services/classes.service';
import {
  AnnouncementDetail,
  AnnouncementKind,
  AnnouncementPayload,
  Audience,
  AUDIENCE_LABELS,
  AUDIENCE_OPTIONS,
  CHARGE_REMINDER_TEXT,
  formatDateTime,
  KIND_LABELS,
  KIND_OPTIONS,
  Recipient,
  SentRecipient,
  whatsappUrl,
} from '../../announcement.dto';
import { AnnouncementsService } from '../../announcements.service';

/**
 * Escrever (rascunho), revisar os destinatários e enviar um comunicado.
 * Depois de enviado, mostra quem recebeu, quem leu e o botão de WhatsApp
 * de cada responsável.
 */
@Component({
  selector: 'app-announcement-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatRadioModule,
    MatSelectModule,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './announcement-editor.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../../../../shared/styles/page.scss', './announcement-editor.component.scss'],
})
export class AnnouncementEditorComponent implements OnInit {
  private readonly service = inject(AnnouncementsService);
  private readonly classesService = inject(ClassesService);
  private readonly toastService = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly kindOptions = KIND_OPTIONS;
  readonly audienceOptions = AUDIENCE_OPTIONS;
  readonly kindLabels = KIND_LABELS;
  readonly audienceLabels = AUDIENCE_LABELS;
  readonly dateTime = formatDateTime;

  readonly announcement = signal<AnnouncementDetail | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly classes = signal<ClassDto[]>([]);
  readonly guardianOptions = signal<Recipient[]>([]);
  /** Prévia de quem recebe (rascunho), ou null se ainda não pedida. */
  readonly preview = signal<Recipient[] | null>(null);
  /** Quem recebeu (enviado). */
  readonly recipients = signal<SentRecipient[] | null>(null);
  readonly guardianFilter = signal('');

  readonly sent = computed(() => this.announcement()?.status === 'SENT');

  readonly form = new FormGroup({
    kind: new FormControl<AnnouncementKind>('NOTICE', { nonNullable: true }),
    title: new FormControl('', { nonNullable: true, validators: Validators.required }),
    body: new FormControl('', { nonNullable: true, validators: Validators.required }),
    audience: new FormControl<Audience>('SCHOOL', { nonNullable: true }),
    classId: new FormControl<string | null>(null),
    guardianIds: new FormControl<string[]>([], { nonNullable: true }),
  });

  readonly audience = toSignal(this.form.controls.audience.valueChanges, {
    initialValue: this.form.controls.audience.value,
  });

  readonly filteredGuardians = computed(() => {
    const term = this.guardianFilter().trim().toLowerCase();
    const list = this.guardianOptions();
    if (!term) return list;
    return list.filter(
      (g) =>
        g.name.toLowerCase().includes(term) ||
        g.students.some((s) => s.toLowerCase().includes(term)),
    );
  });

  readonly readCount = computed(() => (this.recipients() ?? []).filter((r) => r.readAt).length);
  readonly withoutLogin = computed(
    () => (this.preview() ?? this.recipients() ?? []).filter((r) => !r.hasLogin).length,
  );

  ngOnInit(): void {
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
    this.service
      .guardianOptions()
      .pipe(first())
      .subscribe({ next: (list) => this.guardianOptions.set(list), error: () => undefined });

    // O público mudou: a prévia já não vale.
    this.form.valueChanges.subscribe(() => this.preview.set(null));
    this.form.controls.kind.valueChanges.subscribe((kind) => this.kindChanged(kind));

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.load(id);
    } else if (this.route.snapshot.queryParamMap.get('kind') === 'CHARGE_REMINDER') {
      this.form.controls.kind.setValue('CHARGE_REMINDER');
    }
  }

  load(id: string): void {
    this.loading.set(true);
    this.service
      .get(id)
      .pipe(first())
      .subscribe({
        next: (a) => {
          this.loading.set(false);
          this.announcement.set(a);
          this.form.reset(
            {
              kind: a.kind,
              title: a.title,
              body: a.body,
              audience: a.audience,
              classId: a.class?.id ?? null,
              guardianIds: a.guardianIds,
            },
            { emitEvent: false },
          );
          this.form.controls.audience.setValue(a.audience);
          if (a.status === 'SENT') {
            this.form.disable({ emitEvent: false });
            this.loadRecipients(a.id);
          }
        },
        error: (err) => {
          this.loading.set(false);
          this.toastService.error(apiErrorMessage(err, 'Comunicado não encontrado'));
          void this.router.navigate(['/announcements']);
        },
      });
  }

  /** Lembrete de cobrança: sugere o texto e o público de inadimplentes. */
  private kindChanged(kind: AnnouncementKind): void {
    if (kind !== 'CHARGE_REMINDER') return;
    const { title, body } = this.form.controls;
    if (!title.value.trim()) title.setValue(CHARGE_REMINDER_TEXT.title);
    if (!body.value.trim()) body.setValue(CHARGE_REMINDER_TEXT.body);
    this.form.controls.audience.setValue('DEFAULTERS');
  }

  useSuggestedText(): void {
    this.form.patchValue(CHARGE_REMINDER_TEXT);
  }

  private payload(send = false): AnnouncementPayload {
    const v = this.form.getRawValue();
    return {
      kind: v.kind,
      title: v.title,
      body: v.body,
      audience: v.audience,
      classId: v.audience === 'CLASS' ? v.classId : null,
      guardianIds: v.audience === 'GUARDIANS' ? v.guardianIds : [],
      send,
    };
  }

  /** O público está completo (turma escolhida, responsáveis marcados). */
  audienceReady(): boolean {
    const v = this.form.getRawValue();
    if (v.audience === 'CLASS') return !!v.classId;
    if (v.audience === 'GUARDIANS') return v.guardianIds.length > 0;
    return true;
  }

  showPreview(): void {
    const { audience, classId, guardianIds } = this.payload();
    this.service
      .preview({ audience, classId, guardianIds })
      .pipe(first())
      .subscribe({
        next: (list) => this.preview.set(list),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao buscar os destinatários')),
      });
  }

  saveDraft(): void {
    this.persist(false).subscribe({
      next: (a) => {
        this.saving.set(false);
        this.toastService.success('Rascunho salvo');
        if (!this.announcement()) {
          void this.router.navigate(['/announcements', a.id], { replaceUrl: true });
        }
        this.announcement.set(a);
      },
      error: (err) => {
        this.saving.set(false);
        this.toastService.error(apiErrorMessage(err, 'Erro ao salvar'));
      },
    });
  }

  send(): void {
    const { audience, classId, guardianIds } = this.payload();
    this.service
      .preview({ audience, classId, guardianIds })
      .pipe(
        first(),
        switchMap((list) => {
          this.preview.set(list);
          if (!list.length) {
            throw new Error('Nenhum responsável recebe este comunicado. Revise o público.');
          }
          return this.confirmModal.open({
            title: 'Enviar comunicado?',
            message: `${list.length} responsáve${list.length === 1 ? 'l recebe' : 'is recebem'} "${this.form.controls.title.value}". Depois de enviado, ele não pode ser alterado.`,
            submitButtonText: 'Enviar',
            cancelButtonText: 'Voltar',
          });
        }),
        filter(Boolean),
        switchMap(() => this.persist(true)),
      )
      .subscribe({
        next: (a) => {
          this.saving.set(false);
          this.toastService.success('Comunicado enviado');
          void this.router.navigate(['/announcements', a.id], { replaceUrl: true });
          this.load(a.id);
        },
        error: (err) => {
          this.saving.set(false);
          this.toastService.error(
            err instanceof Error ? err.message : apiErrorMessage(err, 'Erro ao enviar'),
          );
        },
      });
  }

  private persist(send: boolean): Observable<AnnouncementDetail> {
    this.saving.set(true);
    const current = this.announcement();
    const payload = this.payload(send);
    return current ? this.service.update(current.id, payload) : this.service.create(payload);
  }

  remove(): void {
    const current = this.announcement();
    if (!current) return;
    this.confirmModal
      .open({
        title: 'Excluir rascunho?',
        message: current.title,
        submitButtonText: 'Excluir',
        cancelButtonText: 'Voltar',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service.remove(current.id)),
        first(),
      )
      .subscribe({
        next: () => {
          this.toastService.success('Rascunho excluído');
          void this.router.navigate(['/announcements']);
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao excluir')),
      });
  }

  // ==================== ENVIADO ====================

  loadRecipients(id: string): void {
    this.service
      .recipients(id)
      .pipe(first())
      .subscribe({
        next: (list) => this.recipients.set(list),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os destinatários')),
      });
  }

  whatsapp(recipient: SentRecipient): string | null {
    const a = this.announcement();
    return a ? whatsappUrl(recipient.phone, a.title, a.body) : null;
  }

  /** Abriu o WhatsApp: registra para a escola saber a quem já mandou. */
  whatsappOpened(recipient: SentRecipient): void {
    const a = this.announcement();
    if (!a) return;
    const now = new Date().toISOString();
    this.recipients.update((list) =>
      (list ?? []).map((r) => (r.id === recipient.id ? { ...r, whatsappAt: now } : r)),
    );
    this.service
      .markWhatsapp(a.id, recipient.id)
      .pipe(first())
      .subscribe({ error: () => undefined });
  }

  toggleGuardian(id: string, checked: boolean): void {
    const ids = new Set(this.form.controls.guardianIds.value);
    if (checked) ids.add(id);
    else ids.delete(id);
    this.form.controls.guardianIds.setValue([...ids]);
  }

  isChosen(id: string): boolean {
    return this.form.controls.guardianIds.value.includes(id);
  }
}
