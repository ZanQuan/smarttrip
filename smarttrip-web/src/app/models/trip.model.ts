import type { Timestamp } from '@angular/fire/firestore';

export type TripStatus = 'DRAFT' | 'ONGOING' | 'COMPLETED';

export interface TripInput {
  title: string;
  city: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  travelers: number;
  budget: number;
  preferences: string[];
}

export interface Trip extends TripInput {
  tripId: string;
  ownerId: string;
  cityNormalized: string;
  totalDays: number;
  totalEstimatedCost: number;
  totalActualCost: number;
  status: TripStatus;
  participants: { participantId: string; name: string; uid: string | null }[];
  isPublic: boolean;
  isTemplate: boolean;
  sharedWith: Record<string, 'VIEWER' | 'EDITOR'>;
  sharedWithUids: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
export interface TripItem {
  itemId: string;
  placeId: string | null;
  placeNameSnapshot: string;
  category: string;
  lat: number;
  lng: number;
  session: 'MORNING' | 'NOON' | 'AFTERNOON' | 'EVENING';
  orderIndex: number;
  startTime: string;
  durationMinutes: number;
  estimatedCost: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  notes: string;
  travelMinutes: number;
  distanceKm: number;
  conflicts: { code: string; severity: string; message: string }[];
}