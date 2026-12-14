import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';

import { StudentReportComponent } from './student-report.component';

describe('StudentReportComponent', () => {
  let component: StudentReportComponent;
  let fixture: ComponentFixture<StudentReportComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentReportComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: 'a1' }),
              queryParamMap: convertToParamMap({ schoolYear: '2026' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentReportComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('loads the report card of the requested year', () => {
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/report-cards/students/a1`);
    expect(req.request.params.get('schoolYear')).toBe('2026');
    req.flush({
      school: { name: 'Escola' },
      student: {
        id: 'a1',
        name: 'Ana',
        enrollmentCode: '2026-0001',
        birthDate: '2016-01-01',
        active: true,
      },
      class: { id: 'c1', name: '5º A', schoolYear: 2026 },
      schoolYear: 2026,
      availableYears: [2026],
      periods: [{ id: 'p1', name: '1º Bimestre' }],
      subjects: [
        {
          subject: { id: 's1', name: 'Matemática' },
          marks: [{ periodId: 'p1', grade: 8, attendance: 95 }],
          average: 8,
          attendance: 95,
        },
      ],
      overall: { average: 8, attendance: 95 },
    });
    fixture.detectChanges();

    expect(component.report()?.student.name).toBe('Ana');
    expect(fixture.nativeElement.textContent).toContain('Matemática');
  });
});
