import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, doc, getDocs, runTransaction, updateDoc,
  arrayUnion, arrayRemove, increment, serverTimestamp,
} from '@angular/fire/firestore';

import type { Expense } from '../models/expense.model';
import type { Trip } from '../models/trip.model';

type NewExpense = Pick<Expense, 'title' | 'amountVnd' | 'category' | 'paidBy' | 'splitAmong'>;

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private db = inject(Firestore);
  private ids = new WeakMap<Expense, string>();

  async list(tripId: string): Promise<Expense[]> {
    const snap = await getDocs(collection(this.db, 'trips', tripId, 'expenses'));
    return snap.docs.map((d) => {
      const expense = { ...d.data(), id: d.id, expenseId: d.id } as unknown as Expense;
      this.ids.set(expense, d.id);
      return expense;
    });
  }

  async add(tripId: string, input: NewExpense): Promise<string> {
    const tripRef = doc(this.db, 'trips', tripId);
    const ref = doc(collection(tripRef, 'expenses'));
    await runTransaction(this.db, async (tx) => {
      tx.set(ref, { ...input, amount: input.amountVnd, id: ref.id, expenseId: ref.id, createdAt: serverTimestamp() });
      tx.update(tripRef, {
        totalActualCost: increment(input.amountVnd), updatedAt: serverTimestamp(),
      });
    });
    return ref.id;
  }

  async remove(tripId: string, expense: Expense): Promise<void> {
    const id = this.ids.get(expense);
    if (!id) throw new Error('Không tìm thấy khoản chi');
    const tripRef = doc(this.db, 'trips', tripId);
    const ref = doc(tripRef, 'expenses', id);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      tx.delete(ref);
      tx.update(tripRef, {
        totalActualCost: increment(-snap.data()['amountVnd']), updatedAt: serverTimestamp(),
      });
    });
  }

  async addParticipant(tripId: string, name: string): Promise<string> {
    const participantId = crypto.randomUUID();
    await updateDoc(doc(this.db, 'trips', tripId), {
      participants: arrayUnion({ participantId, name: name.trim(), uid: null }),
      updatedAt: serverTimestamp(),
    });
    return participantId;
  }

  async removeParticipant(tripId: string, participant: Trip['participants'][number]): Promise<void> {
    await updateDoc(doc(this.db, 'trips', tripId), {
      participants: arrayRemove(participant),
      updatedAt: serverTimestamp(),
    });
  }
}
