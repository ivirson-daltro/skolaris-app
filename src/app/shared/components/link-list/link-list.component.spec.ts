import { FormArray } from '@angular/forms';
import { LinkRowForm, linkRow, linkValues } from './link-list.component';

describe('linkValues', () => {
  it('ignora linhas vazias e pessoas repetidas, e limpa o parentesco', () => {
    const rows = new FormArray<LinkRowForm>([
      linkRow('g1', ' Mãe '),
      linkRow(null, 'Pai'),
      linkRow('g2', ''),
      linkRow('g1', 'Tia'),
    ]);

    expect(linkValues(rows)).toEqual([
      { id: 'g1', relationship: 'Mãe' },
      { id: 'g2', relationship: null },
    ]);
  });
});
