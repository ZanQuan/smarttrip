import { Injectable } from '@angular/core';
import { Place } from '../models/place.model';

export interface Point { lat: number; lng: number; }

// Dùng link Google Maps (không cần API key); trang Bản đồ tự vẽ marker từ points
@Injectable({ providedIn: 'root' })
export class MapService {
  // chỉ đường qua các điểm trong ngày, theo đúng thứ tự
  directionsUrl(points: Point[]): string | null {
    if (!points.length) return null;
    const at = (p: Point) => `${p.lat},${p.lng}`;
    const params = new URLSearchParams({ api: '1', destination: at(points[points.length - 1]) });
    if (points.length > 1) params.set('origin', at(points[0]));
    if (points.length > 2) params.set('waypoints', points.slice(1, -1).map(at).join('|'));
    return `https://www.google.com/maps/dir/?${params}`;
  }

  // địa điểm lân cận, gần nhất trước
  nearby(center: Point, places: Place[], maxKm = 3) {
    const rad = Math.PI / 180;
    return places
      .map((place) => {
        const { latitude, longitude } = place.location;
        const h = Math.sin(((latitude - center.lat) * rad) / 2) ** 2 +
          Math.cos(center.lat * rad) * Math.cos(latitude * rad) *
          Math.sin(((longitude - center.lng) * rad) / 2) ** 2;
        return { place, km: 12742 * Math.asin(Math.sqrt(h)) };
      })
      .filter((x) => x.km <= maxKm)
      .sort((a, b) => a.km - b.km);
  }
}