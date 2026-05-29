import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminCrudService, CrudRecord } from '../../core/admin-crud.service';

type ScheduleStatus = 'disponible' | 'reservado' | 'bloqueado';

interface ScheduleForm {
  titulo: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  estado: ScheduleStatus;
  responsable: string;
  notas: string;
}

@Component({
  selector: 'app-admin-schedule',
  imports: [FormsModule],
  templateUrl: './admin-schedule.component.html',
  styleUrl: './admin-schedule.component.scss',
})
export class AdminScheduleComponent implements OnInit {
  private readonly api = inject(AdminCrudService);

  readonly rows = signal<CrudRecord[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitted = signal(false);
  readonly weekStart = signal(this.startOfWeek(new Date()));
  readonly form = signal<ScheduleForm>(this.emptyForm());

  readonly days = computed(() =>
    Array.from({ length: 7 }, (_, index) => {
      const date = new Date(this.weekStart());
      date.setDate(date.getDate() + index);
      return {
        date,
        value: this.toDateValue(date),
        label: date.toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: '2-digit' }),
      };
    }),
  );

  readonly visibleRows = computed(() => {
    const allowed = new Set(this.days().map((day) => day.value));
    return this.rows()
      .filter((row) => allowed.has(String(row['fecha'])))
      .sort((a, b) =>
        `${a['fecha']} ${a['horaInicio']}`.localeCompare(`${b['fecha']} ${b['horaInicio']}`),
      );
  });

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loadError.set(null);
    this.api.list('/admin/schedule').subscribe({
      next: (rows) => this.rows.set(rows),
      error: () => this.loadError.set('No se pudo cargar la agenda.'),
    });
  }

  rowsForDay(day: string): CrudRecord[] {
    return this.visibleRows().filter((row) => row['fecha'] === day);
  }

  setField<K extends keyof ScheduleForm>(key: K, value: ScheduleForm[K]): void {
    this.form.update((current) => ({ ...current, [key]: value }));
  }

  save(): void {
    this.submitted.set(true);
    const validationError = this.formError();
    if (validationError) {
      this.loadError.set(validationError);
      return;
    }

    this.loadError.set(null);
    this.saving.set(true);
    const body = { ...this.form() };
    const request = this.editingId()
      ? this.api.update('/admin/schedule', this.editingId() as string, body)
      : this.api.create('/admin/schedule', body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.startCreate();
        this.refresh();
      },
      error: (err) => {
        this.saving.set(false);
        this.loadError.set(
          err?.error?.message || 'No se pudo guardar. Verifique que no exista doble reserva.',
        );
      },
    });
  }

  startEdit(row: CrudRecord): void {
    this.editingId.set(row.id);
    this.submitted.set(false);
    this.form.set({
      titulo: String(row['titulo'] ?? ''),
      fecha: String(row['fecha'] ?? ''),
      horaInicio: String(row['horaInicio'] ?? ''),
      horaFin: String(row['horaFin'] ?? ''),
      estado: String(row['estado'] ?? 'disponible') as ScheduleStatus,
      responsable: String(row['responsable'] ?? ''),
      notas: String(row['notas'] ?? ''),
    });
  }

  startCreate(): void {
    this.editingId.set(null);
    this.submitted.set(false);
    this.form.set(this.emptyForm());
  }

  fieldError(key: keyof ScheduleForm): string | null {
    const value = String(this.form()[key] ?? '').trim();
    if (['titulo', 'fecha', 'horaInicio', 'horaFin'].includes(key) && !value) {
      return 'Campo obligatorio.';
    }
    if (key === 'titulo' && value && value.length < 3) {
      return 'Debe tener al menos 3 caracteres.';
    }
    if (key === 'titulo' && value.length > 160) {
      return 'No puede superar 160 caracteres.';
    }
    if (key === 'responsable' && value.length > 80) {
      return 'No puede superar 80 caracteres.';
    }
    if (key === 'notas' && value.length > 2000) {
      return 'No puede superar 2000 caracteres.';
    }
    return null;
  }

  showFieldError(key: keyof ScheduleForm): boolean {
    return this.submitted() && !!this.fieldError(key);
  }

  formError(): string | null {
    const fields: (keyof ScheduleForm)[] = [
      'titulo',
      'fecha',
      'horaInicio',
      'horaFin',
      'responsable',
      'notas',
    ];
    for (const field of fields) {
      const error = this.fieldError(field);
      if (error) return 'Revise los campos marcados antes de guardar.';
    }
    if (this.form().horaInicio >= this.form().horaFin) {
      return 'La hora de inicio debe ser menor que la hora de fin.';
    }
    return null;
  }

  remove(row: CrudRecord): void {
    if (!window.confirm('Desea eliminar este bloque?')) return;
    this.api.remove('/admin/schedule', row.id).subscribe({
      next: () => this.refresh(),
      error: () => this.loadError.set('No se pudo eliminar el bloque.'),
    });
  }

  moveWeek(delta: number): void {
    const next = new Date(this.weekStart());
    next.setDate(next.getDate() + delta * 7);
    this.weekStart.set(next);
  }

  private emptyForm(): ScheduleForm {
    return {
      titulo: '',
      fecha: this.toDateValue(new Date()),
      horaInicio: '09:00',
      horaFin: '10:00',
      estado: 'disponible',
      responsable: '',
      notas: '',
    };
  }

  private startOfWeek(date: Date): Date {
    const result = new Date(date);
    const day = result.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    result.setDate(result.getDate() + diff);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  private toDateValue(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
