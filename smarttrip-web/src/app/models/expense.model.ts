import type { Timestamp } from '@angular/fire/firestore';

export type ExpenseCategory = 'FOOD' | 'TRANSPORT' | 'STAY' | 'TICKET' | 'OTHER';

export interface ExpenseInput {
  title: string;
  amountVnd: number;
  category: ExpenseCategory;
  paidBy: string; // participantId của người trả
  splitAmong: string[]; // participantId những người chia
}

export interface Expense extends ExpenseInput {
  expenseId: string;
  createdAt: Timestamp;
}