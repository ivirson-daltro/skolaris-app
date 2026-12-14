import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PayPayload } from '../../common/constants/bills';
import {
  BillFilters,
  BillList,
  CashEntryDto,
  CashEntryPayload,
  CashFlowDto,
  CashFlowFilters,
  ContractDto,
  ContractPayload,
  FinanceReportDto,
  GenerateResult,
  PayableDto,
  PayablePayload,
  TeacherFinanceDto,
  TeacherPaymentDto,
  TeacherPaymentPayload,
} from './finance.dto';

/** Parâmetros de filtro sem os vazios. */
function params(filters: object): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== null && value !== undefined && String(value).trim() !== '') {
      result[key] = String(value).trim();
    }
  }
  return result;
}

/** Bill filters: com mês, o ano não vai. */
function billParams(filters: BillFilters): Record<string, string> {
  return params({ ...filters, year: filters.month ? null : filters.year });
}

@Injectable({
  providedIn: 'root',
})
export class FinanceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/finance`;

  // Fluxo de caixa
  cashFlow(filters: CashFlowFilters): Observable<CashFlowDto> {
    return this.http.get<CashFlowDto>(`${this.apiUrl}/cash-flow`, { params: params(filters) });
  }

  createEntry(payload: CashEntryPayload): Observable<CashEntryDto> {
    return this.http.post<CashEntryDto>(`${this.apiUrl}/cash-flow`, payload);
  }

  updateEntry(id: string, payload: CashEntryPayload): Observable<CashEntryDto> {
    return this.http.put<CashEntryDto>(`${this.apiUrl}/cash-flow/${id}`, payload);
  }

  removeEntry(id: string): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/cash-flow/${id}`);
  }

  report(year: number): Observable<FinanceReportDto> {
    return this.http.get<FinanceReportDto>(`${this.apiUrl}/report`, {
      params: { year: String(year) },
    });
  }

  // Contas a pagar
  payables(filters: BillFilters): Observable<BillList<PayableDto>> {
    return this.http.get<BillList<PayableDto>>(`${this.apiUrl}/payables`, {
      params: billParams(filters),
    });
  }

  createPayable(payload: PayablePayload): Observable<PayableDto> {
    return this.http.post<PayableDto>(`${this.apiUrl}/payables`, payload);
  }

  updatePayable(id: string, payload: PayablePayload): Observable<PayableDto> {
    return this.http.put<PayableDto>(`${this.apiUrl}/payables/${id}`, payload);
  }

  payPayable(id: string, payload: PayPayload): Observable<PayableDto> {
    return this.http.post<PayableDto>(`${this.apiUrl}/payables/${id}/pay`, payload);
  }

  payableAction(id: string, action: 'undo-payment' | 'cancel' | 'reactivate') {
    return this.http.post<PayableDto>(`${this.apiUrl}/payables/${id}/${action}`, {});
  }

  // Professores
  teachers(): Observable<TeacherFinanceDto[]> {
    return this.http.get<TeacherFinanceDto[]>(`${this.apiUrl}/teachers`);
  }

  contracts(teacherId: string): Observable<ContractDto[]> {
    return this.http.get<ContractDto[]>(`${this.apiUrl}/teachers/${teacherId}/contracts`);
  }

  createContract(payload: ContractPayload): Observable<ContractDto> {
    return this.http.post<ContractDto>(`${this.apiUrl}/teachers/contracts`, payload);
  }

  updateContract(id: string, payload: ContractPayload): Observable<ContractDto> {
    return this.http.put<ContractDto>(`${this.apiUrl}/teachers/contracts/${id}`, payload);
  }

  endContract(id: string, endDate: string): Observable<ContractDto> {
    return this.http.post<ContractDto>(`${this.apiUrl}/teachers/contracts/${id}/end`, {
      endDate,
    });
  }

  teacherPayments(filters: BillFilters): Observable<BillList<TeacherPaymentDto>> {
    return this.http.get<BillList<TeacherPaymentDto>>(`${this.apiUrl}/teachers/payments`, {
      params: billParams(filters),
    });
  }

  createTeacherPayment(payload: TeacherPaymentPayload): Observable<TeacherPaymentDto> {
    return this.http.post<TeacherPaymentDto>(`${this.apiUrl}/teachers/payments`, payload);
  }

  updateTeacherPayment(id: string, payload: TeacherPaymentPayload) {
    return this.http.put<TeacherPaymentDto>(`${this.apiUrl}/teachers/payments/${id}`, payload);
  }

  generateTeacherPayments(month: string, preview: boolean): Observable<GenerateResult> {
    return this.http.post<GenerateResult>(`${this.apiUrl}/teachers/payments/generate`, {
      month,
      preview,
    });
  }

  payTeacher(id: string, payload: PayPayload): Observable<TeacherPaymentDto> {
    return this.http.post<TeacherPaymentDto>(`${this.apiUrl}/teachers/payments/${id}/pay`, payload);
  }

  teacherPaymentAction(id: string, action: 'undo-payment' | 'cancel' | 'reactivate') {
    return this.http.post<TeacherPaymentDto>(
      `${this.apiUrl}/teachers/payments/${id}/${action}`,
      {},
    );
  }
}
