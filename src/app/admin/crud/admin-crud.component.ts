import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminCrudService, CrudRecord } from '../../core/admin-crud.service';

export interface CrudField {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'date' | 'time' | 'textarea' | 'select' | 'checkbox';
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  options?: { value: string; label: string }[];
}

interface CrudConfig {
  title: string;
  description: string;
  endpoint: string;
  fields: CrudField[];
  columns: string[];
}

@Component({
  selector: 'app-admin-crud',
  imports: [DatePipe, FormsModule],
  templateUrl: './admin-crud.component.html',
  styleUrl: './admin-crud.component.scss',
})
export class AdminCrudComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminCrudService);

  readonly rows = signal<CrudRecord[]>([]);
  readonly editingId = signal<string | null>(null);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly form = signal<Record<string, unknown>>({});
  readonly submitted = signal(false);

  readonly config = computed<CrudConfig>(() => this.route.snapshot.data['crud'] as CrudConfig);

  ngOnInit(): void {
    this.resetForm();
    this.refresh();
  }

  refresh(): void {
    this.loadError.set(null);
    this.api.list(this.config().endpoint).subscribe({
      next: (rows) => this.rows.set(rows),
      error: () => this.loadError.set('No se pudo cargar la informacion. Revise sesion y API.'),
    });
  }

  setValue(key: string, value: unknown): void {
    this.form.update((current) => ({ ...current, [key]: value }));
  }

  startCreate(): void {
    this.editingId.set(null);
    this.submitted.set(false);
    this.resetForm();
  }

  startEdit(row: CrudRecord): void {
    this.editingId.set(row.id);
    this.submitted.set(false);
    const next: Record<string, unknown> = {};
    for (const field of this.config().fields) {
      next[field.key] = row[field.key] ?? this.defaultValue(field);
    }
    this.form.set(next);
  }

  save(): void {
    const body = this.normalizedBody();
    this.submitted.set(true);
    if (!this.isValid()) {
      this.loadError.set('Revise los campos marcados antes de guardar.');
      return;
    }

    this.loadError.set(null);
    this.saving.set(true);
    const request = this.editingId()
      ? this.api.update(this.config().endpoint, this.editingId() as string, body)
      : this.api.create(this.config().endpoint, body);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.startCreate();
        this.refresh();
      },
      error: (err) => {
        this.saving.set(false);
        this.loadError.set(this.errorMessage(err) || 'No se pudo guardar el registro.');
      },
    });
  }

  remove(row: CrudRecord): void {
    const ok = window.confirm('Desea eliminar este registro?');
    if (!ok) return;
    this.api.remove(this.config().endpoint, row.id).subscribe({
      next: () => this.refresh(),
      error: () => this.loadError.set('No se pudo eliminar el registro.'),
    });
  }

  display(row: CrudRecord, key: string): string {
    const value = row[key];
    if (value === null || value === undefined || value === '') return '-';
    if (typeof value === 'boolean') return value ? 'Si' : 'No';
    return String(value);
  }

  fieldError(field: CrudField): string | null {
    const value = this.form()[field.key];
    const text = typeof value === 'string' ? value.trim() : '';

    if (field.required && (value === null || value === undefined || text === '')) {
      return `${field.label} es obligatorio.`;
    }

    if (!text) return null;

    if (field.minLength && text.length < field.minLength) {
      return `${field.label} debe tener al menos ${field.minLength} caracteres.`;
    }

    if (field.maxLength && text.length > field.maxLength) {
      return `${field.label} no puede superar ${field.maxLength} caracteres.`;
    }

    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      return 'Ingrese un correo valido.';
    }

    if (field.type === 'tel' && text.replace(/\D/g, '').length < 6) {
      return 'Ingrese un telefono valido.';
    }

    return null;
  }

  showError(field: CrudField): boolean {
    return this.submitted() && !!this.fieldError(field);
  }

  private resetForm(): void {
    const next: Record<string, unknown> = {};
    for (const field of this.config().fields) {
      next[field.key] = this.defaultValue(field);
    }
    this.form.set(next);
  }

  private defaultValue(field: CrudField): unknown {
    if (field.type === 'checkbox') return false;
    if (field.type === 'select') return field.options?.[0]?.value ?? '';
    return '';
  }

  private normalizedBody(): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    for (const field of this.config().fields) {
      const value = this.form()[field.key];
      body[field.key] = typeof value === 'string' ? value.trim() : value;
    }
    return body;
  }

  private isValid(): boolean {
    return this.config().fields.every((field) => !this.fieldError(field));
  }

  private errorMessage(err: unknown): string | null {
    const error = err as { error?: { message?: string | string[] } };
    const message = error.error?.message;
    if (Array.isArray(message)) return message.join(' ');
    if (message) return message;
    return null;
  }
}
