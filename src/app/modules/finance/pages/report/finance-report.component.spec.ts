import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { FinanceReportDto } from '../../finance.dto';
import { FinanceReportComponent } from './finance-report.component';

const report: FinanceReportDto = {
  year: 2026,
  months: [
    { month: '2026-01', income: 1000, expense: 250, balance: 750 },
    { month: '2026-02', income: 0, expense: 500, balance: -500 },
  ],
  categories: [
    { type: 'ENTRADA', category: 'Mensalidades', amount: 1000 },
    { type: 'SAIDA', category: 'Salários', amount: 750 },
  ],
  totals: { income: 1000, expense: 750, balance: 250 },
  open: { receivable: 900, payable: 100, teacherPayments: 2000 },
};

describe('FinanceReportComponent', () => {
  let component: FinanceReportComponent;
  let fixture: ComponentFixture<FinanceReportComponent>;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/finance/report`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinanceReportComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(FinanceReportComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('loads the current year and shows months and categories', () => {
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('year')).toBe(String(component.year.value));
    req.flush(report);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent);
    expect(text).toContain('Mensalidades');
    expect(text).toContain('Salários');
    expect(component.width(1000)).toBe('100%');
    expect(component.width(250)).toBe('25%');
    expect(component.share(750, 1000)).toBe('75%');
    expect(component.share(1, 0)).toBe('—');
  });
});
