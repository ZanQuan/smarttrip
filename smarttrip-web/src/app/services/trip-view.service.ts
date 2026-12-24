import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, doc, getDocs, runTransaction, serverTimestamp,
} from '@angular/fire/firestore';

import type { TripItem } from '../models/trip.model';

export interface TripDay {
  dayId: string;
  dayIndex: number;
  date: string;
  version: number;
  notes?: string;
  items: TripItem[];
}

@Injectable({ providedIn: 'root' })
export class TripViewService {
  private db = inject(Firestore);

 
  async getDays(tripId: string): Promise<TripDay[]> {
    const snap = await getDocs(collection(this.db, 'trips', tripId, 'days'));
    return snap.docs
      .map((d) => d.data() as TripDay)
      .sort((a, b) => a.dayIndex - b.dayIndex);
  }

  async saveDays(tripId: string, days: TripDay[], totalEstimatedCost: number): Promise<void> {
    await runTransaction(this.db, async (tx) => {
      const refs = days.map((d) => doc(this.db, 'trips', tripId, 'days', d.dayId));
      const snaps = await Promise.all(refs.map((r) => tx.get(r)));

      snaps.forEach((s, i) => {
        const current = (s.data()?.['version'] as number | undefined) ?? 0;
        if (current !== days[i].version) throw new Error('VERSION_CONFLICT');
      });

      days.forEach((d, i) => {
        tx.update(refs[i], {
          items: d.items.map((item, idx) => ({ ...item, orderIndex: idx })),
          version: d.version + 1,
          notes: d.notes ?? '',
          updatedAt: serverTimestamp(),
        });
      });
      tx.update(doc(this.db, 'trips', tripId), {
        totalEstimatedCost,
        updatedAt: serverTimestamp(),
      });
    });
  }
}