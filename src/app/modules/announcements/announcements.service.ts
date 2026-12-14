import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AnnouncementDetail,
  AnnouncementListItem,
  AnnouncementPayload,
  AnnouncementStatus,
  AudiencePayload,
  InboxItem,
  Recipient,
  SentRecipient,
} from './announcement.dto';

@Injectable({
  providedIn: 'root',
})
export class AnnouncementsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/announcements`;

  // Recebidos
  inbox(): Observable<InboxItem[]> {
    return this.http.get<InboxItem[]>(`${this.apiUrl}/inbox`);
  }

  markRead(id: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/inbox/${id}/read`, {});
  }

  // Gestão
  list(filters: { status?: AnnouncementStatus | 'all'; search?: string }) {
    const params: Record<string, string> = {};
    if (filters.status && filters.status !== 'all') params['status'] = filters.status;
    if (filters.search?.trim()) params['search'] = filters.search.trim();
    return this.http.get<AnnouncementListItem[]>(this.apiUrl, { params });
  }

  get(id: string): Observable<AnnouncementDetail> {
    return this.http.get<AnnouncementDetail>(`${this.apiUrl}/${id}`);
  }

  create(payload: AnnouncementPayload): Observable<AnnouncementDetail> {
    return this.http.post<AnnouncementDetail>(this.apiUrl, payload);
  }

  update(id: string, payload: AnnouncementPayload): Observable<AnnouncementDetail> {
    return this.http.put<AnnouncementDetail>(`${this.apiUrl}/${id}`, payload);
  }

  remove(id: string): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  send(id: string): Observable<AnnouncementDetail> {
    return this.http.post<AnnouncementDetail>(`${this.apiUrl}/${id}/send`, {});
  }

  guardianOptions(): Observable<Recipient[]> {
    return this.http.get<Recipient[]>(`${this.apiUrl}/guardian-options`);
  }

  preview(payload: AudiencePayload): Observable<Recipient[]> {
    return this.http.post<Recipient[]>(`${this.apiUrl}/recipients-preview`, payload);
  }

  recipients(id: string): Observable<SentRecipient[]> {
    return this.http.get<SentRecipient[]>(`${this.apiUrl}/${id}/recipients`);
  }

  markWhatsapp(id: string, guardianId: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/${id}/recipients/${guardianId}/whatsapp`, {});
  }
}
