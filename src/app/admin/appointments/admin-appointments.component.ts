import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AdminAppointmentsService,
  AppointmentEstado,
  AppointmentFilters,
} from '../../core/admin-appointments.service';
import type { Appointment, AppointmentArea } from '../../core/appointments.service';
import { AdminCrudService, CrudRecord } from '../../core/admin-crud.service';

@Component({
  selector: 'app-admin-appointments',
  imports: [DatePipe],
  templateUrl: './admin-appointments.component.html',
  styleUrl: './admin-appointments.component.scss',
})
export class AdminAppointmentsComponent implements OnInit {
  private readonly api = inject(AdminAppointmentsService);
  private readonly crud = inject(AdminCrudService);

  readonly rows = signal<Appointment[]>([]);
  readonly loadError = signal<string | null>(null);
  readonly savingId = signal<string | null>(null);
  readonly exporting = signal(false);
  readonly clients = signal<CrudRecord[]>([]);
  readonly filters = signal<AppointmentFilters>({
    search: '',
    estado: '',
    area: '',
    fechaDesde: '',
    fechaHasta: '',
  });

  readonly areas: { value: AppointmentArea | ''; label: string }[] = [
    { value: '', label: 'Todas' },
    { value: 'civil', label: 'Civil' },
    { value: 'laboral', label: 'Laboral' },
    { value: 'familia', label: 'Familia' },
    { value: 'comercial', label: 'Comercial' },
    { value: 'administrativo', label: 'Administrativo' },
    { value: 'otro', label: 'Otro' },
  ];

  ngOnInit(): void {
    this.refresh();
    this.loadClients();
  }

  refresh(): void {
    this.loadError.set(null);
    const { fechaDesde, fechaHasta } = this.filters();
    if (fechaDesde && fechaHasta) {
      if (fechaDesde > fechaHasta) {
        this.loadError.set('La fecha desde no puede ser mayor que la fecha hasta.');
        return;
      }
    }
    this.api.list(this.filters()).subscribe({
      next: (list) => this.rows.set(list),
      error: () => this.loadError.set('No se pudo cargar el listado. Revise sesion y API.'),
    });
  }

  loadClients(): void {
    this.crud.list('/admin/clients').subscribe({
      next: (clients) => this.clients.set(clients),
      error: () => this.loadError.set('No se pudo cargar la lista de clientes.'),
    });
  }

  onFilterChange(key: keyof AppointmentFilters, ev: Event): void {
    const value = (ev.target as HTMLInputElement | HTMLSelectElement).value;
    this.filters.update((current) => ({ ...current, [key]: value }));
  }

  clearFilters(): void {
    this.filters.set({
      search: '',
      estado: '',
      area: '',
      fechaDesde: '',
      fechaHasta: '',
    });
    this.refresh();
  }

  onEstadoChange(row: Appointment, ev: Event): void {
    const select = ev.target as HTMLSelectElement;
    const estado = select.value as AppointmentEstado;
    if (estado === row.estado) return;
    this.savingId.set(row.id);
    this.api.update(row.id, { estado }).subscribe({
      next: (updated) => {
        this.savingId.set(null);
        this.replaceRow(updated);
      },
      error: () => {
        this.savingId.set(null);
        select.value = row.estado;
        this.loadError.set('No se pudo actualizar el estado.');
      },
    });
  }

  onAreaChange(row: Appointment, ev: Event): void {
    const select = ev.target as HTMLSelectElement;
    const area = select.value as AppointmentArea;
    if (area === row.area) return;
    this.savingId.set(row.id);
    this.api.update(row.id, { area }).subscribe({
      next: (updated) => {
        this.savingId.set(null);
        this.replaceRow(updated);
      },
      error: () => {
        this.savingId.set(null);
        select.value = row.area;
        this.loadError.set('No se pudo actualizar el area.');
      },
    });
  }

  onNotasBlur(row: Appointment, ev: Event): void {
    const textarea = ev.target as HTMLTextAreaElement;
    const notasInternas = textarea.value.trim();
    if (notasInternas === (row.notasInternas ?? '')) return;
    if (notasInternas.length > 2000) {
      textarea.value = row.notasInternas ?? '';
      this.loadError.set('Las notas internas no pueden superar 2000 caracteres.');
      return;
    }
    this.savingId.set(row.id);
    this.api.update(row.id, { notasInternas }).subscribe({
      next: (updated) => {
        this.savingId.set(null);
        this.replaceRow(updated);
      },
      error: () => {
        this.savingId.set(null);
        textarea.value = row.notasInternas ?? '';
        this.loadError.set('No se pudieron guardar las notas.');
      },
    });
  }

  onClientChange(row: Appointment, ev: Event): void {
    const select = ev.target as HTMLSelectElement;
    const clientId = select.value;
    if (clientId === (row.clientId ?? '')) return;
    this.savingId.set(row.id);
    this.api.update(row.id, { clientId }).subscribe({
      next: (updated) => {
        this.savingId.set(null);
        this.replaceRow(updated);
      },
      error: () => {
        this.savingId.set(null);
        select.value = row.clientId ?? '';
        this.loadError.set('No se pudo vincular el cliente.');
      },
    });
  }

  exportCsv(): void {
    this.exporting.set(true);
    this.api.exportCsv(this.filters()).subscribe({
      next: (blob) => {
        this.exporting.set(false);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `citas-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.exporting.set(false);
        this.loadError.set('No se pudo exportar el CSV.');
      },
    });
  }

  private replaceRow(updated: Appointment): void {
    this.rows.update((list) =>
      list.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)),
    );
  }
}
