import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatError, MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { ShiftDto } from '../../dtos/shift.dto';
import { ShiftsService } from '../../services/shifts.service';

@Component({
  selector: 'app-shifts-create',
  imports: [
    MatIcon,
    MatFormFieldModule,
    MatLabel,
    MatError,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './shifts-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./shifts-create.component.scss'],
})
export class ShiftsCreateComponent implements OnInit {
  private readonly shiftsService = inject(ShiftsService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  form: FormGroup = new FormGroup({
    name: new FormControl('', [Validators.required]),
  });

  id?: string;

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || undefined;

    if (this.id) {
      this.findShiftById(this.id);
    }
  }

  findShiftById(id: string): void {
    this.shiftsService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (response) => {
          this.form.patchValue(response);
        },
        error: (err) => {
          this.toastService.error('Erro ao carregar turno');
        },
      });
  }

  submit(): void {
    if (!this.form.valid) {
      return;
    }

    const shift: ShiftDto = this.form.value;
    if (this.id) {
      this.updateShift(this.id, shift);
    } else {
      this.createShift(shift);
    }
  }

  createShift(shift: ShiftDto): void {
    this.shiftsService
      .createShift(shift)
      .pipe(first())
      .subscribe({
        next: () => {
          this.router.navigate(['/shifts']);
          this.toastService.success('Turno criado com sucesso');
        },
        error: (err) => {
          this.toastService.error('Erro ao criar turno');
        },
      });
  }

  updateShift(id: string, shift: ShiftDto): void {
    this.shiftsService
      .updateShift(id, shift)
      .pipe(first())
      .subscribe({
        next: () => {
          this.router.navigate(['/shifts']);
          this.toastService.success('Turno atualizado com sucesso');
        },
        error: (err) => {
          this.toastService.error('Erro ao atualizar turno');
        },
      });
  }
}
