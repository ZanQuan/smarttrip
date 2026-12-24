import { Injectable, inject } from '@angular/core';
import {
  Firestore, collection, doc, getDocs, runTransaction, updateDoc,
  arrayUnion, increment, serverTimestamp,
} from '@angular/fire/firestore';
import { TripService } from './trip.service';
import { Expense, settle } from '../utils/settlement';

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private db = inject(Firestore);
  private trips = inject(TripService);

  async addMember(tripId: string, name: string) {
    const participantId = crypto.randomUUID();
    await updateDoc(doc(this.db, 'trips', tripId), {
      participants: arrayUnion({ participantId, name: name.trim(), uid: null }),
      updatedAt: serverTimestamp(),
    });
    return participantId;
  }

  async addExpense(tripId: string, input: Omit<Expense, 'expenseId'>) {
    if (!Number.isInteger(input.amount) || input.amount <= 0 || input.amount > 999_000_000) {
      throw new Error('Số tiền không hợp lệ');
    }
    if (!input.splitAmongIds.length) throw new Error('Chọn ít nhất 1 người chia');

    const tripRef = doc(this.db, 'trips', tripId);
    const ref = doc(collection(tripRef, 'expenses'));
    await runTransaction(this.db, async (tx) => {
      tx.set(ref, { ...input, expenseId: ref.id, createdAt: serverTimestamp() });
      tx.update(tripRef, {
        totalActualCost: increment(input.amount), updatedAt: serverTimestamp(),
      });
    });
    return ref.id;
  }

  async removeExpense(tripId: string, expenseId: string) {
    const tripRef = doc(this.db, 'trips', tripId);
    const ref = doc(tripRef, 'expenses', expenseId);
    await runTransaction(this.db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      tx.delete(ref);
      tx.update(tripRef, {
        totalActualCost: increment(-snap.data()['amount']), updatedAt: serverTimestamp(),
      });
    });
  }

  async summary(tripId: string) {
    const trip = await this.trips.get(tripId);
    if (!trip) throw new Error('Không tìm thấy chuyến đi');
    const snap = await getDocs(collection(this.db, 'trips', tripId, 'expenses'));
    const expenses = snap.docs.map((d) => d.data() as Expense);

    const actual = expenses.reduce((s, e) => s + e.amount, 0);
    const ratio = trip.budget > 0 ? actual / trip.budget : 0;
    const level = ratio > 1 ? 'RED' : ratio >= 0.8 ? 'YELLOW' : 'GREEN';

    const names = new Map(trip.participants.map((p) => [p.participantId, p.name]));
    const settlements = settle([...names.keys()], expenses).map((s) =>
      ({ ...s, fromName: names.get(s.from), toName: names.get(s.to) }));

    return {
      expenses, actual, level,
      budget: trip.budget,
      estimated: trip.totalEstimatedCost,
      remaining: trip.budget - actual,
      settlements,
    };
  }
}