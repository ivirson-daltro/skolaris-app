import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ClassesCreateComponent } from './classes-create.component';

describe('ClassesCreateComponent', () => {
  let component: ClassesCreateComponent;
  let fixture: ComponentFixture<ClassesCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClassesCreateComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ClassesCreateComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
