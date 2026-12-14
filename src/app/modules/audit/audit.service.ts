import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE';

/** Uma alteração registrada pelo trigger de auditoria. */
export interface AuditEntry {
  id: string;
  tableName: string;
  recordId: string | null;
  recordLabel: string | null;
  action: AuditAction;
  /** Inclusão: nulo. Alteração: só os campos que mudaram. */
  oldData: Record<string, unknown> | null;
  /** Exclusão: nulo. Alteração: só os campos que mudaram. */
  newData: Record<string, unknown> | null;
  changedBy: string | null;
  changedByName: string | null;
  changedByEmail: string | null;
  changedAt: string;
  /** app: pelo sistema. database: direto no banco. */
  source: 'app' | 'database';
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuditFilters {
  tableName?: string | null;
  recordId?: string | null;
  changedBy?: string | null;
  action?: AuditAction | null;
  /** AAAA-MM-DD */
  from?: string | null;
  /** AAAA-MM-DD */
  to?: string | null;
  search?: string | null;
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/audit`;

  findAll(filters: AuditFilters): Observable<AuditPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<AuditPage>(this.apiUrl, { params });
  }
}
