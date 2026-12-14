import { Routes } from '@angular/router';
import { AREA_ROLES } from '../../core/navigation/app-navigation';
import { StudentsCreateComponent } from './pages/create/students-create.component';
import { StudentsListComponent } from './pages/list/students-list.component';

export const STUDENTS_ROUTES: Routes = [
  {
    path: '',
    component: StudentsListComponent,
  },
  {
    path: 'create',
    data: { roles: AREA_ROLES.studentsManage },
    component: StudentsCreateComponent,
  },
  {
    path: ':id/edit',
    data: { roles: AREA_ROLES.studentsManage },
    component: StudentsCreateComponent,
  },
];
