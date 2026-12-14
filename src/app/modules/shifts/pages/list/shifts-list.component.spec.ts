import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ShiftsListComponent } from './shifts-list.component';

describe('ShiftsListComponent', () => {
  let component: ShiftsListComponent;
  let fixture: ComponentFixture<ShiftsListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShiftsListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ShiftsListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
