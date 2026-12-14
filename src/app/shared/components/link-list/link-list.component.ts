import { Component, input, ChangeDetectionStrategy } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { RELATIONSHIPS } from '../../../common/constants/relationships';

/** Uma linha do vínculo: a pessoa escolhida e o parentesco. */
export type LinkRowForm = FormGroup<{
  id: FormControl<string | null>;
  relationship: FormControl<string>;
}>;

export interface LinkOption {
  id: string;
  label: string;
  /** Texto menor ao lado do nome (turma, telefone...). */
  hint?: string | null;
  /** Inativo: só aparece se já estiver escolhido. */
  inactive?: boolean;
}

export function linkRow(id: string | null = null, relationship: string | null = null): LinkRowForm {
  return new FormGroup({
    id: new FormControl<string | null>(id),
    relationship: new FormControl(relationship ?? '', { nonNullable: true }),
  });
}

/** Linhas preenchidas, sem repetir a mesma pessoa. */
export function linkValues(
  rows: FormArray<LinkRowForm>,
): { id: string; relationship: string | null }[] {
  const seen = new Set<string>();
  const values: { id: string; relationship: string | null }[] = [];
  for (const row of rows.getRawValue()) {
    if (!row.id || seen.has(row.id)) continue;
    seen.add(row.id);
    values.push({ id: row.id, relationship: row.relationship.trim() || null });
  }
  return values;
}

/**
 * Lista editável de vínculos aluno-responsável, usada nos dois cadastros:
 * cada linha escolhe uma pessoa e o parentesco.
 */
@Component({
  selector: 'app-link-list',
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelect,
    MatOption,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: './link-list.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './link-list.component.scss',
})
export class LinkListComponent {
  readonly rows = input.required<FormArray<LinkRowForm>>();
  readonly options = input.required<LinkOption[]>();
  /** Nome da pessoa no singular: "Responsável", "Aluno". */
  readonly personLabel = input.required<string>();
  readonly emptyText = input('Nenhum vínculo.');

  readonly relationships = RELATIONSHIPS;

  add(): void {
    this.rows().push(linkRow());
  }

  remove(index: number): void {
    this.rows().removeAt(index);
  }

  /** Opções da linha: as ativas, as já escolhidas nesta linha, e nenhuma escolhida em outra. */
  optionsFor(index: number): LinkOption[] {
    const current = this.rows().at(index).controls.id.value;
    const taken = new Set(
      this.rows()
        .controls.filter((_row, i) => i !== index)
        .map((row) => row.controls.id.value),
    );
    return this.options().filter(
      (option) => option.id === current || (!option.inactive && !taken.has(option.id)),
    );
  }
}
