import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { statusParams } from '../../../common/dtos/status-filter';
import {
  GuardianDto,
  GuardianFilters,
  GuardianPayload,
  GuardianStudentLink,
} from '../dtos/guardian.dto';

@Injectable({
  providedIn: 'root',
})
export class GuardiansService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/guardians`;

  findAll(filters: GuardianFilters = {}): Observable<GuardianDto[]> {
    const params: Record<string, string> = statusParams(filters.status);
    if (filters.search?.trim()) params['search'] = filters.search.trim();
    return this.http.get<GuardianDto[]>(this.apiUrl, { params });
  }

  findById(id: string): Observable<GuardianDto> {
    return this.http.get<GuardianDto>(`${this.apiUrl}/${id}`);
  }

  create(payload: GuardianPayload): Observable<GuardianDto> {
    return this.http.post<GuardianDto>(this.apiUrl, payload);
  }

  update(id: string, payload: GuardianPayload): Observable<GuardianDto> {
    return this.http.put<GuardianDto>(`${this.apiUrl}/${id}`, payload);
  }

  activate(id: string): Observable<GuardianDto> {
    return this.http.patch<GuardianDto>(`${this.apiUrl}/${id}/activate`, {});
  }

  deactivate(id: string): Observable<GuardianDto> {
    return this.http.patch<GuardianDto>(`${this.apiUrl}/${id}/deactivate`, {});
  }

  setStudents(id: string, students: GuardianStudentLink[]): Observable<GuardianDto> {
    return this.http.put<GuardianDto>(`${this.apiUrl}/${id}/students`, { students });
  }

  /** Sem senha: o responsável recebe um convite por email para criar a senha. */
  grantAccess(id: string, password?: string): Observable<GuardianDto> {
    return this.http.post<GuardianDto>(`${this.apiUrl}/${id}/access`, password ? { password } : {});
  }

  revokeAccess(id: string): Observable<GuardianDto> {
    return this.http.delete<GuardianDto>(`${this.apiUrl}/${id}/access`);
  }
}
