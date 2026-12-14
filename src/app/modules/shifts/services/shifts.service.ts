import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { ShiftDto } from '../dtos/shift.dto';
import { Observable } from 'rxjs';
import { CreateShiftDto } from '../dtos/create-shift.dto';

@Injectable({
  providedIn: 'root',
})
export class ShiftsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  findAll(): Observable<ShiftDto[]> {
    return this.http.get<ShiftDto[]>(`${this.apiUrl}/shifts`);
  }

  findAllActive(): Observable<ShiftDto[]> {
    return this.http.get<ShiftDto[]>(`${this.apiUrl}/shifts/active`);
  }

  findById(id: string): Observable<ShiftDto> {
    return this.http.get<ShiftDto>(`${this.apiUrl}/shifts/${id}`);
  }

  createShift(shift: CreateShiftDto): Observable<ShiftDto> {
    return this.http.post<ShiftDto>(`${this.apiUrl}/shifts`, shift);
  }

  updateShift(id: string, shift: CreateShiftDto): Observable<ShiftDto> {
    return this.http.put<ShiftDto>(`${this.apiUrl}/shifts/${id}`, shift);
  }

  deactivateShift(id: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/shifts/${id}/deactivate`, {});
  }

  activateShift(id: string): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/shifts/${id}/activate`, {});
  }
}
