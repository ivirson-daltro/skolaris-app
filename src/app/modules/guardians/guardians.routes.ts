import { Routes } from '@angular/router';
import { GuardiansCreateComponent } from './pages/create/guardians-create.component';
import { GuardiansListComponent } from './pages/list/guardians-list.component';

export const GUARDIANS_ROUTES: Routes = [
  {
    path: '',
    component: GuardiansListComponent,
  },
  {
    path: 'create',
    component: GuardiansCreateComponent,
  },
  {
    path: ':id/edit',
    component: GuardiansCreateComponent,
  },
];
