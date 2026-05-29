import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

interface AdminPlaceholderData {
  title: string;
  description: string;
  items: string[];
}

@Component({
  selector: 'app-admin-placeholder',
  imports: [RouterLink],
  templateUrl: './admin-placeholder.component.html',
  styleUrl: './admin-placeholder.component.scss',
})
export class AdminPlaceholderComponent {
  private readonly route = inject(ActivatedRoute);

  readonly data = computed<AdminPlaceholderData>(() => {
    const snapshot = this.route.snapshot.data;
    return {
      title: String(snapshot['title'] ?? 'Modulo'),
      description: String(snapshot['description'] ?? 'Seccion en preparacion.'),
      items: Array.isArray(snapshot['items']) ? snapshot['items'] : [],
    };
  });
}
