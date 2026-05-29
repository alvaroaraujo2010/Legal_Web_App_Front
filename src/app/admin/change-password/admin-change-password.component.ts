import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

type FieldName = 'currentPassword' | 'newPassword' | 'confirmPassword';

@Component({
  selector: 'app-admin-change-password',
  imports: [FormsModule],
  templateUrl: './admin-change-password.component.html',
  styleUrl: './admin-change-password.component.scss',
})
export class AdminChangePasswordComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  touched = new Set<FieldName>();

  readonly loading = signal(false);
  readonly submitted = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  readonly strength = computed(() => this.passwordStrength(this.newPassword));

  markTouched(field: FieldName): void {
    this.touched.add(field);
  }

  fieldError(field: FieldName): string | null {
    if (!this.submitted() && !this.touched.has(field)) {
      return null;
    }

    if (field === 'currentPassword') {
      if (!this.currentPassword) return 'Indique la contrasena actual.';
      if (this.currentPassword.length < 4) return 'Debe tener minimo 4 caracteres.';
    }

    if (field === 'newPassword') {
      if (!this.newPassword) return 'Indique la nueva contrasena.';
      if (this.newPassword.length < 8) return 'Debe tener minimo 8 caracteres.';
      if (this.newPassword.length > 128) return 'No debe superar 128 caracteres.';
      if (this.newPassword === this.currentPassword) {
        return 'La nueva contrasena debe ser diferente a la actual.';
      }
      if (!/[A-Za-z]/.test(this.newPassword) || !/\d/.test(this.newPassword)) {
        return 'Use letras y numeros para mejorar la seguridad.';
      }
    }

    if (field === 'confirmPassword') {
      if (!this.confirmPassword) return 'Confirme la nueva contrasena.';
      if (this.confirmPassword !== this.newPassword) {
        return 'La confirmacion no coincide.';
      }
    }

    return null;
  }

  submit(): void {
    this.submitted.set(true);
    this.errorMsg.set(null);
    this.successMsg.set(null);

    if (
      this.fieldError('currentPassword') ||
      this.fieldError('newPassword') ||
      this.fieldError('confirmPassword')
    ) {
      this.errorMsg.set('Revise los campos marcados antes de guardar.');
      return;
    }

    this.loading.set(true);
    this.auth
      .changePassword({
        currentPassword: this.currentPassword,
        newPassword: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.successMsg.set('Contrasena actualizada. Ingrese de nuevo con su nueva clave.');
          setTimeout(() => {
            this.auth.logout();
            void this.router.navigateByUrl('/admin/login');
          }, 900);
        },
        error: (err) => {
          this.loading.set(false);
          const status = err?.status;
          this.errorMsg.set(
            status === 401
              ? 'La contrasena actual no es correcta.'
              : 'No fue posible cambiar la contrasena. Intente nuevamente.',
          );
        },
      });
  }

  private passwordStrength(password: string): { label: string; className: string } {
    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (!password) return { label: 'Sin evaluar', className: 'is-empty' };
    if (score <= 2) return { label: 'Basica', className: 'is-low' };
    if (score <= 4) return { label: 'Buena', className: 'is-medium' };
    return { label: 'Alta', className: 'is-high' };
  }
}
