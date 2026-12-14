import { Routes } from '@angular/router';

export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/cash-flow/cash-flow.component').then((m) => m.CashFlowComponent),
  },
  {
    path: 'payables',
    loadComponent: () =>
      import('./pages/payables/payables.component').then((m) => m.PayablesComponent),
  },
  {
    path: 'teachers',
    loadComponent: () =>
      import('./pages/teachers/teacher-finance.component').then((m) => m.TeacherFinanceComponent),
  },
  {
    path: 'report',
    loadComponent: () =>
      import('./pages/report/finance-report.component').then((m) => m.FinanceReportComponent),
  },
];
