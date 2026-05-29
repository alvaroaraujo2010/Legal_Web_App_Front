import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminAppointmentsService } from '../../core/admin-appointments.service';
import { AdminCrudService, CrudRecord } from '../../core/admin-crud.service';
import type { Appointment } from '../../core/appointments.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
})
export class AdminDashboardComponent implements OnInit {
  private readonly appointmentsApi = inject(AdminAppointmentsService);
  private readonly crud = inject(AdminCrudService);

  readonly appointments = signal<Appointment[]>([]);
  readonly clients = signal<CrudRecord[]>([]);
  readonly schedule = signal<CrudRecord[]>([]);
  readonly messages = signal<CrudRecord[]>([]);
  readonly loadError = signal<string | null>(null);

  readonly currentMonthAppointments = computed(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    return this.appointments().filter((item) => {
      const date = new Date(item.createdAt);
      return date.getMonth() === month && date.getFullYear() === year;
    }).length;
  });

  readonly pendingAppointments = computed(
    () => this.appointments().filter((item) => item.estado === 'pendiente').length,
  );

  readonly confirmedAppointments = computed(
    () => this.appointments().filter((item) => item.estado === 'confirmada').length,
  );

  readonly newMessages = computed(
    () => this.messages().filter((item) => item['estado'] === 'nuevo').length,
  );

  readonly nextAppointments = computed(() =>
    [...this.appointments()]
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 5),
  );

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loadError.set(null);
    forkJoin({
      appointments: this.appointmentsApi.list(),
      clients: this.crud.list('/admin/clients'),
      schedule: this.crud.list('/admin/schedule'),
      messages: this.crud.list('/admin/messages'),
    }).subscribe({
      next: ({ appointments, clients, schedule, messages }) => {
        this.appointments.set(appointments);
        this.clients.set(clients);
        this.schedule.set(schedule);
        this.messages.set(messages);
      },
      error: () => {
        this.loadError.set('No se pudo cargar el resumen. Revise sesion, API y base de datos.');
      },
    });
  }
}
