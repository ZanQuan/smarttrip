export interface Expense {
  expenseId: string;
  title: string;
  category: 'TRANSPORT' | 'FOOD' | 'LODGING' | 'TICKET' | 'OTHER';
  amount: number; // VND, số nguyên
  date: string;
  paidByParticipantId: string;
  splitAmongIds: string[];
}

export function settle(ids: string[], expenses: Expense[]) {
  const balance = new Map(ids.map((id) => [id, 0]));
  const add = (id: string, v: number) => balance.set(id, (balance.get(id) ?? 0) + v);

  for (const e of expenses) {
    const k = e.splitAmongIds.length;
    const share = Math.floor(e.amount / k);
    const rem = e.amount % k;
    add(e.paidByParticipantId, e.amount);
    e.splitAmongIds.forEach((id, i) => add(id, -(share + (i < rem ? 1 : 0))));
  }

  const list = [...balance].map(([id, v]) => ({ id, v }));
  const result: { from: string; to: string; amount: number }[] = [];
  for (;;) {
    list.sort((a, b) => a.v - b.v);
    const debtor = list[0];
    const creditor = list[list.length - 1];
    if (!debtor || debtor.v >= 0 || creditor.v <= 0) return result;
    const amount = Math.min(-debtor.v, creditor.v);
    result.push({ from: debtor.id, to: creditor.id, amount });
    debtor.v += amount;
    creditor.v -= amount;
  }
}