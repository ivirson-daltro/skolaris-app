import { Routes } from '@angular/router';
import { SubjectsCreateComponent } from './pages/create/subjects-create.component';
import { SubjectsListComponent } from './pages/list/subjects-list.component';

export const SUBJECTS_ROUTES: Routes = [
  {
    path: '',
    component: SubjectsListComponent,
  },
  {
    path: 'create',
    component: SubjectsCreateComponent,
  },
  {
    path: ':id/edit',
    component: SubjectsCreateComponent,
  },
];
