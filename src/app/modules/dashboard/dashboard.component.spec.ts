import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { DashboardComponent } from './dashboard.component';
import { DashboardDto, subscriptionBanner } from './dashboard.dto';

const zero = { count: 0, amount: 0 };

const base: DashboardDto = {
  today: '2026-03-10',
  subscription: null,
  overview: null,
  finance: null,
  myClasses: null,
  myChildren: null,
  events: [],
  announcements: { unread: 0, latest: [], drafts: null, lastSent: null },
};

function setup(data: DashboardDto) {
  TestBed.configureTestingModule({
    imports: [DashboardComponent],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(DashboardComponent);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  http.expectOne(`${environment.apiUrl}/dashboard`).flush(data);
  fixture.detectChanges();
  return { fixture, text: () => String(fixture.nativeElement.textContent).replace(/\s+/g, ' ') };
}

describe('DashboardComponent', () => {
  it('shows the date and only the blocks that came', () => {
    const { text } = setup({
      ...base,
      events: [
        {
          id: 'e1',
          title: 'Feira de ciências',
          description: null,
          location: null,
          startDate: '2026-03-12',
          endDate: null,
          startTime: '08:00',
          endTime: null,
          class: null,
        },
      ],
    });
    expect(text()).toContain('terça, 10 de março de 2026');
    expect(text()).toContain('Feira de ciências');
    expect(text()).not.toContain('Financeiro');
    expect(text()).not.toContain('Alunos ativos');
  });

  it('shows the admin overview, finance and the trial warning', () => {
    const { text } = setup({
      ...base,
      subscription: { plan: 'essencial', status: 'trialing', trialEndsAt: null, trialDaysLeft: 3 },
      overview: {
        students: 120,
        classes: 6,
        schoolYear: 2026,
        teachers: 9,
        guardiansWithoutLogin: 4,
      },
      finance: {
        month: '2026-03',
        income: 1000,
        expense: 400,
        balance: 5600,
        tuition: { open: { count: 5, amount: 2250 }, late: { count: 2, amount: 900 } },
        payables: { late: { count: 1, amount: 80 }, upcoming: zero },
        teacherPayments: { late: zero, upcoming: { count: 3, amount: 9600 } },
      },
    });
    expect(text()).toContain('Período de teste: termina em 3 dias.');
    expect(text()).toContain('Alunos ativos');
    expect(text()).toContain('Turmas de 2026');
    expect(text()).toContain('5.600,00');
    expect(text()).toContain('2 atrasada(s) · 5 em aberto');
    expect(text()).toContain('1 atrasada(s)');
  });

  it('shows guardian children with their tuition state', () => {
    const { text } = setup({
      ...base,
      myChildren: [
        {
          id: 'a1',
          name: 'Bia',
          enrollmentCode: '1',
          birthDate: null,
          active: true,
          relationship: null,
          class: null,
          tuition: { openCount: 1, openAmount: 450, lateCount: 1 },
        },
      ],
      announcements: { unread: 2, latest: [], drafts: null, lastSent: null },
    });
    expect(text()).toContain('Meus filhos');
    expect(text()).toContain('Bia');
    expect(text()).toContain('1 atrasada(s)');
    expect(text()).toContain('2 não lido(s)');
  });
});

describe('subscriptionBanner', () => {
  it('warns about the trial and billing problems', () => {
    const of = (status: string, days: number | null = null) =>
      subscriptionBanner({
        plan: 'essencial',
        status: status as never,
        trialEndsAt: null,
        trialDaysLeft: days,
      });
    expect(of('active')).toBeNull();
    expect(of('trialing', 10)?.tone).toBe('info');
    expect(of('trialing', 1)?.text).toContain('amanhã');
    expect(of('trialing', -1)?.tone).toBe('danger');
    expect(of('past_due')?.tone).toBe('warning');
    expect(of('blocked')?.tone).toBe('danger');
    expect(subscriptionBanner(null)).toBeNull();
  });
});
