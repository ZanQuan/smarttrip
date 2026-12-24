import { Injectable, inject } from '@angular/core';
import { Firestore, doc, runTransaction, serverTimestamp } from '@angular/fire/firestore';
import { TripItem } from '../models/trip.model';
import { PlaceService } from './place.service';
import { TripService } from './trip.service';
import { checkDay } from '../utils/conflict';

function km(a: TripItem, b: TripItem) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h)) * 1.3;
}

@Injectable({ providedIn: 'root' })
export class TripEditService {
  private db = inject(Firestore);
  private trips = inject(TripService);
  private places = inject(PlaceService);

  // items: danh sách theo thứ tự mới; version: số lúc người dùng mở ngày đó
  async saveDay(tripId: string, dayIndex: number, items: TripItem[], version: number) {
    const trip = await this.trips.get(tripId);
    if (!trip) throw new Error('Không tìm thấy chuyến đi');
    const byId = new Map((await this.places.search(trip.city)).map((p) => [p.placeId, p]));

    // giữ nguyên các mốc giờ, gán lại theo thứ tự mới
    const times = items.map((i) => i.startTime).sort();
    const next: TripItem[] = items.map((item, i) => {
      const distanceKm = i ? Math.round(km(items[i - 1], item) * 10) / 10 : 0;
      const t = times[i];
      return {
        ...item,
        orderIndex: i,
        startTime: t,
        session: t < '11:00' ? 'MORNING' : t < '13:30' ? 'NOON' : t < '18:00' ? 'AFTERNOON' : 'EVENING',
        distanceKm,
        travelMinutes: Math.ceil((distanceKm / 30) * 60),
      };
    });

    const tripRef = doc(this.db, 'trips', tripId);
    await runTransaction(this.db, async (tx) => {
      const refs = Array.from({ length: trip.totalDays },
        (_, i) => doc(tripRef, 'days', `day_${i + 1}`));
      const days = await Promise.all(refs.map((r) => tx.get(r)));
      const current = days[dayIndex - 1].data();
      if (!current) throw new Error('Không tìm thấy ngày này');
      if (current['version'] !== version) {
        throw new Error('Lịch vừa được người khác sửa, hãy tải lại');
      }
      checkDay(next, current['date'], byId);

      const total = days.reduce((sum, d, i) => {
        const list: TripItem[] = i === dayIndex - 1 ? next : d.data()?.['items'] ?? [];
        return sum + list.reduce((s, x) => s + x.estimatedCost, 0);
      }, 0);

      tx.update(refs[dayIndex - 1],
        { items: next, version: version + 1, updatedAt: serverTimestamp() });
      tx.update(tripRef, { totalEstimatedCost: total, updatedAt: serverTimestamp() });
    });
    return next;
  }
}