import { NgClass } from '@angular/common';
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ShiftDto } from '../../dtos/shift.dto';
import { ShiftsService } from '../../services/shifts.service';

@Component({
  selector: 'app-shifts-list',
  imports: [MatTableModule, MatButtonModule, RouterLink, MatIcon, NgClass],
  templateUrl: './shifts-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./shifts-list.component.scss'],
})
export class ShiftsListComponent implements OnInit {
  private readonly shiftsService = inject(ShiftsService);
  private readonly dialog = inject(MatDialog);

  displayedColumns: string[] = ['name', 'active', 'actions'];
  dataSource: MatTableDataSource<ShiftDto> = new MatTableDataSource<ShiftDto>([]);

  ngOnInit(): void {
    this.findAllShifts();
  }

  findAllShifts(): void {
    this.shiftsService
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
          title: isActive ? 'Desativar Turno' : 'Ativar Turno',
          message: `Tem certeza que deseja ${isActive ? 'desativar' : 'ativar'} este turno?`,
          confirmButtonText: isActive ? 'Desativar' : 'Ativar',
        },
      })
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          if (isActive) {
            this.deactivateShift(id);
          } else {
            this.activateShift(id);
          }
        }
      });
  }

  deactivateShift(id: string): void {
    this.shiftsService
      .deactivateShift(id)
      .pipe(first())
      .subscribe(() => {
        this.findAllShifts(); // Atualizar a lista após a desativação
      });
  }

  activateShift(id: string): void {
    this.shiftsService
      .activateShift(id)
      .pipe(first())
      .subscribe(() => {
        this.findAllShifts(); // Atualizar a lista após a ativação
      });
  }
}
