import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  BatchPayload,
  BatchResult,
  PayPayload,
  TuitionDto,
  TuitionFilters,
  TuitionListDto,
  TuitionPayload,
} from './tuition.dto';

@Injectable({
  providedIn: 'root',
})
export class TuitionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/tuition`;

  findAll(filters: TuitionFilters = {}): Observable<TuitionListDto> {
    const params: Record<string, string> = {};
    if (filters.status) params['status'] = filters.status;
    if (filters.month) params['month'] = filters.month;
    else if (filters.year) params['year'] = String(filters.year);
    if (filters.classId) params['classId'] = filters.classId;
    if (filters.search?.trim()) params['search'] = filters.search.trim();
    return this.http.get<TuitionListDto>(this.apiUrl, { params });
  }

  create(payload: TuitionPayload): Observable<TuitionDto> {
    return this.http.post<TuitionDto>(this.apiUrl, payload);
  }

  update(id: string, payload: TuitionPayload): Observable<TuitionDto> {
    return this.http.put<TuitionDto>(`${this.apiUrl}/${id}`, payload);
  }

  batch(payload: BatchPayload): Observable<BatchResult> {
    return this.http.post<BatchResult>(`${this.apiUrl}/batch`, payload);
  }

  pay(id: string, payload: PayPayload): Observable<TuitionDto> {
    return this.http.post<TuitionDto>(`${this.apiUrl}/${id}/pay`, payload);
  }

  undoPayment(id: string): Observable<TuitionDto> {
    return this.http.post<TuitionDto>(`${this.apiUrl}/${id}/undo-payment`, {});
  }

  cancel(id: string, reason?: string | null): Observable<TuitionDto> {
    return this.http.post<TuitionDto>(`${this.apiUrl}/${id}/cancel`, { reason });
  }

  reactivate(id: string): Observable<TuitionDto> {
    return this.http.post<TuitionDto>(`${this.apiUrl}/${id}/reactivate`, {});
  }
}
