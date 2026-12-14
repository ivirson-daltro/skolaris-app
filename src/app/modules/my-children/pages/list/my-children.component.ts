import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { first } from 'rxjs';
import { ToastService } from '../../../../shared/services/toast.service';
import { apiErrorMessage } from '../../../../shared/utils/api-error';
import { formatMoney } from '../../../tuition/tuition.dto';
import { MyChildDto } from '../../my-child.dto';
import { MyChildrenService } from '../../my-children.service';

/** Painel do responsável: um cartão por aluno vinculado. */
@Component({
  selector: 'app-my-children',
  imports: [RouterLink, MatButtonModule, MatIcon],
  templateUrl: './my-children.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './my-children.component.scss',
})
export class MyChildrenComponent implements OnInit {
  private readonly myChildrenService = inject(MyChildrenService);
  private readonly toastService = inject(ToastService);

  readonly money = formatMoney;
  readonly children = signal<MyChildDto[] | null>(null);

  ngOnInit(): void {
    this.myChildrenService
      .findAll()
      .pipe(first())
      .subscribe({
        next: (children) => this.children.set(children),
        error: (err) => {
          this.children.set([]);
          this.toastService.error(apiErrorMessage(err, 'Erro ao carregar os alunos'));
        },
      });
  }
}
