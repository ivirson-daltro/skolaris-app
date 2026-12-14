import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { CHARGE_REMINDER_TEXT } from '../../announcement.dto';
import { AnnouncementEditorComponent } from './announcement-editor.component';

function setup(params: Record<string, string>, query: Record<string, string> = {}) {
  TestBed.configureTestingModule({
    imports: [AnnouncementEditorComponent],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap(params),
            queryParamMap: convertToParamMap(query),
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(AnnouncementEditorComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  http.expectOne(`${environment.apiUrl}/classes`).flush([]);
  http.expectOne(`${base}/guardian-options`).flush([]);
  return { fixture, http, component: fixture.componentInstance };
}

const base = `${environment.apiUrl}/announcements`;

describe('AnnouncementEditorComponent', () => {
  it('charge reminder starts with the suggested text for defaulters', () => {
    const { component } = setup({}, { kind: 'CHARGE_REMINDER' });
    const v = component.form.getRawValue();
    expect(v.kind).toBe('CHARGE_REMINDER');
    expect(v.audience).toBe('DEFAULTERS');
    expect(v.title).toBe(CHARGE_REMINDER_TEXT.title);
    expect(v.body).toBe(CHARGE_REMINDER_TEXT.body);
  });

  it('needs a class or chosen guardians before previewing', () => {
    const { component, http } = setup({});
    component.form.controls.audience.setValue('CLASS');
    expect(component.audienceReady()).toBe(false);
    component.form.controls.classId.setValue('c1');
    expect(component.audienceReady()).toBe(true);

    component.showPreview();
    const req = http.expectOne(`${base}/recipients-preview`);
    expect(req.request.body).toEqual({ audience: 'CLASS', classId: 'c1', guardianIds: [] });
    req.flush([
      { id: 'g1', name: 'Ana', phone: null, email: null, hasLogin: false, students: ['Bia'] },
    ]);
    expect(component.preview()).toHaveLength(1);
    expect(component.withoutLogin()).toBe(1);

    component.form.controls.audience.setValue('GUARDIANS');
    expect(component.preview()).toBeNull();
    expect(component.audienceReady()).toBe(false);
    component.toggleGuardian('g1', true);
    expect(component.audienceReady()).toBe(true);
  });

  it('a sent announcement is read-only and lists the recipients', () => {
    const { component, http, fixture } = setup({ id: 'n1' });
    http.expectOne(`${base}/n1`).flush({
      id: 'n1',
      kind: 'NOTICE',
      title: 'Reunião',
      body: 'Dia 10',
      audience: 'SCHOOL',
      class: null,
      status: 'SENT',
      sentAt: '2026-03-02T13:00:00Z',
      createdAt: '2026-03-01T13:00:00Z',
      updatedAt: '2026-03-02T13:00:00Z',
      author: null,
      guardianIds: [],
      guardians: [],
    });
    http.expectOne(`${base}/n1/recipients`).flush([
      {
        id: 'g1',
        name: 'Ana',
        phone: '11987654321',
        email: null,
        hasLogin: true,
        students: ['Bia'],
        readAt: '2026-03-02T14:00:00Z',
        whatsappAt: null,
      },
    ]);
    fixture.detectChanges();
    expect(component.form.disabled).toBe(true);
    expect(component.readCount()).toBe(1);
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a[target="_blank"]');
    expect(link.href).toContain('https://wa.me/5511987654321');
  });
});
