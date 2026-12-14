import { Routes } from '@angular/router';
import { ClassesListComponent } from './pages/list/classes-list.component';
import { ClassesCreateComponent } from './pages/create/classes-create.component';

export const CLASSES_ROUTES: Routes = [
  {
    path: '',
    component: ClassesListComponent,
  },
  {
    path: 'create',
    component: ClassesCreateComponent,
  },
  {
    path: ':id/edit',
    component: ClassesCreateComponent,
  },
];
