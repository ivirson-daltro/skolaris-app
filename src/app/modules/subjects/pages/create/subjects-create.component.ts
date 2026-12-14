import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { SubjectPayload } from '../../dtos/subject.dto';
import { SubjectsService } from '../../services/subjects.service';

@Component({
  selector: 'app-subjects-create',
  imports: [
    MatIcon,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './subjects-create.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./subjects-create.component.scss'],
})
export class SubjectsCreateComponent implements OnInit {
  private readonly subjectsService = inject(SubjectsService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    workload: new FormControl<number | null>(null, [Validators.min(1)]),
  });

  id?: string;

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.id) this.load(this.id);
  }

  private load(id: string): void {
    this.subjectsService
      .findById(id)
      .pipe(first())
      .subscribe({
        next: (subject) => this.form.patchValue({ name: subject.name, workload: subject.workload }),
        error: (err) =>
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar disciplina')),
      });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, workload } = this.form.getRawValue();
    const payload: SubjectPayload = { name: name.trim(), workload: workload || null };
    const request = this.id
      ? this.subjectsService.update(this.id, payload)
      : this.subjectsService.create(payload);

    request.pipe(first()).subscribe({
      next: () => {
        this.toastService.success(this.id ? 'Disciplina atualizada' : 'Disciplina criada');
        this.router.navigate(['/subjects']);
      },
      error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao salvar disciplina')),
    });
  }
}
