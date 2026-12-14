import { Routes } from '@angular/router';
import { ReportCardSheetComponent } from './pages/sheet/report-card-sheet.component';
import { StudentReportComponent } from './pages/student-report/student-report.component';

export const REPORT_CARDS_ROUTES: Routes = [
  {
    // Aceita ?classId=&subjectId=&periodId= para abrir direto numa planilha.
    path: '',
    component: ReportCardSheetComponent,
  },
  {
    path: 'students/:id',
    component: StudentReportComponent,
  },
];
