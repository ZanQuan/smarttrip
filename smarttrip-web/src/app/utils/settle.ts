import type { Expense } from '../models/expense.model';

export interface Transfer {
  from: string;
  to: string;
  amount: number;
}

// Số dư từng người: dương = được nhận lại, âm = còn nợ. Tổng luôn bằng 0.
export function balances(expenses: Expense[], ids: string[]): Record<string, number> {
  const bal: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));

  for (const e of expenses) {
    const people = e.splitAmong.filter((id) => id in bal);
    if (people.length === 0 || !(e.paidBy in bal)) continue;

    const share = Math.floor(e.amountVnd / people.length);
    const extra = e.amountVnd - share * people.length; // phần dư, cộng 1đ cho người đầu danh sách

    bal[e.paidBy] += e.amountVnd;
    people.forEach((id, i) => {
      bal[id] -= share + (i < extra ? 1 : 0);
    });
  }
  return bal;
}

// Gộp công nợ theo kiểu tham lam: người nợ nhiều nhất trả cho người được nhận nhiều nhất
export function settle(bal: Record<string, number>): Transfer[] {
  const byAmountDesc = (a: { v: number }, b: { v: number }): number => b.v - a.v;
  const debtors = Object.entries(bal)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, v: -v }))
    .sort(byAmountDesc);
  const creditors = Object.entries(bal)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, v }))
    .sort(byAmountDesc);

  const result: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].v, creditors[j].v);
    result.push({ from: debtors[i].id, to: creditors[j].id, amount });
    debtors[i].v -= amount;
    creditors[j].v -= amount;
    if (debtors[i].v === 0) i++;
    if (creditors[j].v === 0) j++;
  }
  return result;
}