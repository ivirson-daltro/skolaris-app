import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';

import { MyClassesComponent } from './my-classes.component';

describe('MyClassesComponent', () => {
  let component: MyClassesComponent;
  let fixture: ComponentFixture<MyClassesComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyClassesComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(MyClassesComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('lists the classes and loads the students on demand', () => {
    http.expectOne(`${environment.apiUrl}/my-classes`).flush({
      teacher: { id: 't1', name: 'Paula' },
      classes: [
        {
          id: 'c1',
          name: '2º Ano A',
          grade: 2,
          schoolYear: 2026,
          shift: { id: 's1', name: 'Manhã' },
          homeroomTeacher: { id: 't1', name: 'Paula' },
          isHomeroom: true,
          studentsCount: 1,
          subjects: [{ id: 'm', name: 'Matemática', teacher: null, mine: false }],
        },
      ],
    });
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent);
    expect(text).toContain('2º Ano A');
    expect(text).toContain('Regente');
    expect(text).toContain('Matemática');

    const cls = component.data()!.classes[0];
    component.toggleStudents(cls);
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/students`);
    expect(req.request.params.get('classId')).toBe('c1');
    req.flush([{ id: 'a1', name: 'Ana', enrollmentCode: '2026-0001' }]);
    fixture.detectChanges();

    expect(String(fixture.nativeElement.textContent)).toContain('Ana');
  });

  it('explains when the login is not linked to a teacher', () => {
    http.expectOne(`${environment.apiUrl}/my-classes`).flush({ teacher: null, classes: [] });
    fixture.detectChanges();
    expect(String(fixture.nativeElement.textContent)).toContain('professor ativo');
  });
});
