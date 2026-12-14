import { Routes } from '@angular/router';
import { UsersCreateComponent } from './pages/create/users-create.component';
import { UsersListComponent } from './pages/list/users-list.component';

export const USERS_ROUTES: Routes = [
  {
    path: '',
    component: UsersListComponent,
  },
  {
    path: 'create',
    component: UsersCreateComponent,
  },
  {
    path: ':id/edit',
    component: UsersCreateComponent,
  },
];
