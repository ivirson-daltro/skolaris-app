import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';

import { ChildComponent } from './child.component';

describe('ChildComponent', () => {
  let component: ChildComponent;
  let fixture: ComponentFixture<ChildComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChildComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: 's1' }),
              queryParamMap: convertToParamMap({ tab: 'tuition' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ChildComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('loads the report card and the tuition of the child, opening the requested tab', () => {
    expect(component.tabIndex()).toBe(1);
    http
      .expectOne((r) => r.url === `${environment.apiUrl}/my-children/s1/report-card`)
      .flush({
        school: { name: 'Escola' },
        student: { id: 's1', name: 'Caio', enrollmentCode: '1', birthDate: '', active: true },
        class: null,
        schoolYear: 2026,
        availableYears: [2026],
        periods: [],
        subjects: [],
        overall: { average: null, attendance: null },
      });
    http.expectOne(`${environment.apiUrl}/my-children/s1/tuition`).flush([]);
    fixture.detectChanges();

    expect(component.report()?.student.name).toBe('Caio');
    expect(component.fees()).toEqual([]);
  });
});
