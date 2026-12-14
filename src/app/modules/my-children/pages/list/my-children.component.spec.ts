import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../../environments/environment';

import { MyChildrenComponent } from './my-children.component';

describe('MyChildrenComponent', () => {
  let fixture: ComponentFixture<MyChildrenComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyChildrenComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(MyChildrenComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  it('shows each child with class and open tuition', () => {
    http.expectOne(`${environment.apiUrl}/my-children`).flush([
      {
        id: 's1',
        name: 'Caio',
        enrollmentCode: '2026-0001',
        birthDate: null,
        active: true,
        relationship: 'Mãe',
        class: {
          id: 'c1',
          name: '3º A',
          schoolYear: 2026,
          shift: { id: 'm', name: 'Manhã' },
          homeroomTeacher: null,
        },
        tuition: { openCount: 2, openAmount: 900, lateCount: 1 },
      },
    ]);
    fixture.detectChanges();

    const text = String(fixture.nativeElement.textContent).replace(/\s+/g, ' ');
    expect(text).toContain('Caio');
    expect(text).toContain('3º A (2026)');
    expect(text).toContain('2 mensalidades em aberto');
    expect(text).toContain('1 atrasada');
  });

  it('explains when no child is linked', () => {
    http.expectOne(`${environment.apiUrl}/my-children`).flush([]);
    fixture.detectChanges();
    expect(String(fixture.nativeElement.textContent)).toContain('Nenhum aluno vinculado');
  });
});
