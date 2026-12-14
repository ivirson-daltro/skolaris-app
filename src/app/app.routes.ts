import { Routes } from '@angular/router';
import { homeRedirectGuard, loadUserGuard, permissionGuard } from './core/guards/permission-guard';
import { AREA_ROLES } from './core/navigation/app-navigation';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';

// Quem acessa cada área está em AREA_ROLES (core/navigation), a mesma fonte
// do menu. A API confere o papel de novo em cada requisição.
export const APP_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [homeRedirectGuard],
    children: [],
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivateChild: [permissionGuard],
    children: [
      {
        path: 'dashboard',
        data: { roles: AREA_ROLES.dashboard },
        loadComponent: () =>
          import('./modules/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'classes',
        data: { roles: AREA_ROLES.classes },
        loadChildren: () =>
          import('./modules/classes/classes.routes').then((m) => m.CLASSES_ROUTES),
      },
      {
        path: 'shifts',
        data: { roles: AREA_ROLES.shifts },
        loadChildren: () => import('./modules/shifts/shifts.routes').then((m) => m.SHIFTS_ROUTES),
      },
      {
        path: 'students',
        data: { roles: AREA_ROLES.students },
        loadChildren: () =>
          import('./modules/students/students.routes').then((m) => m.STUDENTS_ROUTES),
      },
      {
        path: 'guardians',
        data: { roles: AREA_ROLES.guardians },
        loadChildren: () =>
          import('./modules/guardians/guardians.routes').then((m) => m.GUARDIANS_ROUTES),
      },
      {
        path: 'teachers',
        data: { roles: AREA_ROLES.teachers },
        loadComponent: () =>
          import('./modules/teachers/teachers.component').then((m) => m.TeachersComponent),
        loadChildren: () =>
          import('./modules/teachers/teachers.routes').then((m) => m.TEACHERS_ROUTES),
      },
      {
        path: 'subjects',
        data: { roles: AREA_ROLES.subjects },
        loadComponent: () =>
          import('./modules/subjects/subjects.component').then((m) => m.SubjectsComponent),
        loadChildren: () =>
          import('./modules/subjects/subjects.routes').then((m) => m.SUBJECTS_ROUTES),
      },
      {
        path: 'tuition',
        data: { roles: AREA_ROLES.tuition },
        loadComponent: () =>
          import('./modules/tuition/tuition.component').then((m) => m.TuitionComponent),
      },
      {
        path: 'finance',
        data: { roles: AREA_ROLES.finance },
        loadChildren: () =>
          import('./modules/finance/finance.routes').then((m) => m.FINANCE_ROUTES),
      },
      {
        path: 'events',
        data: { roles: AREA_ROLES.events },
        loadComponent: () =>
          import('./modules/events/events.component').then((m) => m.EventsComponent),
      },
      {
        path: 'announcements',
        data: { roles: AREA_ROLES.announcements },
        loadChildren: () =>
          import('./modules/announcements/announcements.routes').then(
            (m) => m.ANNOUNCEMENTS_ROUTES,
          ),
      },
      {
        path: 'users',
        data: { roles: AREA_ROLES.users },
        loadComponent: () =>
          import('./modules/users/users.component').then((m) => m.UsersComponent),
        loadChildren: () => import('./modules/users/users.routes').then((m) => m.USERS_ROUTES),
      },
      {
        path: 'audit',
        data: { roles: AREA_ROLES.audit },
        loadComponent: () =>
          import('./modules/audit/audit.component').then((m) => m.AuditComponent),
      },
      {
        path: 'my-children',
        data: { roles: AREA_ROLES.myChildren },
        loadChildren: () =>
          import('./modules/my-children/my-children.routes').then((m) => m.MY_CHILDREN_ROUTES),
      },
      {
        path: 'my-classes',
        data: { roles: AREA_ROLES.myClasses },
        loadComponent: () =>
          import('./modules/my-classes/my-classes.component').then((m) => m.MyClassesComponent),
      },
      {
        path: 'report-cards',
        data: { roles: AREA_ROLES.reportCards },
        loadChildren: () =>
          import('./modules/report-cards/report-cards.routes').then((m) => m.REPORT_CARDS_ROUTES),
      },
      {
        path: 'settings',
        data: { roles: AREA_ROLES.settings },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./modules/settings/settings.component').then((m) => m.SettingsComponent),
          },
          {
            path: 'academic-periods',
            data: { roles: AREA_ROLES.academicPeriods },
            loadComponent: () =>
              import('./modules/academic-periods/academic-periods.component').then(
                (m) => m.AcademicPeriodsComponent,
              ),
          },
        ],
      },
      {
        path: 'admin',
        data: { roles: AREA_ROLES.platform },
        loadChildren: () =>
          import('./modules/platform/platform.routes').then((m) => m.PLATFORM_ROUTES),
      },
    ],
  },
  {
    path: 'auth',
    loadChildren: () => import('./modules/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    // Link do convite enviado pelo super administrador (público).
    path: 'invite/:token',
    loadComponent: () => import('./modules/invite/invite.component').then((m) => m.InviteComponent),
  },
  {
    path: 'no-access',
    canActivate: [loadUserGuard],
    loadComponent: () =>
      import('./modules/no-access/no-access.component').then((m) => m.NoAccessComponent),
  },
  { path: '**', redirectTo: '' },
];
