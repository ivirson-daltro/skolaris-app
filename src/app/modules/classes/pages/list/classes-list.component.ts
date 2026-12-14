import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { ClassesService } from '../../services/classes.service';
import { MatDialog } from '@angular/material/dialog';
import { ClassDto } from '../../dtos/class.dto';
import { first } from 'rxjs';
import { NgClass } from '@angular/common';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';

@Component({
  selector: 'app-classes-list',
  imports: [MatTableModule, MatButtonModule, RouterLink, MatIcon, NgClass],
  templateUrl: './classes-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./classes-list.component.scss'],
})
export class ClassesListComponent implements OnInit {
  private readonly classesService = inject(ClassesService);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['name', 'schoolYear', 'grade', 'turno', 'homeroom', 'actions'];
  dataSource: MatTableDataSource<ClassDto> = new MatTableDataSource<ClassDto>([]);

  ngOnInit(): void {
    this.findAllClasses();
  }

  findAllClasses(): void {
    this.classesService
      .findAll()
      .pipe(first())
      .subscribe((response) => {
        this.dataSource.data = response;
      });
  }

  toggleActive(id: string, isActive: boolean): void {
    this.dialog
      .open(ConfirmModalComponent, {
        width: '400px',
        data: {
          title: isActive ? 'Desativar Turma' : 'Ativar Turma',
          message: `Tem certeza que deseja ${isActive ? 'desativar' : 'ativar'} esta turma?`,
          confirmButtonText: isActive ? 'Desativar' : 'Ativar',
        },
      })
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          if (isActive) {
            this.deactivateClass(id);
          } else {
            this.activateClass(id);
          }
        }
      });
  }

  deactivateClass(id: string): void {
    this.classesService
      .deactivateClass(id)
      .pipe(first())
      .subscribe(() => {
        this.findAllClasses(); // Atualizar a lista após a desativação
      });
  }

  activateClass(id: string): void {
    this.classesService
      .activateClass(id)
      .pipe(first())
      .subscribe(() => {
        this.findAllClasses(); // Atualizar a lista após a ativação
      });
  }
}
