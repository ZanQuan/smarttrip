import type { GeoPoint } from '@angular/fire/firestore';

export type PlaceCategory = 'ATTRACTION' | 'RESTAURANT' | 'HOTEL';

export interface Place {
  placeId: string;
  name: string;
  nameNormalized: string;
  city: string;
  cityNormalized: string;
  category: PlaceCategory;
  tags: string[];
  location: GeoPoint;
  address: string;
  images: string[];
  avgPriceVnd: number;
  priceLevel: number;
  durationMinutes: number;
  openingHours: Record<string, { open: string; close: string }> | null;
  isIndoor: boolean;
  ratingAvg: number;
  ratingCount: number;
  status: 'ACTIVE' | 'HIDDEN';
}