import { Routes } from '@angular/router';

/** Área do super administrador (/admin/...). */
export const PLATFORM_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'schools' },
  {
    path: 'schools',
    loadComponent: () =>
      import('./pages/schools/schools-list.component').then((m) => m.SchoolsListComponent),
  },
  {
    path: 'schools/:id/edit',
    loadComponent: () =>
      import('./pages/schools/school-edit.component').then((m) => m.SchoolEditComponent),
  },
  {
    path: 'invitations',
    loadComponent: () =>
      import('./pages/invitations/invitations.component').then((m) => m.InvitationsComponent),
  },
];
