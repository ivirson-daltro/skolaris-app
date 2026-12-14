import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { CashFlowDto } from '../../finance.dto';
import { CashFlowComponent } from './cash-flow.component';

const data: CashFlowDto = {
  items: [
    {
      id: 'e1',
      type: 'ENTRADA',
      date: '2026-03-10',
      amount: 450,
      description: 'Mensalidade 03/2026 - Ana',
      category: 'Mensalidades',
      paymentMethod: 'PIX',
      origin: 'tuition',
      monthlyFeeId: 'f1',
      payableId: null,
      teacherPaymentId: null,
    },
    {
      id: 'e2',
      type: 'SAIDA',
      date: '2026-03-12',
      amount: 120.5,
      description: 'Material de limpeza',
      category: 'Material',
      paymentMethod: 'CASH',
      origin: 'manual',
      monthlyFeeId: null,
      payableId: null,
      teacherPaymentId: null,
    },
  ],
  openingBalance: 1000,
  income: 450,
  expense: 120.5,
  closingBalance: 1329.5,
  categories: ['Material', 'Mensalidades'],
};

describe('CashFlowComponent', () => {
  let component: CashFlowComponent;
  let fixture: ComponentFixture<CashFlowComponent>;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/finance/cash-flow`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CashFlowComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CashFlowComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('loads the current month and shows balances and entries', () => {
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('from')).toMatch(/^\d{4}-\d{2}-01$/);
    expect(req.request.params.get('to')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    req.flush(data);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('Mensalidade 03/2026 - Ana');
    expect(text).toContain('Material de limpeza');
    expect(text).toContain('1.329,50');
  });

  it('sends the type filter', () => {
    http.expectOne((r) => r.url === url).flush(data);
    component.type.setValue('SAIDA');
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('type')).toBe('SAIDA');
  });
});
