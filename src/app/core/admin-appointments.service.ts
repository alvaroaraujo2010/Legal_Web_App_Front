import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Appointment, AppointmentArea } from './appointments.service';

export type AppointmentEstado = 'pendiente' | 'confirmada' | 'cancelada';

export interface AppointmentFilters {
  search?: string;
  estado?: AppointmentEstado | '';
  area?: AppointmentArea | '';
  fechaDesde?: string;
  fechaHasta?: string;
}

export interface UpdateAppointmentAdminPayload {
  estado?: AppointmentEstado;
  area?: AppointmentArea;
  notasInternas?: string;
  clientId?: string;
}

@Injectable({ providedIn: 'root' })
export class AdminAppointmentsService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  list(filters: AppointmentFilters = {}): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.base}/admin/appointments`, {
      params: this.toParams(filters),
    });
  }

  update(id: string, body: UpdateAppointmentAdminPayload): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.base}/admin/appointments/${id}`, body);
  }

  exportCsv(filters: AppointmentFilters = {}): Observable<Blob> {
    return this.http.get(`${this.base}/admin/appointments/export.csv`, {
      params: this.toParams(filters),
      responseType: 'blob',
    });
  }

  private toParams(filters: AppointmentFilters): Record<string, string> {
    return Object.fromEntries(
      Object.entries(filters)
        .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
        .map(([key, value]) => [key, String(value).trim()]),
    );
  }
}
