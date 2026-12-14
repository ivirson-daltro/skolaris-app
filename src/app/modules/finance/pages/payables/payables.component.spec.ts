import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { BillList, PayableDto } from '../../finance.dto';
import { PayablesComponent } from './payables.component';

const empty = { count: 0, amount: 0 };

const list: BillList<PayableDto> = {
  items: [
    {
      id: 'b1',
      description: 'Conta de luz',
      supplier: 'Energia SA',
      category: 'Água, luz e telefone',
      dueDate: '2026-03-15',
      amount: 380,
      status: 'PENDING',
      situation: 'pending',
      paymentDate: null,
      paidAmount: null,
      paymentMethod: null,
      canceledAt: null,
      cancelReason: null,
    },
  ],
  summary: { pending: { count: 1, amount: 380 }, late: empty, paid: empty, canceled: empty },
};

describe('PayablesComponent', () => {
  let component: PayablesComponent;
  let fixture: ComponentFixture<PayablesComponent>;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/finance/payables`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PayablesComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(PayablesComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('loads open bills of the current month', () => {
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('status')).toBe('open');
    expect(req.request.params.get('month')).toMatch(/^\d{4}-\d{2}$/);
    req.flush(list);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent);
    expect(text).toContain('Conta de luz');
    expect(text).toContain('Energia SA');
  });

  it('asks for the whole year when no month is chosen', () => {
    http.expectOne((r) => r.url === url).flush(list);
    component.monthNumber.setValue(null);
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.has('month')).toBe(false);
    expect(req.request.params.get('year')).toBe(String(component.year.value));
  });
});
