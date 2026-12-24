import type { Place } from '../models/place.model';
import type { TripItem } from '../models/trip.model';

// đường bộ ≈ đường chim bay × 1,3
function km(a: Place, b: Place) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.location.latitude - a.location.latitude) * r) / 2) ** 2 +
    Math.cos(a.location.latitude * r) * Math.cos(b.location.latitude * r) *
    Math.sin(((b.location.longitude - a.location.longitude) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h)) * 1.3;
}

// ngày mưa: đổi điểm ngoài trời lấy điểm trong nhà của ngày khô
function preferIndoor(chunks: Place[][], rainy: boolean[]) {
  chunks.forEach((chunk, d) => {
    if (!rainy[d]) return;
    chunk.forEach((p, i) => {
      if (p.isIndoor) return;
      for (let e = 0; e < chunks.length; e++) {
        if (rainy[e]) continue;
        const j = chunks[e].findIndex((q) => q.isIndoor);
        if (j >= 0) {
          [chunk[i], chunks[e][j]] = [chunks[e][j], p];
          return;
        }
      }
    });
  });
}

export function planTrip(places: Place[], days: number, travelers: number,
  budget: number, preferences: string[], rainy: boolean[] = []): TripItem[][] {
  const cap = budget / (travelers * days);
  const score = (p: Place) =>
    3 * p.tags.filter((t) => preferences.includes(t)).length +
    2 * (p.ratingAvg / 5) + (cap > 0 && p.avgPriceVnd <= cap ? 1 : 0) +
    (rainy.some(Boolean) && p.isIndoor ? 2.5 : 0);
  const ranked = [...places].sort((a, b) => score(b) - score(a));

  const top = ranked.filter((p) => p.category === 'ATTRACTION').slice(0, 3 * days);
  const food = ranked.filter((p) => p.category === 'RESTAURANT');

  // chia cụm: xếp theo góc quanh tâm rồi cắt thành từng ngày
  const lat = top.reduce((s, p) => s + p.location.latitude, 0) / top.length;
  const lng = top.reduce((s, p) => s + p.location.longitude, 0) / top.length;
  const angle = (p: Place) => Math.atan2(p.location.latitude - lat, p.location.longitude - lng);
  top.sort((a, b) => angle(a) - angle(b));

  let start = 0;
  const chunks = Array.from({ length: days }, (_, d) => {
    const size = Math.floor(top.length / days) + (d < top.length % days ? 1 : 0);
    return top.slice(start, (start += size));
  });
  preferIndoor(chunks, rainy);

  return chunks.map((chunk) => {
    const rest = [...chunk];

    // đi điểm gần nhất tiếp theo
    const route = rest.splice(0, 1);
    while (rest.length) {
      const last = route[route.length - 1];
      rest.sort((a, b) => km(last, a) - km(last, b));
      route.push(rest.shift()!);
    }

    const takeFood = () => {
      if (!route.length || !food.length) return undefined;
      food.sort((a, b) => km(route[0], a) - km(route[0], b));
      return food.shift();
    };
    const lunch = takeFood();
    const dinner = takeFood();

    const slots: [Place | undefined, TripItem['session'], string][] = [
      [route[0], 'MORNING', '08:30'],
      [lunch, 'NOON', '11:45'],
      [route[1], 'AFTERNOON', '14:00'],
      [route[2], dinner ? 'AFTERNOON' : 'EVENING', dinner ? '16:00' : '18:30'],
      [dinner, 'EVENING', '18:30'],
    ];

    let prev: Place | undefined;
    const items: TripItem[] = [];
    for (const [p, session, startTime] of slots) {
      if (!p) continue;
      const distanceKm = prev ? Math.round(km(prev, p) * 10) / 10 : 0;
      items.push({
        itemId: crypto.randomUUID(),
        placeId: p.placeId,
        placeNameSnapshot: p.name,
        category: p.category,
        lat: p.location.latitude,
        lng: p.location.longitude,
        session,
        orderIndex: items.length,
        startTime,
        durationMinutes: p.durationMinutes,
        estimatedCost: p.avgPriceVnd * travelers,
        priority: 'MEDIUM',
        notes: '',
        travelMinutes: Math.ceil((distanceKm / 30) * 60),
        distanceKm,
        conflicts: [],
      });
      prev = p;
    }
    return items;
  });
}