import { Injectable, inject } from '@angular/core';
import { Firestore, collection, getDocs, limit, query, where } from '@angular/fire/firestore';

import type { Place, PlaceCategory } from '../models/place.model';

export interface PlaceFilter {
  keyword?: string;
  category?: PlaceCategory;
  tags?: string[];
  maxPriceVnd?: number;
  near?: { lat: number; lng: number; maxKm: number };
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

@Injectable({ providedIn: 'root' })
export class PlaceService {
  private db = inject(Firestore);

  async search(city: string, f: PlaceFilter = {}): Promise<Place[]> {
    const snap = await getDocs(query(
      collection(this.db, 'places'),
      where('status', '==', 'ACTIVE'),
      where('cityNormalized', '==', normalize(city)),
    ));
    const key = normalize(f.keyword ?? '');
    return snap.docs.map((d) => d.data() as Place).filter((p) =>
      p.nameNormalized.includes(key) &&
      (!f.category || p.category === f.category) &&
      (!f.tags?.length || f.tags.some((t) => p.tags.includes(t))) &&
      (f.maxPriceVnd === undefined || p.avgPriceVnd <= f.maxPriceVnd) &&
      (!f.near || distanceKm(f.near.lat, f.near.lng,
        p.location.latitude, p.location.longitude) <= f.near.maxKm));
  }

  // Lấy 1 địa điểm theo placeId, không có thì trả về null
  async getById(placeId: string): Promise<Place | null> {
    const snap = await getDocs(query(
      collection(this.db, 'places'),
      where('placeId', '==', placeId),
      where('status', '==', 'ACTIVE'),
      limit(1),
    ));
    return snap.empty ? null : (snap.docs[0].data() as Place);
  }
}