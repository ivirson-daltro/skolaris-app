import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { GuardiansListComponent } from './guardians-list.component';

describe('GuardiansListComponent', () => {
  let component: GuardiansListComponent;
  let fixture: ComponentFixture<GuardiansListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GuardiansListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(GuardiansListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
