import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  CreateUserPayload,
  RemoveUserResult,
  RoleOption,
  SchoolUserDto,
  UpdateUserPayload,
} from '../dtos/user.dto';

@Injectable({
  providedIn: 'root',
})
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  findAll(): Observable<SchoolUserDto[]> {
    return this.http.get<SchoolUserDto[]>(`${this.apiUrl}/users`);
  }

  findById(id: string): Observable<SchoolUserDto> {
    return this.http.get<SchoolUserDto>(`${this.apiUrl}/users/${id}`);
  }

  /** Papéis que esta tela pode dar (administrador e financeiro). */
  assignableRoles(): Observable<RoleOption[]> {
    return this.http.get<RoleOption[]>(`${this.apiUrl}/roles`);
  }

  create(payload: CreateUserPayload): Observable<SchoolUserDto> {
    return this.http.post<SchoolUserDto>(`${this.apiUrl}/users`, payload);
  }

  update(id: string, payload: UpdateUserPayload): Observable<SchoolUserDto> {
    return this.http.put<SchoolUserDto>(`${this.apiUrl}/users/${id}`, payload);
  }

  /** Tira o acesso à escola. A conta continua existindo. */
  removeFromSchool(id: string): Observable<RemoveUserResult> {
    return this.http.delete<RemoveUserResult>(`${this.apiUrl}/users/${id}`);
  }
}
