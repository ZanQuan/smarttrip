import { Injectable, inject } from '@angular/core';
import { Firestore, collection, getDocs } from '@angular/fire/firestore';

import type { TripItem } from '../models/trip.model';

export interface TripDay {
  dayId: string;
  dayIndex: number;
  date: string;
  items: TripItem[];
}

@Injectable({ providedIn: 'root' })
export class TripViewService {
  private db = inject(Firestore);

  // Đọc các ngày của một chuyến đi, sắp theo thứ tự ngày
  async getDays(tripId: string): Promise<TripDay[]> {
    const snap = await getDocs(collection(this.db, 'trips', tripId, 'days'));
    return snap.docs
      .map((d) => d.data() as TripDay)
      .sort((a, b) => a.dayIndex - b.dayIndex);
  }
}