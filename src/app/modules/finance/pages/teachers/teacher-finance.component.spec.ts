import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { BillList, TeacherFinanceDto, TeacherPaymentDto } from '../../finance.dto';
import { TeacherFinanceComponent } from './teacher-finance.component';

const empty = { count: 0, amount: 0 };

const teachers: TeacherFinanceDto[] = [
  {
    id: 't1',
    name: 'Bruno',
    active: true,
    contract: {
      id: 'k1',
      teacherId: 't1',
      type: 'EMPLOYEE',
      hireDate: '2025-02-01',
      endDate: null,
      baseSalary: 3200,
      weeklyHours: 20,
      paymentMethod: 'PIX',
      paymentDay: 5,
      benefits: null,
      notes: null,
      active: true,
    },
    openCount: 1,
    openAmount: 3200,
    lateCount: 1,
  },
  {
    id: 't2',
    name: 'Carla',
    active: true,
    contract: null,
    openCount: 0,
    openAmount: 0,
    lateCount: 0,
  },
];

const payments: BillList<TeacherPaymentDto> = {
  items: [
    {
      id: 'p1',
      referenceMonth: '2026-02-01',
      description: null,
      contractId: 'k1',
      teacher: { id: 't1', name: 'Bruno' },
      dueDate: '2026-03-05',
      amount: 3200,
      status: 'PENDING',
      situation: 'late',
      paymentDate: null,
      paidAmount: null,
      paymentMethod: null,
      canceledAt: null,
      cancelReason: null,
    },
  ],
  summary: { pending: empty, late: { count: 1, amount: 3200 }, paid: empty, canceled: empty },
};

describe('TeacherFinanceComponent', () => {
  let component: TeacherFinanceComponent;
  let fixture: ComponentFixture<TeacherFinanceComponent>;
  let http: HttpTestingController;
  const base = `${environment.apiUrl}/finance/teachers`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherFinanceComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(TeacherFinanceComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('shows contracts and open payments of the year', () => {
    http.expectOne(base).flush(teachers);
    const req = http.expectOne((r) => r.url === `${base}/payments`);
    expect(req.request.params.get('status')).toBe('open');
    expect(req.request.params.get('year')).toBe(String(component.year.value));
    expect(req.request.params.has('month')).toBe(false);
    req.flush(payments);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent);
    expect(text).toContain('CLT');
    expect(text).toContain('Sem contrato ativo');
    expect(text).toContain('Atrasado');
    expect(text).toContain('02/2026');
  });

  it('filters by month and teacher', () => {
    http.expectOne(base).flush(teachers);
    http.expectOne((r) => r.url === `${base}/payments`).flush(payments);

    component.monthNumber.setValue(3);
    let req = http.expectOne((r) => r.url === `${base}/payments`);
    expect(req.request.params.get('month')).toBe(`${component.year.value}-03`);
    req.flush(payments);

    component.teacherId.setValue('t1');
    req = http.expectOne((r) => r.url === `${base}/payments`);
    expect(req.request.params.get('teacherId')).toBe('t1');
  });
});
