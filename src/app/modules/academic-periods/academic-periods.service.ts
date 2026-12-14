import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AcademicPeriodDto, AcademicPeriodPayload } from './academic-period.dto';

@Injectable({
  providedIn: 'root',
})
export class AcademicPeriodsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/academic-periods`;

  /** Ordenados por ano (mais recente primeiro) e pela ordem no ano. */
  findAll(schoolYear?: number): Observable<AcademicPeriodDto[]> {
    const params: Record<string, string> = schoolYear ? { schoolYear: String(schoolYear) } : {};
    return this.http.get<AcademicPeriodDto[]>(this.apiUrl, { params });
  }

  create(payload: AcademicPeriodPayload): Observable<AcademicPeriodDto> {
    return this.http.post<AcademicPeriodDto>(this.apiUrl, payload);
  }

  update(id: string, payload: AcademicPeriodPayload): Observable<AcademicPeriodDto> {
    return this.http.put<AcademicPeriodDto>(`${this.apiUrl}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /** Cria os períodos padrão do ano (mantém os que já existem). */
  generate(schoolYear: number, count: number): Observable<AcademicPeriodDto[]> {
    return this.http.post<AcademicPeriodDto[]>(`${this.apiUrl}/generate`, { schoolYear, count });
  }
}
