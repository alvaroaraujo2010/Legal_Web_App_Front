import { Routes } from '@angular/router';
import { adminAuthGuard } from './core/admin-auth.guard';
import { adminGuestGuard } from './core/admin-guest.guard';

export const routes: Routes = [
  {
    path: 'admin/login',
    canActivate: [adminGuestGuard],
    loadComponent: () =>
      import('./admin/login/admin-login.component').then((m) => m.AdminLoginComponent),
  },
  {
    path: 'admin',
    canActivate: [adminAuthGuard],
    loadComponent: () =>
      import('./admin/layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'resumen' },
      {
        path: 'resumen',
        loadComponent: () =>
          import('./admin/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'citas',
        loadComponent: () =>
          import('./admin/appointments/admin-appointments.component').then(
            (m) => m.AdminAppointmentsComponent,
          ),
      },
      {
        path: 'clientes',
        loadComponent: () =>
          import('./admin/crud/admin-crud.component').then((m) => m.AdminCrudComponent),
        data: {
          crud: {
            title: 'Clientes',
            description: 'Fichas de contacto, estado del caso y abogado asignado.',
            endpoint: '/admin/clients',
            columns: ['nombreCompleto', 'telefono', 'email', 'estado', 'abogadoAsignado'],
            fields: [
              { key: 'nombreCompleto', label: 'Nombre completo', required: true, minLength: 3, maxLength: 160 },
              { key: 'telefono', label: 'Telefono', type: 'tel', required: true, minLength: 6, maxLength: 32 },
              { key: 'email', label: 'Correo', type: 'email', maxLength: 160 },
              {
                key: 'estado',
                label: 'Estado',
                type: 'select',
                options: [
                  { value: 'consulta', label: 'Consulta' },
                  { value: 'en_tramite', label: 'En tramite' },
                  { value: 'cerrado', label: 'Cerrado' },
                ],
              },
              { key: 'abogadoAsignado', label: 'Abogado asignado', maxLength: 80 },
              { key: 'notas', label: 'Notas', type: 'textarea', maxLength: 3000 },
            ],
          },
        },
      },
      {
        path: 'agenda',
        loadComponent: () =>
          import('./admin/schedule/admin-schedule.component').then(
            (m) => m.AdminScheduleComponent,
          ),
      },
      {
        path: 'mensajes',
        loadComponent: () =>
          import('./admin/crud/admin-crud.component').then((m) => m.AdminCrudComponent),
        data: {
          crud: {
            title: 'Mensajes',
            description: 'Consultas generales y solicitudes que no son una cita formal.',
            endpoint: '/admin/messages',
            columns: ['nombreCompleto', 'email', 'asunto', 'estado'],
            fields: [
              { key: 'nombreCompleto', label: 'Nombre completo', required: true, minLength: 3, maxLength: 160 },
              { key: 'telefono', label: 'Telefono', type: 'tel', maxLength: 32 },
              { key: 'email', label: 'Correo', type: 'email', required: true, maxLength: 160 },
              { key: 'asunto', label: 'Asunto', required: true, minLength: 3, maxLength: 180 },
              { key: 'mensaje', label: 'Mensaje', type: 'textarea', required: true, minLength: 10, maxLength: 4000 },
              {
                key: 'estado',
                label: 'Estado',
                type: 'select',
                options: [
                  { value: 'nuevo', label: 'Nuevo' },
                  { value: 'leido', label: 'Leido' },
                  { value: 'respondido', label: 'Respondido' },
                ],
              },
              { key: 'notasInternas', label: 'Notas internas', type: 'textarea', maxLength: 2000 },
            ],
          },
        },
      },
      {
        path: 'ajustes',
        loadComponent: () =>
          import('./admin/crud/admin-crud.component').then((m) => m.AdminCrudComponent),
        data: {
          crud: {
            title: 'Ajustes',
            description: 'Configuracion operativa y textos editables para fases posteriores.',
            endpoint: '/admin/settings',
            columns: ['clave', 'titulo', 'valor', 'activo'],
            fields: [
              { key: 'clave', label: 'Clave', required: true, minLength: 3, maxLength: 120 },
              { key: 'titulo', label: 'Titulo', required: true, minLength: 3, maxLength: 160 },
              { key: 'valor', label: 'Valor', type: 'textarea', required: true, minLength: 1, maxLength: 4000 },
              { key: 'descripcion', label: 'Descripcion', type: 'textarea', maxLength: 1000 },
              { key: 'activo', label: 'Activo', type: 'checkbox' },
            ],
          },
        },
      },
      {
        path: 'cambiar-contrasena',
        loadComponent: () =>
          import('./admin/change-password/admin-change-password.component').then(
            (m) => m.AdminChangePasswordComponent,
          ),
      },
    ],
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./pages/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'mision-vision',
        loadComponent: () =>
          import('./pages/mission-vision/mission-vision.component').then(
            (m) => m.MissionVisionComponent,
          ),
      },
      {
        path: 'servicios',
        loadComponent: () =>
          import('./pages/services/services.component').then(
            (m) => m.ServicesComponent,
          ),
      },
      {
        path: 'contacto',
        loadComponent: () =>
          import('./pages/contact/contact.component').then((m) => m.ContactComponent),
      },
      {
        path: 'citas',
        loadComponent: () =>
          import('./pages/book/book.component').then((m) => m.BookComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
