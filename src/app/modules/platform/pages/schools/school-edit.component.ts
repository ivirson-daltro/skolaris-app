import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { PlatformSchool, PlatformService } from '../../platform.service';
import { PLAN_LABELS, SUBSCRIPTION_LABELS } from './schools-list.component';

@Component({
  selector: 'app-school-edit',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIcon,
    RouterLink,
    DatePipe,
  ],
  templateUrl: './school-edit.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: '../platform-pages.scss',
})
export class SchoolEditComponent implements OnInit {
  private readonly platformService = inject(PlatformService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly planLabels = PLAN_LABELS;
  readonly subscriptionLabels = SUBSCRIPTION_LABELS;
  readonly school = signal<PlatformSchool | null>(null);
  private id = '';

  form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    primaryColor: new FormControl('#00005c', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^#[0-9a-fA-F]{6}$/)],
    }),
  });

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.platformService
      .findSchool(this.id)
      .pipe(first())
      .subscribe({
        next: (school) => {
          this.school.set(school);
          this.form.patchValue({ name: school.name, primaryColor: school.primaryColor });
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar escola')),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, primaryColor } = this.form.getRawValue();
    this.platformService
      .updateSchool(this.id, { name: name.trim(), primaryColor })
      .pipe(first())
      .subscribe({
        next: () => {
          this.toastService.success('Escola atualizada');
          this.router.navigate(['/admin/schools']);
        },
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar escola')),
      });
  }
}
