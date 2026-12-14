import { Routes } from '@angular/router';
import { AREA_ROLES } from '../../core/navigation/app-navigation';

export const ANNOUNCEMENTS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/list/announcements.component').then((m) => m.AnnouncementsComponent),
  },
  {
    // ?kind=CHARGE_REMINDER já abre com o lembrete de cobrança.
    path: 'new',
    data: { roles: AREA_ROLES.announcementsManage },
    loadComponent: () =>
      import('./pages/editor/announcement-editor.component').then(
        (m) => m.AnnouncementEditorComponent,
      ),
  },
  {
    path: ':id',
    data: { roles: AREA_ROLES.announcementsManage },
    loadComponent: () =>
      import('./pages/editor/announcement-editor.component').then(
        (m) => m.AnnouncementEditorComponent,
      ),
  },
];
