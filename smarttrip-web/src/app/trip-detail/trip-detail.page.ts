import {
  CdkDrag, CdkDragHandle, CdkDropList, CdkDropListGroup,
  moveItemInArray, transferArrayItem, type CdkDragDrop,
} from '@angular/cdk/drag-drop';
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
    DatePipe, RouterLink, CdkDropListGroup, CdkDropList, CdkDrag, CdkDragHandle,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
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

  dirty = signal<Set<string>>(new Set());
  saving = signal(false);
  saveError = signal('');

  totalCost = computed<number>(() =>
    this.days().reduce((sum, d) => sum + this.dayCost(d), 0),
  );

  overBudget = computed<boolean>(() => {
    const t = this.trip();
    return !!t && this.totalCost() > t.budget;
  });

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    this.saveError.set('');
    const id = this.route.snapshot.paramMap.get('tripId') ?? '';
    try {
      const [trip, days] = await Promise.all([this.trips.get(id), this.views.getDays(id)]);
      this.trip.set(trip);
      this.days.set(days);
      this.dirty.set(new Set());
    } catch {
      this.error.set('Không tải được lộ trình.');
    } finally {
      this.loading.set(false);
    }
  }

  drop(ev: CdkDragDrop<TripItem[]>): void {
    const from = this.days().find((d) => d.items === ev.previousContainer.data);
    const to = this.days().find((d) => d.items === ev.container.data);

    if (ev.previousContainer === ev.container) {
      moveItemInArray(ev.container.data, ev.previousIndex, ev.currentIndex);
    } else {
      transferArrayItem(
        ev.previousContainer.data, ev.container.data, ev.previousIndex, ev.currentIndex,
      );
    }
    this.markDirty(from, to);
  }

  removeItem(day: TripDay, item: TripItem): void {
    day.items = day.items.filter((i) => i.itemId !== item.itemId);
    this.markDirty(day);
  }

  async save(): Promise<void> {
    const t = this.trip();
    if (!t || this.dirty().size === 0) return;

    const changed = this.days().filter((d) => this.dirty().has(d.dayId));
    const total = this.totalCost();

    this.saving.set(true);
    this.saveError.set('');
    try {
      await this.views.saveDays(t.tripId, changed, total);
      changed.forEach((d) => { d.version += 1; });
      this.trip.set({ ...t, totalEstimatedCost: total });
      this.dirty.set(new Set());
    } catch (e) {
      this.saveError.set(
        (e as Error).message === 'VERSION_CONFLICT'
          ? 'Lộ trình vừa được sửa ở nơi khác. Bấm Tải lại để lấy bản mới nhất.'
          : 'Không lưu được, vui lòng thử lại.',
      );
    } finally {
      this.saving.set(false);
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

  private markDirty(...changed: (TripDay | undefined)[]): void {
    const next = new Set(this.dirty());
    changed.forEach((d) => { if (d) next.add(d.dayId); });
    this.dirty.set(next);
    this.days.update((list) => [...list]);
  }
}