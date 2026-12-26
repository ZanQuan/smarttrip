import type { Place } from '../models/place.model';
import type { TripItem } from '../models/trip.model';

const DAY_START = 8 * 60 + 30;
const MAX_LEG_KM = 15;   // quãng tối đa giữa 2 điểm liên tiếp
const FULL_DAY = 300;    // điểm chơi từ 5 tiếng coi như cả ngày

// đường bộ ≈ đường chim bay × 1,3
function km(a: Place, b: Place) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.location.latitude - a.location.latitude) * r) / 2) ** 2 +
    Math.cos(a.location.latitude * r) * Math.cos(b.location.latitude * r) *
    Math.sin(((b.location.longitude - a.location.longitude) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h)) * 1.3;
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// giờ bắt đầu sớm nhất hợp lệ, null nếu không xếp được
function fit(p: Place, earliest: number, latest: number) {
  let open = 0;
  let close = 24 * 60;
  if (p.openingHours) {
    const week = Object.values(p.openingHours);
    if (week.length < 7) return null;
    open = Math.max(...week.map((h) => toMin(h.open)));
    close = Math.min(...week.map((h) => toMin(h.close)));
  }
  const start = Math.ceil(Math.max(earliest, open) / 5) * 5;
  return start <= latest && start + p.durationMinutes <= close ? start : null;
}

export function planTrip(places: Place[], days: number, travelers: number,
  budget: number, preferences: string[], rainy: boolean[] = []): TripItem[][] {
  const cap = budget / (travelers * days);
  const score = (p: Place) =>
    3 * p.tags.filter((t) => preferences.includes(t)).length +
    2 * (p.ratingAvg / 5) + (cap > 0 && p.avgPriceVnd <= cap ? 1 : 0);

  const sights = places.filter((p) => p.category === 'ATTRACTION');
  const food = places.filter((p) => p.category === 'RESTAURANT');
  const perDay = Math.min(3, Math.max(2, Math.ceil(sights.length / days)));
  const usedSights = new Set<string>();
  const eaten = new Map<string, number>(); // số lần đã ăn ở mỗi quán

  return Array.from({ length: days }, (_, d) => {
    const items: TripItem[] = [];
    const today = new Set<string>();
    let prev: Place | undefined;
    let free = DAY_START;
    let visited = 0;
    let fullDay = false;

    // chọn điểm tốt nhất còn kịp giờ rồi thêm vào lịch
    const add = (pool: Place[], session: TripItem['session'],
      from: number, latest: number, maxKm = MAX_LEG_KM) => {
      const options = pool.flatMap((p) => {
        const dist = prev ? Math.round(km(prev, p) * 10) / 10 : 0;
        if (today.has(p.placeId) || dist > maxKm) return [];
        const travel = Math.ceil((dist / 30) * 60);
        const start = fit(p, Math.max(from, free + (prev ? travel + 10 : 0)), latest);
        if (start === null) return [];
        const rank = score(p) - dist * 0.3 - (eaten.get(p.placeId) ?? 0) * 10 +
          (rainy[d] && p.isIndoor ? 2.5 : 0);
        return [{ p, dist, travel, start, rank }];
      }).sort((a, b) => b.rank - a.rank);
      const best = options[0];
      if (!best) return undefined;

      const { p, dist, travel, start } = best;
      items.push({
        itemId: crypto.randomUUID(),
        placeId: p.placeId,
        placeNameSnapshot: p.name,
        category: p.category,
        lat: p.location.latitude,
        lng: p.location.longitude,
        session,
        orderIndex: items.length,
        startTime: toTime(start),
        durationMinutes: p.durationMinutes,
        estimatedCost: p.avgPriceVnd * travelers,
        priority: 'MEDIUM',
        notes: '',
        travelMinutes: travel,
        distanceKm: dist,
        conflicts: [],
      });
      today.add(p.placeId);
      free = start + p.durationMinutes;
      prev = p;
      return p;
    };

    const visit = (session: TripItem['session'], from: number, latest: number) => {
      const p = add(sights.filter((s) => !usedSights.has(s.placeId) &&
        (!items.length || s.durationMinutes < FULL_DAY)), session, from, latest);
      if (!p) return;
      usedSights.add(p.placeId);
      visited++;
      if (p.durationMinutes >= FULL_DAY) fullDay = true;
    };
    const eat = (session: TripItem['session'], from: number, latest: number, maxKm?: number) => {
      const p = add(food, session, from, latest, maxKm);
      if (p) eaten.set(p.placeId, (eaten.get(p.placeId) ?? 0) + 1);
    };

    visit('MORNING', DAY_START, 10 * 60);
    if (!fullDay) {
      eat('NOON', 11 * 60 + 30, 13 * 60 + 30);
      while (visited < perDay) {
        const before = visited;
        visit('AFTERNOON', 13 * 60 + 30, 16 * 60);
        if (visited === before) break;
      }
    }
    // sau điểm chơi cả ngày được đi xa hơn để về thành phố ăn tối
    eat('EVENING', 18 * 60, 20 * 60 + 30, fullDay ? 40 : MAX_LEG_KM);
    return items;
  });
}