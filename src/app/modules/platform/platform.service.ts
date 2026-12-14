import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PlatformSchool {
  id: string;
  name: string;
  primaryColor: string;
  plan: string;
  subscriptionStatus: string;
  trialEndsAt: string | null;
  active: boolean;
  createdAt: string;
  studentsCount: number;
  usersCount: number;
  admins: { name: string; email: string; active: boolean }[];
}

/** pending, accepted, revoked ou expired (pendente com validade passada). */
export type InvitationState = 'pending' | 'accepted' | 'revoked' | 'expired';

export interface Invitation {
  id: string;
  email: string;
  schoolName: string;
  contactName: string;
  state: InvitationState;
  expiresAt: string;
  acceptedAt: string | null;
  schoolId: string | null;
  emailSentAt: string | null;
  createdAt: string;
}

/** Devolvido ao criar ou gerar novo link: o link só aparece nessa hora. */
export interface InvitationWithLink extends Invitation {
  link: string;
  emailSent: boolean;
}

export interface CreateInvitationPayload {
  email: string;
  schoolName: string;
  contactName: string;
  expiresInDays?: number;
}

@Injectable({ providedIn: 'root' })
export class PlatformService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/platform`;

  // Escolas
  findSchools(): Observable<PlatformSchool[]> {
    return this.http.get<PlatformSchool[]>(`${this.apiUrl}/schools`);
  }

  findSchool(id: string): Observable<PlatformSchool> {
    return this.http.get<PlatformSchool>(`${this.apiUrl}/schools/${id}`);
  }

  updateSchool(
    id: string,
    changes: { name?: string; primaryColor?: string; active?: boolean },
  ): Observable<PlatformSchool> {
    return this.http.patch<PlatformSchool>(`${this.apiUrl}/schools/${id}`, changes);
  }

  // Convites
  findInvitations(): Observable<Invitation[]> {
    return this.http.get<Invitation[]>(`${this.apiUrl}/invitations`);
  }

  createInvitation(payload: CreateInvitationPayload): Observable<InvitationWithLink> {
    return this.http.post<InvitationWithLink>(`${this.apiUrl}/invitations`, payload);
  }

  reissueInvitation(id: string): Observable<InvitationWithLink> {
    return this.http.post<InvitationWithLink>(`${this.apiUrl}/invitations/${id}/reissue`, {});
  }

  revokeInvitation(id: string): Observable<Invitation> {
    return this.http.post<Invitation>(`${this.apiUrl}/invitations/${id}/revoke`, {});
  }
}
