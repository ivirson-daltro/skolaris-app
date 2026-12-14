import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { SheetDto } from '../../report-card.dto';

import { ReportCardSheetComponent } from './report-card-sheet.component';

const api = `${environment.apiUrl}`;

const sheet: SheetDto = {
  class: { id: 'c1', name: '5º A', schoolYear: 2026 },
  subject: { id: 's1', name: 'Matemática' },
  period: { id: 'p1', name: '1º Bimestre', schoolYear: 2026 },
  rows: [
    {
      student: { id: 'a1', name: 'Ana', enrollmentCode: '2026-0001', active: true, inClass: true },
      grade: 8,
      attendance: 100,
    },
    {
      student: {
        id: 'a2',
        name: 'Bruno',
        enrollmentCode: '2026-0002',
        active: true,
        inClass: true,
      },
      grade: null,
      attendance: null,
    },
  ],
};

describe('ReportCardSheetComponent', () => {
  let component: ReportCardSheetComponent;
  let fixture: ComponentFixture<ReportCardSheetComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReportCardSheetComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportCardSheetComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('selects the only class and subject, the period, and saves only changed rows', () => {
    http.expectOne(`${api}/report-cards/options`).flush([
      {
        id: 'c1',
        name: '5º A',
        schoolYear: 2026,
        isHomeroom: false,
        subjects: [{ id: 's1', name: 'Matemática' }],
      },
    ]);
    http
      .expectOne((req) => req.url === `${api}/academic-periods`)
      .flush([
        {
          id: 'p1',
          name: '1º Bimestre',
          schoolYear: 2026,
          position: 1,
          startDate: null,
          endDate: null,
        },
      ]);
    http.expectOne((req) => req.url === `${api}/report-cards/sheet`).flush(sheet);

    expect(component.rows.length).toBe(2);
    expect(component.rows.dirty).toBe(false);

    const bruno = component.rows.at(1);
    bruno.controls.grade.setValue(7.25);
    bruno.markAsDirty();
    component.save();

    const save = http.expectOne(
      (req) => req.method === 'PUT' && req.url === `${api}/report-cards/sheet`,
    );
    expect(save.request.body).toEqual({
      classId: 'c1',
      subjectId: 's1',
      periodId: 'p1',
      entries: [{ studentId: 'a2', grade: 7.25, attendance: null }],
    });
    save.flush(sheet);
    expect(component.rows.dirty).toBe(false);
  });

  it('shows the empty state when the user has no classes', () => {
    http.expectOne(`${api}/report-cards/options`).flush([]);
    fixture.detectChanges();
    expect(component.options()).toEqual([]);
    expect(String(fixture.nativeElement.textContent).toLowerCase()).toContain('nenhuma turma');
  });
});
