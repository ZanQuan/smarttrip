import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore, collection, doc, getDoc, getDocs, query, where,
  updateDoc, writeBatch, serverTimestamp, increment,
} from '@angular/fire/firestore';

import type { Trip, TripInput, TripStatus } from '../models/trip.model';
import { checkDay } from '../utils/conflict';
import { fitPlan } from '../utils/fit-plan';

import { PlaceService } from './place.service';
import { WeatherService, type WeatherSummary } from './weather.service';

@Injectable({ providedIn: 'root' })
export class TripService {
  private db = inject(Firestore);
  private auth = inject(Auth);
  private places = inject(PlaceService);
  private weather = inject(WeatherService);

  private get user() {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Bạn cần đăng nhập');
    return u;
  }

  async create(input: TripInput): Promise<string> {
    const start = Date.parse(input.startDate);
    const totalDays = (Date.parse(input.endDate) - start) / 86400000 + 1;
    if (!(totalDays >= 1 && totalDays <= 14)) throw new Error('Chuyến đi phải từ 1 đến 14 ngày');

    // vượt ngân sách thì fitPlan báo lỗi, chưa ghi gì vào database
    const places = await this.places.search(input.city);
    if (places.length) {
      fitPlan(places, totalDays, input.travelers, input.budget, input.preferences);
    }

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

  async generate(tripId: string): Promise<{
    plan: ReturnType<typeof fitPlan>;
    weather: (WeatherSummary | null)[];
    total: number;
    overBudget: boolean;
  }> {
    const trip = await this.get(tripId);
    if (!trip) throw new Error('Không tìm thấy chuyến đi');
    const places = await this.places.search(trip.city);
    if (!places.length) throw new Error('Chưa có dữ liệu địa điểm cho thành phố này');

    const dates = Array.from({ length: trip.totalDays }, (_, i) =>
      new Date(Date.parse(trip.startDate) + i * 86400000).toISOString().slice(0, 10));
    const { latitude, longitude } = places[0].location;
    const forecast = await this.weather.forecast(latitude, longitude);
    const weather = dates.map((d) => forecast[d] ?? null);

    const rainy = weather.map((w) => (w?.rainProb ?? 0) >= 0.6);
    let plan: ReturnType<typeof fitPlan>;
    try {
      plan = fitPlan(places, trip.totalDays, trip.travelers, trip.budget, trip.preferences, rainy);
    } catch {
      // ưu tiên trong nhà làm vượt ngân sách thì bỏ qua thời tiết
      plan = fitPlan(places, trip.totalDays, trip.travelers, trip.budget, trip.preferences);
    }

    const byId = new Map(places.map((p) => [p.placeId, p]));
    plan.forEach((items, i) => checkDay(items, dates[i], byId));

    const total = plan.flat().reduce((s, i) => s + i.estimatedCost, 0);

    const ref = doc(this.db, 'trips', tripId);
    const batch = writeBatch(this.db);
    plan.forEach((items, i) => batch.update(doc(ref, 'days', `day_${i + 1}`), {
      items,
      weatherSummary: weather[i],
      version: increment(1),
      updatedAt: serverTimestamp(),
    }));
    batch.update(ref, { totalEstimatedCost: total, updatedAt: serverTimestamp() });
    await batch.commit();
    return { plan, weather, total, overBudget: total > trip.budget };
  }

  async listMine(): Promise<Trip[]> {
    const snap = await getDocs(query(
      collection(this.db, 'trips'), where('ownerId', '==', this.user.uid)));
    return snap.docs.map((d) => d.data() as Trip)
      .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
  }

  async get(tripId: string): Promise<Trip | null> {
    const snap = await getDoc(doc(this.db, 'trips', tripId));
    return snap.exists() ? (snap.data() as Trip) : null;
  }

  update(tripId: string,
    data: Partial<{ title: string; travelers: number; budget: number; status: TripStatus }>): Promise<void> {
    return updateDoc(doc(this.db, 'trips', tripId), { ...data, updatedAt: serverTimestamp() });
  }

  async remove(tripId: string): Promise<void> {
    const ref = doc(this.db, 'trips', tripId);
    const [days, expenses] = await Promise.all([
      getDocs(collection(ref, 'days')),
      getDocs(collection(ref, 'expenses')),
    ]);
    const batch = writeBatch(this.db);
    days.forEach((d) => batch.delete(d.ref));
    expenses.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(this.db, 'publicTrips', tripId)); // xóa luôn bản công khai
    batch.delete(ref);
    await batch.commit();
  }

}