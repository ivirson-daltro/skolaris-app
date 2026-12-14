import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ShiftsCreateComponent } from './shifts-create.component';

describe('ShiftsCreateComponent', () => {
  let component: ShiftsCreateComponent;
  let fixture: ComponentFixture<ShiftsCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShiftsCreateComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(ShiftsCreateComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
