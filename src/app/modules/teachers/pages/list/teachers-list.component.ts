import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { TeacherDto } from '../../dtos/teacher.dto';
import { TeachersService } from '../../services/teachers.service';

@Component({
  selector: 'app-teachers-list',
  imports: [MatTableModule, MatButtonModule, RouterLink, MatIcon, MatTooltip],
  templateUrl: './teachers-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./teachers-list.component.scss'],
})
export class TeachersListComponent implements OnInit {
  private readonly teachersService = inject(TeachersService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['name', 'email', 'subjects', 'access', 'status', 'actions'];
  dataSource = new MatTableDataSource<TeacherDto>([]);

  ngOnInit(): void {
    this.findAll();
  }

  findAll(): void {
    this.teachersService
      .findAll()
      .pipe(first())
      .subscribe((teachers) => (this.dataSource.data = teachers));
  }

  subjectNames(teacher: TeacherDto): string {
    return teacher.subjects.map((s) => s.name).join(', ') || '—';
  }

  toggleActive(teacher: TeacherDto): void {
    const deactivating = teacher.active;
    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: deactivating ? 'Desativar professor' : 'Ativar professor',
          message: `Tem certeza que deseja ${deactivating ? 'desativar' : 'ativar'} ${teacher.name}?`,
          submitButtonText: deactivating ? 'Desativar' : 'Ativar',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (!confirmed) return;
        const request = deactivating
          ? this.teachersService.deactivate(teacher.id)
          : this.teachersService.activate(teacher.id);
        request.pipe(first()).subscribe({
          next: () => this.findAll(),
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao alterar status')),
        });
      });
  }
}
