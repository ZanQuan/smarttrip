// Logic thuần: không cần Emulator
import { describe, expect, it } from 'vitest';
import { checkDay } from '../../src/app/utils/conflict';
import { planTrip } from '../../src/app/utils/planner';
import { balances, settle } from '../../src/app/utils/settle';

const hours = Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, { open: '07:00', close: '22:00' }]));
const place = (placeId: string, o: any = {}) => ({
  placeId, name: placeId, category: 'ATTRACTION', tags: [], ratingAvg: 4, avgPriceVnd: 100000,
  durationMinutes: 60, isIndoor: false, openingHours: hours, location: { latitude: 11.94, longitude: 108.45 }, ...o,
});
const ids = (plan: any[][]) => plan.flat().map((i) => i.placeId);

describe('Sinh lịch', () => {
  it('BE-YC4-PLAN-02: điểm điểm số cao xếp trước', () => {
    const plan = planTrip([place('low', { ratingAvg: 3 }), place('high', { tags: ['NATURE'] })], 1, 1, 1000000, ['NATURE']);
    expect(ids(plan)[0]).toBe('high');
  });
  it('BE-YC4-PLAN-03: thiếu điểm đúng sở thích vẫn lấy điểm khác', () => {
    const plan = planTrip([place('match', { tags: ['NATURE'] }), place('other')], 1, 1, 1000000, ['NATURE']);
    expect(ids(plan)).toContain('other');
  });
  it('BE-YC4-PLAN-11: chi phí = giá x số người', () => {
    const plan = planTrip([place('a')], 1, 3, 6000000, []);
    expect(plan[0][0].estimatedCost).toBe(300000);
  });
  it('BE-YC4-PLAN-12: lịch tự sinh không bị trùng giờ', () => {
    const list = [place('a'), place('b'), place('c'), place('r1', { category: 'RESTAURANT' }), place('r2', { category: 'RESTAURANT' })];
    const [items] = planTrip(list, 1, 2, 5000000, []);
    checkDay(items, '2027-01-20', new Map(list.map((p: any) => [p.placeId, p])));
    expect(items.flatMap((i) => i.conflicts.map((c) => c.code))).not.toContain('TIME_OVERLAP');
  });
});

describe('Xung đột giờ', () => {
  const day = (secondStart: string) => {
    const items: any[] = [
      { placeId: null, startTime: '09:00', durationMinutes: 60, travelMinutes: 0 },
      { placeId: null, startTime: secondStart, durationMinutes: 60, travelMinutes: 15 },
    ];
    checkDay(items, '2027-01-18', new Map());
    return items[1].conflicts.map((c: any) => c.code);
  };
  it('BE-YC5-CONF-05: 10:16 không lỗi', () => expect(day('10:16')).not.toContain('TIME_OVERLAP'));
  it('BE-YC5-CONF-06: 10:15 không lỗi', () => expect(day('10:15')).not.toContain('TIME_OVERLAP'));
  it('BE-YC5-CONF-07: 10:14 trùng giờ', () => expect(day('10:14')).toContain('TIME_OVERLAP'));
  it('BE-YC5-CONF-13: không có giờ mở cửa thì báo INFO', () => {
    const items: any[] = [{ placeId: 'x', startTime: '09:00', durationMinutes: 60, travelMinutes: 0 }];
    checkDay(items, '2027-01-18', new Map([['x', { openingHours: null } as any]]));
    expect(items[0].conflicts[0].severity).toBe('INFO');
  });
});

describe('Chia tiền', () => {
  it('BE-YC7-SPLIT-05: 5 người tối đa 4 giao dịch, tổng bằng 0', () => {
    const people = ['a', 'b', 'c', 'd', 'e'];
    const bal = balances([
      { amountVnd: 500000, paidBy: 'a', splitAmong: people },
      { amountVnd: 130000, paidBy: 'b', splitAmong: ['c', 'd', 'e'] },
    ] as any, people);
    expect(Object.values(bal).reduce((s, v) => s + v, 0)).toBe(0);
    expect(settle(bal).length).toBeLessThanOrEqual(4);
  });
});
