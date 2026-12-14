import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { TeacherDto, TeacherPayload } from '../dtos/teacher.dto';

@Injectable({
  providedIn: 'root',
})
export class TeachersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/teachers`;

  /** Por padrão traz também os inativos, para poder reativá-los. */
  findAll(options: { onlyActive?: boolean } = {}): Observable<TeacherDto[]> {
    const params: Record<string, string> = options.onlyActive
      ? { active: 'true' }
      : { includeInactive: 'true' };
    return this.http.get<TeacherDto[]>(this.apiUrl, { params });
  }

  findById(id: string): Observable<TeacherDto> {
    return this.http.get<TeacherDto>(`${this.apiUrl}/${id}`);
  }

  create(payload: TeacherPayload): Observable<TeacherDto> {
    return this.http.post<TeacherDto>(this.apiUrl, payload);
  }

  update(id: string, payload: TeacherPayload): Observable<TeacherDto> {
    return this.http.put<TeacherDto>(`${this.apiUrl}/${id}`, payload);
  }

  activate(id: string): Observable<TeacherDto> {
    return this.http.patch<TeacherDto>(`${this.apiUrl}/${id}/activate`, {});
  }

  deactivate(id: string): Observable<TeacherDto> {
    return this.http.patch<TeacherDto>(`${this.apiUrl}/${id}/deactivate`, {});
  }

  /** Sem senha: o professor recebe um convite por email para criar a senha. */
  grantAccess(id: string, password?: string): Observable<TeacherDto> {
    return this.http.post<TeacherDto>(`${this.apiUrl}/${id}/access`, password ? { password } : {});
  }

  revokeAccess(id: string): Observable<TeacherDto> {
    return this.http.delete<TeacherDto>(`${this.apiUrl}/${id}/access`);
  }
}
