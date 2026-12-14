import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { GuardiansCreateComponent } from './guardians-create.component';

describe('GuardiansCreateComponent', () => {
  let component: GuardiansCreateComponent;
  let fixture: ComponentFixture<GuardiansCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GuardiansCreateComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(GuardiansCreateComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
