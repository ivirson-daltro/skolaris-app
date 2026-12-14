import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { AuthService } from '../../../auth/services/auth.service';
import { AnnouncementListItem, InboxItem } from '../../announcement.dto';
import { AnnouncementsComponent } from './announcements.component';

const authAs = (roles: string[]) => ({
  hasAnyRole: (wanted: string[]) => wanted.some((r) => roles.includes(r)),
});

function setup(roles: string[]) {
  TestBed.configureTestingModule({
    imports: [AnnouncementsComponent],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: authAs(roles) },
    ],
  });
  const fixture = TestBed.createComponent(AnnouncementsComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  return { fixture, http, component: fixture.componentInstance };
}

const base = `${environment.apiUrl}/announcements`;

const item: AnnouncementListItem = {
  id: 'n1',
  kind: 'NOTICE',
  title: 'Reunião de pais',
  body: 'Dia 10',
  audience: 'CLASS',
  class: { id: 'c1', name: '1º A' },
  status: 'SENT',
  sentAt: '2026-03-02T13:00:00Z',
  createdAt: '2026-03-01T13:00:00Z',
  updatedAt: '2026-03-02T13:00:00Z',
  author: { id: 'u1', name: 'Diretora' },
  recipientsCount: 10,
  readCount: 3,
};

const inbox: InboxItem[] = [
  {
    id: 'n1',
    kind: 'NOTICE',
    title: 'Reunião de pais',
    body: 'Dia 10',
    sentAt: '2026-03-02T13:00:00Z',
    readAt: null,
    asGuardian: true,
  },
];

describe('AnnouncementsComponent', () => {
  it('finance sees the school announcements with read counts', () => {
    const { fixture, http } = setup(['finance']);
    http.expectOne((r) => r.url === base).flush([item]);
    fixture.detectChanges();
    const text = String(fixture.nativeElement.textContent);
    expect(text).toContain('Reunião de pais');
    expect(text).toContain('3 de 10 leram');
    expect(text).toContain('Lembrete de cobrança');
    http.expectNone(`${base}/inbox`);
  });

  it('guardian sees the inbox and marks as read when opening', () => {
    const { fixture, http, component } = setup(['guardian']);
    http.expectNone((r) => r.url === base);
    http.expectOne(`${base}/inbox`).flush(inbox);
    fixture.detectChanges();
    expect(component.unreadCount()).toBe(1);
    expect(fixture.nativeElement.textContent).not.toContain('Novo comunicado');

    component.opened(inbox[0]);
    http.expectOne(`${base}/inbox/n1/read`).flush(null);
    expect(component.unreadCount()).toBe(0);
  });
});
