import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { SubjectDto } from '../../dtos/subject.dto';
import { SubjectsService } from '../../services/subjects.service';

@Component({
  selector: 'app-subjects-list',
  imports: [MatTableModule, MatButtonModule, RouterLink, MatIcon],
  templateUrl: './subjects-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./subjects-list.component.scss'],
})
export class SubjectsListComponent implements OnInit {
  private readonly subjectsService = inject(SubjectsService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['name', 'workload', 'actions'];
  dataSource = new MatTableDataSource<SubjectDto>([]);

  ngOnInit(): void {
    this.findAll();
  }

  findAll(): void {
    this.subjectsService
      .findAll()
      .pipe(first())
      .subscribe((subjects) => {
        this.dataSource.data = [...subjects].sort((a, b) => a.name.localeCompare(b.name));
      });
  }

  confirmDelete(subject: SubjectDto): void {
    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: 'Excluir disciplina',
          message: `Tem certeza que deseja excluir "${subject.name}"? Ela também sai das turmas e dos professores vinculados.`,
          submitButtonText: 'Excluir',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.delete(subject.id);
      });
  }

  private delete(id: string): void {
    this.subjectsService
      .delete(id)
      .pipe(first())
      .subscribe({
        next: () => {
          this.toastService.success('Disciplina excluída');
          this.findAll();
        },
        error: (err) =>
          this.toastService.error(
            apiErrorMessage(err, 'Não foi possível excluir. A disciplina pode ter notas lançadas.'),
          ),
      });
  }
}
