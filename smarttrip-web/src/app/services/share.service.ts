import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, doc, getDoc, getDocs, writeBatch, serverTimestamp,
} from '@angular/fire/firestore';
import { Trip, TripItem } from '../models/trip.model';

export interface PublicTrip {
  tripId: string; ownerId: string; title: string; city: string;
  startDate: string; endDate: string; totalDays: number; travelers: number;
  days: { dayIndex: number; date: string; items: Partial<TripItem>[] }[];
}

@Injectable({ providedIn: 'root' })
export class ShareService {
  private db = inject(Firestore);

  async setPublic(tripId: string, isPublic: boolean) {
    const tripRef = doc(this.db, 'trips', tripId);
    const publicRef = doc(this.db, 'publicTrips', tripId);
    const batch = writeBatch(this.db);

    if (isPublic) {
      const t = (await getDoc(tripRef)).data() as Trip;
      const snap = await getDocs(collection(tripRef, 'days'));
      const days = snap.docs.map((d) => d.data())
        .sort((a, b) => a['dayIndex'] - b['dayIndex'])
        .map((d) => ({
          dayIndex: d['dayIndex'],
          date: d['date'],
          // bỏ ghi chú riêng, chi phí và cảnh báo
          items: (d['items'] as TripItem[]).map(
            ({ notes, estimatedCost, conflicts, ...item }) => item),
        }));
      batch.set(publicRef, {
        tripId, ownerId: t.ownerId, title: t.title, city: t.city,
        startDate: t.startDate, endDate: t.endDate, totalDays: t.totalDays,
        travelers: t.travelers, days, updatedAt: serverTimestamp(),
      });
    } else {
      batch.delete(publicRef);
    }
    batch.update(tripRef, { isPublic, updatedAt: serverTimestamp() });
    await batch.commit();
  }

  async getShared(tripId: string) {
    const snap = await getDoc(doc(this.db, 'publicTrips', tripId));
    if (!snap.exists()) throw new Error('Không tìm thấy chuyến đi');
    const trip = snap.data() as PublicTrip;
    return { trip, days: trip.days };
  }
}