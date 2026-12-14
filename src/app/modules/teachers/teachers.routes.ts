import { Routes } from '@angular/router';
import { TeachersCreateComponent } from './pages/create/teachers-create.component';
import { TeachersListComponent } from './pages/list/teachers-list.component';

export const TEACHERS_ROUTES: Routes = [
  {
    path: '',
    component: TeachersListComponent,
  },
  {
    path: 'create',
    component: TeachersCreateComponent,
  },
  {
    path: ':id/edit',
    component: TeachersCreateComponent,
  },
];
