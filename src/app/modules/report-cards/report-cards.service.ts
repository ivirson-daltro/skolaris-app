import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LaunchOption, ReportCardDto, SaveSheetPayload, SheetDto } from './report-card.dto';

@Injectable({
  providedIn: 'root',
})
export class ReportCardsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/report-cards`;

  /** Turmas e disciplinas em que o usuário logado pode lançar. */
  options(): Observable<LaunchOption[]> {
    return this.http.get<LaunchOption[]>(`${this.apiUrl}/options`);
  }

  getSheet(classId: string, subjectId: string, periodId: string): Observable<SheetDto> {
    return this.http.get<SheetDto>(`${this.apiUrl}/sheet`, {
      params: { classId, subjectId, periodId },
    });
  }

  saveSheet(payload: SaveSheetPayload): Observable<SheetDto> {
    return this.http.put<SheetDto>(`${this.apiUrl}/sheet`, payload);
  }

  studentReport(studentId: string, schoolYear?: number): Observable<ReportCardDto> {
    const params: Record<string, string> = schoolYear ? { schoolYear: String(schoolYear) } : {};
    return this.http.get<ReportCardDto>(`${this.apiUrl}/students/${studentId}`, { params });
  }
}
