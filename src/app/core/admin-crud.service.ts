import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type CrudRecord = Record<string, unknown> & { id: string };

@Injectable({ providedIn: 'root' })
export class AdminCrudService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  list<T extends CrudRecord>(endpoint: string): Observable<T[]> {
    return this.http.get<T[]>(`${this.base}${endpoint}`);
  }

  create<T extends CrudRecord>(endpoint: string, body: Record<string, unknown>): Observable<T> {
    return this.http.post<T>(`${this.base}${endpoint}`, body);
  }

  update<T extends CrudRecord>(
    endpoint: string,
    id: string,
    body: Record<string, unknown>,
  ): Observable<T> {
    return this.http.patch<T>(`${this.base}${endpoint}/${id}`, body);
  }

  remove(endpoint: string, id: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${this.base}${endpoint}/${id}`);
  }
}
