import { Injectable } from '@angular/core';

export interface Point { lat: number; lng: number; }

export interface Route {
  path: [number, number][]; // [lat, lng] để vẽ bằng L.polyline
  km: number;
  minutes: number;
  estimated: boolean; // true: chỉ là ước tính, nên vẽ nét đứt
}

@Injectable({ providedIn: 'root' })
export class RouteService {
  private cache = new Map<string, Route>();

  // Tuyến ô tô qua các điểm theo đúng thứ tự (máy chủ thử nghiệm OSRM)
  async getRoute(points: Point[]): Promise<Route | null> {
    if (points.length < 2) return null;
    const coords = points.map((p) => `${p.lng},${p.lat}`).join(';');
    const cached = this.cache.get(coords);
    if (cached) return cached;

    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`,
        { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      if (data.code !== 'Ok') throw new Error(data.code);
      const r = data.routes[0];
      const route: Route = {
        path: r.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]),
        km: Math.round(r.distance / 100) / 10,
        minutes: Math.round(r.duration / 60),
        estimated: false,
      };
      this.cache.set(coords, route);
      return route;
    } catch {
      return this.estimate(points);
    }
  }

  // Dự phòng: đường chim bay x 1,3, tốc độ giả định 25 km/h
  private estimate(points: Point[]): Route {
    const rad = Math.PI / 180;
    let km = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
        Math.cos(a.lat * rad) * Math.cos(b.lat * rad) *
        Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
      km += 12742 * Math.asin(Math.sqrt(h)) * 1.3;
    }
    return {
      path: points.map((p) => [p.lat, p.lng]),
      km: Math.round(km * 10) / 10,
      minutes: Math.round((km / 25) * 60),
      estimated: true,
    };
  }
}