import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../shared/services/toast.service';
import { apiErrorMessage } from '../../shared/utils/api-error';
import { StudentDto } from '../students/dtos/student.dto';
import { StudentsService } from '../students/services/students.service';
import { MyClassDto, MyClassesDto } from './my-class.dto';
import { MyClassesService } from './my-classes.service';

/**
 * Painel do professor: turmas em que é regente e disciplinas que leciona,
 * com atalhos para lançar notas e ver os alunos e os boletins.
 */
@Component({
  selector: 'app-my-classes',
  imports: [RouterLink, MatButtonModule, MatIcon, MatTooltip],
  templateUrl: './my-classes.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './my-classes.component.scss',
})
export class MyClassesComponent implements OnInit {
  private readonly myClassesService = inject(MyClassesService);
  private readonly studentsService = inject(StudentsService);
  private readonly toastService = inject(ToastService);

  readonly data = signal<MyClassesDto | null>(null);

  /** Alunos por turma, carregados quando o professor abre a lista. */
  readonly students = signal<Record<string, StudentDto[] | undefined>>({});
  readonly expanded = signal<ReadonlySet<string>>(new Set());

  ngOnInit(): void {
    this.myClassesService
      .findMine()
      .pipe(first())
      .subscribe({
        next: (data) => this.data.set(data),
        error: (err) => {
          this.data.set({ teacher: null, classes: [] });
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar suas turmas'));
        },
      });
  }

  isExpanded(cls: MyClassDto): boolean {
    return this.expanded().has(cls.id);
  }

  toggleStudents(cls: MyClassDto): void {
    const next = new Set(this.expanded());
    if (next.has(cls.id)) {
      next.delete(cls.id);
      this.expanded.set(next);
      return;
    }
    next.add(cls.id);
    this.expanded.set(next);
    if (this.students()[cls.id]) return;

    this.studentsService
      .findAll({ classId: cls.id, status: 'active' })
      .pipe(first())
      .subscribe({
        next: (list) =>
          this.students.update((all) => ({
            ...all,
            [cls.id]: [...list].sort((a, b) => a.name.localeCompare(b.name)),
          })),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os alunos')),
      });
  }
}
