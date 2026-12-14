import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EventDto, EventPayload } from './event.dto';

@Injectable({
  providedIn: 'root',
})
export class EventsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/events`;

  list(from: string, to: string, classId?: string | null): Observable<EventDto[]> {
    const params: Record<string, string> = { from, to };
    if (classId) params['classId'] = classId;
    return this.http.get<EventDto[]>(this.apiUrl, { params });
  }

  create(payload: EventPayload): Observable<EventDto> {
    return this.http.post<EventDto>(this.apiUrl, payload);
  }

  update(id: string, payload: EventPayload): Observable<EventDto> {
    return this.http.put<EventDto>(`${this.apiUrl}/${id}`, payload);
  }

  remove(id: string): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}
