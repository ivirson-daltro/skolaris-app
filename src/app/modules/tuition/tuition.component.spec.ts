import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { TuitionListDto } from './tuition.dto';

import { TuitionComponent } from './tuition.component';

const empty = { count: 0, amount: 0 };

const list: TuitionListDto = {
  items: [
    {
      id: 'f1',
      referenceMonth: '2026-03-01',
      dueDate: '2026-03-10',
      amount: 450,
      description: null,
      status: 'PENDING',
      situation: 'late',
      paymentDate: null,
      paidAmount: null,
      paymentMethod: null,
      canceledAt: null,
      cancelReason: null,
      student: {
        id: 'a1',
        name: 'Ana',
        enrollmentCode: '2026-0001',
        active: true,
        class: { id: 'c1', name: '1º A' },
      },
    },
  ],
  summary: { pending: empty, late: { count: 1, amount: 450 }, paid: empty, canceled: empty },
};

describe('TuitionComponent', () => {
  let component: TuitionComponent;
  let fixture: ComponentFixture<TuitionComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TuitionComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(TuitionComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/classes`).flush([]);
  });

  it('loads open fees of the current month and shows them', () => {
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/tuition`);
    expect(req.request.params.get('status')).toBe('open');
    expect(req.request.params.get('month')).toMatch(/^\d{4}-\d{2}$/);
    req.flush(list);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent);
    expect(text).toContain('Ana');
    expect(text).toContain('Atrasada');
    expect(text).toContain('03/2026');
  });

  it('asks for the whole year when no month is chosen', () => {
    http.expectOne((r) => r.url === `${environment.apiUrl}/tuition`).flush(list);
    component.monthNumber.setValue(null);
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/tuition`);
    expect(req.request.params.has('month')).toBe(false);
    expect(req.request.params.get('year')).toBe(String(component.year.value));
  });
});
