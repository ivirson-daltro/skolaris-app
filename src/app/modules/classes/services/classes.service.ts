import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ClassDto } from '../dtos/class.dto';
import { CreateClassDto } from '../dtos/create-class-payload.dto';
import { ClassAssignmentDto, ClassAssignmentItem } from '../dtos/class-assignment.dto';

@Injectable({
  providedIn: 'root',
})
export class ClassesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  findAll(): Observable<ClassDto[]> {
    return this.http.get<ClassDto[]>(`${this.apiUrl}/classes`);
  }

  findById(id: string): Observable<ClassDto> {
    return this.http.get<ClassDto>(`${this.apiUrl}/classes/${id}`);
  }

  createClass(shift: CreateClassDto): Observable<ClassDto> {
    return this.http.post<ClassDto>(`${this.apiUrl}/classes`, shift);
  }

  updateClass(id: string, shift: CreateClassDto): Observable<ClassDto> {
    return this.http.put<ClassDto>(`${this.apiUrl}/classes/${id}`, shift);
  }

  deactivateClass(id: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/classes/${id}/deactivate`, {});
  }

  activateClass(id: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/classes/${id}/activate`, {});
  }

  /** Disciplinas da turma e o professor de cada uma. */
  getAssignments(classId: string): Observable<ClassAssignmentDto[]> {
    return this.http.get<ClassAssignmentDto[]>(`${this.apiUrl}/classes/${classId}/assignments`);
  }

  /** Substitui a lista inteira de disciplinas da turma. */
  setAssignments(
    classId: string,
    assignments: ClassAssignmentItem[],
  ): Observable<ClassAssignmentDto[]> {
    return this.http.put<ClassAssignmentDto[]>(`${this.apiUrl}/classes/${classId}/assignments`, {
      assignments,
    });
  }
}
