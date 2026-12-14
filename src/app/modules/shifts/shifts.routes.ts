import { Routes } from '@angular/router';
import { ShiftsCreateComponent } from './pages/create/shifts-create.component';
import { ShiftsListComponent } from './pages/list/shifts-list.component';

export const SHIFTS_ROUTES: Routes = [
  {
    path: '',
    component: ShiftsListComponent,
  },
  {
    path: 'create',
    component: ShiftsCreateComponent,
  },
  {
    path: ':id/edit',
    component: ShiftsCreateComponent,
  },
];
