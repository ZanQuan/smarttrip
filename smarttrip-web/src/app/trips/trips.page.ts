import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonSpinner,
} from '@ionic/angular';

import type { Trip, TripStatus } from '../models/trip.model';
import { TripService } from '../services/trip.service';

const STATUS_LABEL: Record<TripStatus, string> = {
  DRAFT: 'Bản nháp',
  ONGOING: 'Đang diễn ra',
  COMPLETED: 'Đã hoàn thành',
};

@Component({
  selector: 'app-trips',
  templateUrl: 'trips.page.html',
  styleUrls: ['trips.page.scss'],
  imports: [
    DatePipe, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonSpinner,
  ],
})
export class TripsPage {
  private tripService = inject(TripService);

  list = signal<Trip[]>([]);
  loading = signal(true);
  error = signal('');
  confirmingId = signal<string | null>(null);
  deletingId = signal<string | null>(null);

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.list.set(await this.tripService.listMine());
    } catch {
      this.error.set('Không tải được danh sách chuyến đi.');
    } finally {
      this.loading.set(false);
    }
  }

  statusText(t: Trip): string {
    return STATUS_LABEL[t.status] ?? t.status;
  }

  money(v: number): string {
    return `${v.toLocaleString('vi-VN')}đ`;
  }

  askDelete(id: string): void {
    this.confirmingId.set(id);
  }

  cancelDelete(): void {
    this.confirmingId.set(null);
  }

  async confirmDelete(id: string): Promise<void> {
    this.deletingId.set(id);
    try {
      await this.tripService.remove(id);
      this.list.update((l) => l.filter((t) => t.tripId !== id));
    } catch {
      this.error.set('Không xóa được chuyến đi, vui lòng thử lại.');
    } finally {
      this.deletingId.set(null);
      this.confirmingId.set(null);
    }
  }
}