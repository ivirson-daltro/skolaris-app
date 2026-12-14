import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { statusParams } from '../../../common/dtos/status-filter';
import {
  StudentDto,
  StudentFilters,
  StudentGuardianLink,
  StudentPayload,
} from '../dtos/student.dto';

@Injectable({
  providedIn: 'root',
})
export class StudentsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/students`;

  findAll(filters: StudentFilters = {}): Observable<StudentDto[]> {
    const params: Record<string, string> = statusParams(filters.status);
    if (filters.classId) params['classId'] = filters.classId;
    if (filters.search?.trim()) params['search'] = filters.search.trim();
    return this.http.get<StudentDto[]>(this.apiUrl, { params });
  }

  findById(id: string): Observable<StudentDto> {
    return this.http.get<StudentDto>(`${this.apiUrl}/${id}`);
  }

  create(payload: StudentPayload): Observable<StudentDto> {
    return this.http.post<StudentDto>(this.apiUrl, payload);
  }

  update(id: string, payload: StudentPayload): Observable<StudentDto> {
    return this.http.put<StudentDto>(`${this.apiUrl}/${id}`, payload);
  }

  activate(id: string): Observable<StudentDto> {
    return this.http.patch<StudentDto>(`${this.apiUrl}/${id}/activate`, {});
  }

  deactivate(id: string): Observable<StudentDto> {
    return this.http.patch<StudentDto>(`${this.apiUrl}/${id}/deactivate`, {});
  }

  setGuardians(id: string, guardians: StudentGuardianLink[]): Observable<StudentDto> {
    return this.http.put<StudentDto>(`${this.apiUrl}/${id}/guardians`, { guardians });
  }
}
