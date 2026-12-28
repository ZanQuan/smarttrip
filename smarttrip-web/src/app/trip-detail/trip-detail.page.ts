import { ShareService } from '../services/share.service';
import { CdkDrag, CdkDragHandle, CdkDropList, moveItemInArray, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonSpinner, IonButton, IonCard, IonText, IonBadge } from '@ionic/angular';

import type { Place } from '../models/place.model';
import type { Trip, TripItem } from '../models/trip.model';
import { PlaceService } from '../services/place.service';
import { TripViewService, type TripDay } from '../services/trip-view.service';
import { TripService } from '../services/trip.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';
import { checkDay } from '../utils/conflict';

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

@Component({
  selector: 'app-trip-detail',
  templateUrl: 'trip-detail.page.html',
  styleUrls: ['trip-detail.page.scss'],
  imports: [IonText, IonBadge, IonButton, IonCard, NavComponent, IconComponent, DatePipe, RouterLink, CdkDropList, CdkDrag, CdkDragHandle, IonSpinner],
})
export class TripDetailPage {
  private route = inject(ActivatedRoute);
  private trips = inject(TripService);
  private views = inject(TripViewService);
  private placeService = inject(PlaceService);

  trip = signal<Trip | null>(null);
  days = signal<TripDay[]>([]);
  places = signal<Place[]>([]);
  selected = signal(0);
  editing = signal('');
  private sharing = inject(ShareService);
  shared = signal('');
  loading = signal(true);
  saving = signal(false);
  error = signal('');
  saveError = signal('');
  dirty = signal<Set<string>>(new Set());

  day = computed(() => this.days()[this.selected()]);
  totalCost = computed(() => this.days().flatMap((d) => d.items).reduce((s, i) => s + i.estimatedCost, 0));
  dayCost = computed(() => (this.day()?.items ?? []).reduce((s, i) => s + i.estimatedCost, 0));
  travel = computed(() => (this.day()?.items ?? []).reduce((s, i) => s + i.travelMinutes, 0));
  farCount = computed(() => this.days().flatMap((d) => d.items).filter((i) => i.distanceKm > 10).length);
  conflictCount = computed(() => this.days().flatMap((d) => d.items).filter((i) => this.problem(i)).length);

  abs = Math.abs;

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
      this.dirty.set(new Set());
      if (trip) this.places.set(await this.placeService.search(trip.city));
    } catch {
      this.error.set('Không tải được lộ trình.');
    } finally {
      this.loading.set(false);
    }
  }

  drop(ev: CdkDragDrop<unknown>): void {
    const items = [...(this.day()?.items ?? [])];
    const times = items.map((i) => i.startTime);
    moveItemInArray(items, ev.previousIndex, ev.currentIndex);
    this.update(items.map((i, idx) => ({ ...i, startTime: times[idx] })));
  }

  remove(item: TripItem): void {
    this.update(this.day()!.items.filter((i) => i.itemId !== item.itemId));
  }

  patch(item: TripItem, change: Partial<TripItem>): void {
    const items = this.day()!.items.map((i) => (i.itemId === item.itemId ? { ...i, ...change } : i));
    this.update(items.sort((a, b) => a.startTime.localeCompare(b.startTime)));
  }

  add(select: HTMLSelectElement): void {
    const p = this.places().find((x) => x.placeId === select.value);
    select.value = '';
    if (!p) return;
    const items = this.day()!.items;
    const last = items[items.length - 1];
    const start = last ? Math.min(toMin(this.end(last)) + 30, 1380) : 480;
    this.update([...items, {
      itemId: crypto.randomUUID(),
      placeId: p.placeId,
      placeNameSnapshot: p.name,
      category: p.category,
      lat: p.location.latitude,
      lng: p.location.longitude,
      session: 'MORNING',
      orderIndex: items.length,
      startTime: toTime(start),
      durationMinutes: p.durationMinutes,
      estimatedCost: p.avgPriceVnd * (this.trip()?.travelers ?? 1),
      priority: 'MEDIUM',
      notes: '',
      travelMinutes: 0,
      distanceKm: 0,
      conflicts: [],
    }]);
  }

  setNote(notes: string): void {
    this.commit({ ...this.day()!, notes });
  }

  async save(): Promise<void> {
    const t = this.trip();
    if (!t) return;
    const changed = this.days().filter((d) => this.dirty().has(d.dayId));
    this.saving.set(true);
    this.saveError.set('');
    try {
      await this.views.saveDays(t.tripId, changed, this.totalCost());
      changed.forEach((d) => (d.version += 1));
      this.dirty.set(new Set());
    } catch (e) {
      this.saveError.set((e as Error).message === 'VERSION_CONFLICT'
        ? 'Lộ trình vừa được sửa ở nơi khác, hãy tải lại trang.'
        : 'Không lưu được, vui lòng thử lại.');
    } finally {
      this.saving.set(false);
    }
  }

  async share(): Promise<void> {
    const t = this.trip();
    if (!t) return;
    try {
      await this.sharing.setPublic(t.tripId, true);
      const url = location.origin + '/share/' + t.tripId;
      if (navigator.share) await navigator.share({ title: t.title, url });
      else await navigator.clipboard.writeText(url);
      this.shared.set('1');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') alert('Không chia sẻ được lộ trình.');
    }
  }

  session(i: TripItem): string {
    const m = toMin(i.startTime);
    return m < 660 ? 'Sáng' : m < 840 ? 'Trưa' : m < 1080 ? 'Chiều' : 'Tối';
  }

  category(i: TripItem): string {
    return i.category === 'RESTAURANT' ? 'Ăn uống' : i.category === 'HOTEL' ? 'Lưu trú' : 'Tham quan';
  }

  problem(i: TripItem): string {
    return i.conflicts.find((c) => c.severity !== 'INFO')?.message ?? '';
  }

  suggest(i: TripItem): string {
    const day = this.day();
    const hours = this.places().find((p) => p.placeId === i.placeId)
      ?.openingHours?.[DAYS[new Date(day!.date).getUTCDay()]];
    if (!hours) return '';
    const latest = toMin(hours.close) - i.durationMinutes;
    if (latest < toMin(hours.open)) return '';
    const time = toTime(Math.min(Math.max(toMin(i.startTime), toMin(hours.open)), latest));
    return time === i.startTime ? '' : time;
  }

  end(i: TripItem): string {
    return toTime(toMin(i.startTime) + i.durationMinutes);
  }

  money(v: number): string {
    return `${v.toLocaleString('vi-VN')}đ`;
  }

  private update(items: TripItem[]): void {
    const day = this.day()!;
    const next = items.map((i, idx) => {
      const prev = items[idx - 1];
      const rad = Math.PI / 180;
      const km = prev
        ? 12742 * Math.asin(Math.sqrt(
            Math.sin(((i.lat - prev.lat) * rad) / 2) ** 2 +
            Math.cos(prev.lat * rad) * Math.cos(i.lat * rad) * Math.sin(((i.lng - prev.lng) * rad) / 2) ** 2))
        : 0;
      return { ...i, distanceKm: Math.round(km * 10) / 10, travelMinutes: Math.round(km * 2.4) };
    });
    checkDay(next, day.date, new Map(this.places().map((p) => [p.placeId, p])));
    this.commit({ ...day, items: next });
  }

  private commit(day: TripDay): void {
    this.days.update((list) => list.map((d) => (d.dayId === day.dayId ? day : d)));
    this.dirty.update((set) => new Set(set).add(day.dayId));
  }
}