import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/services/auth.service';
import { EventDto } from './event.dto';
import { EventsComponent } from './events.component';

const authAs = (roles: string[]) => ({
  hasAnyRole: (wanted: string[]) => wanted.some((r) => roles.includes(r)),
});

function setup(roles: string[]) {
  TestBed.configureTestingModule({
    imports: [EventsComponent],
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: AuthService, useValue: authAs(roles) },
    ],
  });
  const fixture = TestBed.createComponent(EventsComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  return { fixture, http, component: fixture.componentInstance };
}

const url = `${environment.apiUrl}/events`;

describe('EventsComponent', () => {
  it('loads the visible weeks and puts each event on its days', () => {
    const { fixture, http, component } = setup(['guardian']);
    component.month.set('2026-03');
    component.load();

    // A primeira busca (mês atual) e a de março.
    const [first, req] = http.match((r) => r.url === url);
    first.flush([]);
    expect(req.request.params.get('from')).toBe('2026-03-01');
    expect(req.request.params.get('to')).toBe('2026-04-04');

    const events: EventDto[] = [
      {
        id: 'e1',
        title: 'Feira de ciências',
        description: null,
        location: 'Pátio',
        startDate: '2026-03-10',
        endDate: '2026-03-11',
        startTime: '08:00',
        endTime: null,
        class: null,
      },
    ];
    req.flush(events);
    fixture.detectChanges();

    const day = (date: string) => component.eventsOn({ date, day: 0, inMonth: true });
    expect(day('2026-03-10')).toHaveLength(1);
    expect(day('2026-03-11')).toHaveLength(1);
    expect(day('2026-03-12')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Feira de ciências');
    expect(fixture.nativeElement.textContent).toContain('Março de 2026');
    // Responsável não filtra por turma nem cria eventos.
    expect(component.canFilter).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('Novo evento');
  });

  it('admin can create and filter by class', () => {
    const { fixture, http, component } = setup(['admin']);
    http.expectOne(`${environment.apiUrl}/classes`).flush([]);
    http.expectOne((r) => r.url === url).flush([]);
    fixture.detectChanges();
    expect(component.canManage).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Novo evento');

    component.classId.setValue('c1');
    expect(http.expectOne((r) => r.url === url).request.params.get('classId')).toBe('c1');
  });
});
