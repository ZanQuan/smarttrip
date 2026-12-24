import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, doc, getDoc, getDocs, updateDoc, serverTimestamp,
} from '@angular/fire/firestore';
import { Trip } from '../models/trip.model';

@Injectable({ providedIn: 'root' })
export class ShareService {
  private db = inject(Firestore);

  setPublic(tripId: string, isPublic: boolean) {
    return updateDoc(doc(this.db, 'trips', tripId),
      { isPublic, updatedAt: serverTimestamp() });
  }

  async getShared(tripId: string) {
    const tripSnap = await getDoc(doc(this.db, 'trips', tripId));
    if (!tripSnap.exists()) throw new Error('Không tìm thấy chuyến đi');
    const snap = await getDocs(collection(this.db, 'trips', tripId, 'days'));
    const days = snap.docs.map((d) => d.data())
      .sort((a, b) => a['dayIndex'] - b['dayIndex']);
    return { trip: tripSnap.data() as Trip, days };
  }
}