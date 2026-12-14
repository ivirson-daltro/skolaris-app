import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { first, Observable } from 'rxjs';
import { ROLE_LABELS, UserRoles } from '../../../../common/constants/user-roles.enum';
import { ConfirmModalComponent } from '../../../../shared/components/confirm-modal/confirm-modal.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { AuthService } from '../../../auth/services/auth.service';
import { SchoolUserDto } from '../../dtos/user.dto';
import { UsersService } from '../../services/users.service';

@Component({
  selector: 'app-users-list',
  imports: [MatTableModule, MatButtonModule, RouterLink, MatIcon, MatTooltip],
  templateUrl: './users-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./users-list.component.scss'],
})
export class UsersListComponent implements OnInit {
  private readonly usersService = inject(UsersService);
  private readonly toastService = inject(ToastService);
  private readonly dialog = inject(MatDialog);

  /** O próprio administrador não se desativa nem se remove. */
  readonly currentUserId = inject(AuthService).getUser()?.id;
  readonly roleLabels = ROLE_LABELS;

  displayedColumns: string[] = ['name', 'email', 'role', 'status', 'actions'];
  dataSource = new MatTableDataSource<SchoolUserDto>([]);

  ngOnInit(): void {
    this.findAll();
  }

  findAll(): void {
    this.usersService
      .findAll()
      .pipe(first())
      .subscribe({
        next: (users) => (this.dataSource.data = users),
        error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao carregar usuários')),
      });
  }

  /** Ex.: "Administrador · Professor". */
  roleNames(user: SchoolUserDto): string {
    return user.roles.map((role) => this.roleLabels[role] ?? role).join(' · ');
  }

  /**
   * Professor e responsável têm o acesso gerenciado no próprio cadastro.
   * Devolve onde, para quem só tem esses papéis.
   */
  managedAt(user: SchoolUserDto): { route: string; label: string } | null {
    if (!user.managedElsewhere) return null;
    if (user.roles.includes(UserRoles.TEACHER)) return { route: '/teachers', label: 'Professores' };
    return { route: '/guardians', label: 'Responsáveis' };
  }

  toggleActive(user: SchoolUserDto): void {
    const deactivating = user.active;
    this.confirm(
      deactivating ? 'Desativar acesso' : 'Ativar acesso',
      deactivating
        ? `${user.name} não vai mais conseguir entrar nesta escola até ser reativado.`
        : `${user.name} volta a entrar nesta escola.`,
      deactivating ? 'Desativar' : 'Ativar',
    ).subscribe((confirmed) => {
      if (!confirmed) return;
      this.usersService
        .update(user.id, { active: !deactivating })
        .pipe(first())
        .subscribe({
          next: () => this.findAll(),
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao alterar acesso')),
        });
    });
  }

  remove(user: SchoolUserDto): void {
    this.confirm(
      'Remover da escola',
      user.roles.some((r) => r === UserRoles.TEACHER || r === UserRoles.GUARDIAN)
        ? `${user.name} perde os perfis de administrador e financeiro. O acesso como professor ou responsável continua.`
        : `${user.name} perde o acesso a esta escola. A conta continua existindo e pode ser adicionada de novo.`,
      'Remover',
    ).subscribe((confirmed) => {
      if (!confirmed) return;
      this.usersService
        .removeFromSchool(user.id)
        .pipe(first())
        .subscribe({
          next: (result) => {
            this.toastService.success(result.message);
            this.findAll();
          },
          error: (err) => this.toastService.error(apiErrorMessage(err, 'Erro ao remover usuário')),
        });
    });
  }

  private confirm(title: string, message: string, submitButtonText: string): Observable<boolean> {
    return this.dialog
      .open(ConfirmModalComponent, { width: '400px', data: { title, message, submitButtonText } })
      .afterClosed();
  }
}
