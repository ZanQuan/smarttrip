import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore, collection, doc, getDoc, getDocs, query, where,
  updateDoc, writeBatch, serverTimestamp,
} from '@angular/fire/firestore';
import { Trip, TripInput, TripStatus } from '../models/trip.model';

@Injectable({ providedIn: 'root' })
export class TripService {
  private db = inject(Firestore);
  private auth = inject(Auth);

  private get user() {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Bạn cần đăng nhập');
    return u;
  }

  async create(input: TripInput): Promise<string> {
    const start = Date.parse(input.startDate);
    const totalDays = (Date.parse(input.endDate) - start) / 86400000 + 1;
    if (!(totalDays >= 1 && totalDays <= 14)) throw new Error('Chuyến đi phải từ 1 đến 14 ngày');

    const user = this.user;
    const ref = doc(collection(this.db, 'trips'));
    const batch = writeBatch(this.db);
    batch.set(ref, {
      ...input,
      tripId: ref.id,
      ownerId: user.uid,
      cityNormalized: input.city.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd').toLowerCase().trim(),
      totalDays,
      totalEstimatedCost: 0,
      totalActualCost: 0,
      status: 'DRAFT',
      participants: [{ participantId: user.uid, name: user.displayName ?? 'Tôi', uid: user.uid }],
      isPublic: false,
      isTemplate: false,
      sharedWith: {},
      sharedWithUids: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (let i = 0; i < totalDays; i++) {
      batch.set(doc(ref, 'days', `day_${i + 1}`), {
        dayId: `day_${i + 1}`,
        dayIndex: i + 1,
        date: new Date(start + i * 86400000).toISOString().slice(0, 10),
        version: 1,
        items: [],
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return ref.id;
  }

  async listMine(): Promise<Trip[]> {
    const snap = await getDocs(query(
      collection(this.db, 'trips'), where('ownerId', '==', this.user.uid)));
    return snap.docs.map((d) => d.data() as Trip)
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }

  async get(tripId: string): Promise<Trip | null> {
    const snap = await getDoc(doc(this.db, 'trips', tripId));
    return snap.exists() ? (snap.data() as Trip) : null;
  }

  update(tripId: string,
    data: Partial<{ title: string; travelers: number; budget: number; status: TripStatus }>) {
    return updateDoc(doc(this.db, 'trips', tripId), { ...data, updatedAt: serverTimestamp() });
  }

  async remove(tripId: string) {
    const ref = doc(this.db, 'trips', tripId);
    const days = await getDocs(collection(ref, 'days'));
    const batch = writeBatch(this.db);
    days.forEach((d) => batch.delete(d.ref));
    batch.delete(ref);
    await batch.commit();
  }
}