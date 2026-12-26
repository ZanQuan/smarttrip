// Logic thuần: KHÔNG cần Emulator
import { describe, expect, it } from 'vitest';
import { balances, settle } from '../../src/app/utils/settle';
import { checkDay } from '../../src/app/utils/conflict';

const chi = (amountVnd: number, paidBy: string, splitAmong: string[]) =>
  ({ amountVnd, paidBy, splitAmong }) as any;

describe('Chia tiền (UC-7.3)', () => {
  it('BE-YC7-SPLIT-01: ví dụ SRS', () => {
    const bal = balances(
      [chi(100000, 'An', ['An', 'Binh', 'Chi']), chi(200000, 'Binh', ['Binh', 'Chi'])],
      ['An', 'Binh', 'Chi'],
    );
    expect(settle(bal)).toEqual([
      { from: 'Chi', to: 'Binh', amount: 66667 },
      { from: 'Chi', to: 'An', amount: 66666 },
    ]);
  });

  it.each([
    ['BE-YC7-SPLIT-02', 99999, [-33333, -33333]],
    ['BE-YC7-SPLIT-03', 100000, [-33333, -33333]],
    ['BE-YC7-SPLIT-04', 100001, [-33334, -33333]],
  ])('%s: làm tròn %i chia 3', (_id, amount, [b, c]) => {
    const bal = balances([chi(amount, 'A', ['A', 'B', 'C'])], ['A', 'B', 'C']);
    expect([bal['B'], bal['C']]).toEqual([b, c]);
    expect(bal['A'] + bal['B'] + bal['C']).toBe(0);
  });

  it('BE-YC7-SPLIT-06: đã cân bằng thì không có giao dịch', () => {
    expect(settle({ A: 0, B: 0 })).toEqual([]);
  });
});

describe('Giờ mở cửa (UC-5.4)', () => {
  const open = { open: '08:00', close: '17:00' };
  const places = new Map([['p', { openingHours: { mon: open } } as any]]);
  const codes = (startTime: string, durationMinutes: number) => {
    const item = { placeId: 'p', startTime, durationMinutes, travelMinutes: 0 } as any;
    checkDay([item], '2027-01-18', places); // thứ Hai
    return item.conflicts.map((c: any) => c.code);
  };

  it('BE-YC5-CONF-01: 07:59 là ngoài giờ', () =>
    expect(codes('07:59', 60)).toContain('OUTSIDE_OPENING_HOURS'));
  it('BE-YC5-CONF-02: 08:00 hợp lệ', () => expect(codes('08:00', 60)).toEqual([]));
  it('BE-YC5-CONF-03: kết thúc 17:00 hợp lệ', () => expect(codes('16:00', 60)).toEqual([]));
  it('BE-YC5-CONF-04: kết thúc 17:01 là ngoài giờ', () =>
    expect(codes('16:01', 60)).toContain('OUTSIDE_OPENING_HOURS'));
});
