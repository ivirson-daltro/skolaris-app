import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ReportCardDto } from '../report-cards/report-card.dto';
import { TuitionDto } from '../tuition/tuition.dto';
import { MyChildDto } from './my-child.dto';

/** Painel do responsável: só consulta, só dos alunos vinculados a ele. */
@Injectable({
  providedIn: 'root',
})
export class MyChildrenService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/my-children`;

  findAll(): Observable<MyChildDto[]> {
    return this.http.get<MyChildDto[]>(this.apiUrl);
  }

  reportCard(studentId: string, schoolYear?: number): Observable<ReportCardDto> {
    const params: Record<string, string> = schoolYear ? { schoolYear: String(schoolYear) } : {};
    return this.http.get<ReportCardDto>(`${this.apiUrl}/${studentId}/report-card`, { params });
  }

  tuition(studentId: string): Observable<TuitionDto[]> {
    return this.http.get<TuitionDto[]>(`${this.apiUrl}/${studentId}/tuition`);
  }
}
