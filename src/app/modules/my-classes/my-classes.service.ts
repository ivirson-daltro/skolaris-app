import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MyClassesDto } from './my-class.dto';

@Injectable({
  providedIn: 'root',
})
export class MyClassesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/my-classes`;

  /** Turmas do professor logado. */
  findMine(): Observable<MyClassesDto> {
    return this.http.get<MyClassesDto>(this.apiUrl);
  }
}
