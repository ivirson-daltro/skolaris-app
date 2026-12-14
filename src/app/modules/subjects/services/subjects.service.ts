import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SubjectDto, SubjectPayload } from '../dtos/subject.dto';

@Injectable({
  providedIn: 'root',
})
export class SubjectsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/subjects`;

  findAll(): Observable<SubjectDto[]> {
    return this.http.get<SubjectDto[]>(this.apiUrl);
  }

  findById(id: string): Observable<SubjectDto> {
    return this.http.get<SubjectDto>(`${this.apiUrl}/${id}`);
  }

  create(payload: SubjectPayload): Observable<SubjectDto> {
    return this.http.post<SubjectDto>(this.apiUrl, payload);
  }

  update(id: string, payload: SubjectPayload): Observable<SubjectDto> {
    return this.http.put<SubjectDto>(`${this.apiUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
