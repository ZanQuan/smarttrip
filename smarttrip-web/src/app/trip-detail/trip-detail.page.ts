import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
  IonSpinner, IonText,
} from '@ionic/angular';

import type { Trip, TripItem } from '../models/trip.model';
import { TripViewService, type TripDay } from '../services/trip-view.service';
import { TripService } from '../services/trip.service';

const SESSION_LABEL: Record<TripItem['session'], string> = {
  MORNING: 'Sáng',
  NOON: 'Trưa',
  AFTERNOON: 'Chiều',
  EVENING: 'Tối',
};

@Component({
  selector: 'app-trip-detail',
  templateUrl: 'trip-detail.page.html',
  styleUrls: ['trip-detail.page.scss'],
  imports: [
    DatePipe, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonSpinner, IonText,
  ],
})
export class TripDetailPage {
  private route = inject(ActivatedRoute);
  private trips = inject(TripService);
  private views = inject(TripViewService);

  trip = signal<Trip | null>(null);
  days = signal<TripDay[]>([]);
  loading = signal(true);
  error = signal('');

  overBudget = computed<boolean>(() => {
    const t = this.trip();
    return !!t && t.totalEstimatedCost > t.budget;
  });

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    const id = this.route.snapshot.paramMap.get('tripId') ?? '';
    try {
      const [trip, days] = await Promise.all([this.trips.get(id), this.views.getDays(id)]);
      this.trip.set(trip);
      this.days.set(days);
    } catch {
      this.error.set('Không tải được lộ trình.');
    } finally {
      this.loading.set(false);
    }
  }

  money(v: number): string {
    return `${v.toLocaleString('vi-VN')}đ`;
  }

  sessionText(i: TripItem): string {
    return SESSION_LABEL[i.session] ?? i.session;
  }

  dayCost(d: TripDay): number {
    return d.items.reduce((sum, i) => sum + i.estimatedCost, 0);
  }
}