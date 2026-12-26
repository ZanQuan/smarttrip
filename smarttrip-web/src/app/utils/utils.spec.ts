import { describe, expect, it } from 'vitest';

import type { Place } from '../models/place.model';
import { checkDay } from './conflict';
import { fitPlan } from './fit-plan';
import { planTrip } from './planner';
import { settle, type Expense } from './settlement';

const place = (id: string, category: string, price: number, minutes: number,
  open = '07:00', close = '22:00'): Place => ({
  placeId: id, name: id, category, tags: [], ratingAvg: 4, isIndoor: false,
  avgPriceVnd: price, durationMinutes: minutes,
  location: { latitude: 16 + id.length / 1000, longitude: 108 },
  openingHours: Object.fromEntries(
    ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, { open, close }])),
}) as unknown as Place;

const places = [
  ...[1, 2, 3, 4, 5, 6].map((n) => place(`sight${n}`, 'ATTRACTION', 50000, 90)),
  ...[1, 2, 3, 4].map((n) => place(`food${n}`, 'RESTAURANT', 60000, 60)),
];
const byId = new Map(places.map((p) => [p.placeId, p]));

const errors = (plan: ReturnType<typeof planTrip>) => plan.flatMap((items) => {
  checkDay(items, '2026-12-29', byId);
  return items.flatMap((i) => i.conflicts);
}).filter((c) => c.severity !== 'INFO');

describe('planTrip', () => {
  it('không tạo xung đột giờ', () => {
    expect(errors(planTrip(places, 2, 2, 10_000_000, []))).toEqual([]);
  });

  it('không lặp điểm tham quan', () => {
    const ids = planTrip(places, 2, 2, 10_000_000, []).flat()
      .filter((i) => i.category === 'ATTRACTION').map((i) => i.placeId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('không xếp chợ đêm vào ban ngày', () => {
    const market = place('cho-dem', 'ATTRACTION', 0, 60, '17:00', '23:00');
    const item = planTrip([market, ...places], 1, 2, 10_000_000, []).flat()
      .find((i) => i.placeId === 'cho-dem');
    if (item) expect(item.startTime >= '17:00').toBe(true);
  });
});

describe('fitPlan', () => {
  it('trả về lộ trình khi đủ ngân sách', () => {
    expect(fitPlan(places, 1, 2, 10_000_000, []).flat().length).toBeGreaterThan(0);
  });

  it('báo lỗi khi vượt ngân sách', () => {
    expect(() => fitPlan(places, 1, 2, 1000, [])).toThrow(/vượt ngân sách/);
  });

  it('ngân sách 0 là không giới hạn', () => {
    expect(() => fitPlan(places, 1, 2, 0, [])).not.toThrow();
  });
});

describe('checkDay', () => {
  it('cảnh báo khi không kịp giờ', () => {
    const [items] = planTrip(places, 1, 2, 10_000_000, []);
    items[1].startTime = items[0].startTime;
    checkDay(items, '2026-12-29', byId);
    expect(items[1].conflicts.map((c) => c.code)).toContain('TIME_OVERLAP');
  });
});

describe('settle', () => {
  const expense = (amount: number, payer: string, among: string[]): Expense => ({
    expenseId: 'e', title: 't', category: 'FOOD', amount, date: '2026-12-29',
    paidByParticipantId: payer, splitAmongIds: among,
  });

  it('chia đều và không mất đồng nào khi có số dư', () => {
    const result = settle(['a', 'b', 'c'], [expense(100_000, 'a', ['a', 'b', 'c'])]);
    expect(result.every((r) => r.to === 'a')).toBe(true);
    expect(result.reduce((s, r) => s + r.amount, 0)).toBe(66_666);
  });

  it('không ai nợ khi mỗi người tự trả phần mình', () => {
    expect(settle(['a', 'b'], [expense(5000, 'a', ['a']), expense(7000, 'b', ['b'])]))
      .toEqual([]);
  });
});