import { Auth } from '@angular/fire/auth';
import { AuthService } from '../services/auth.service';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonSpinner, IonButton, IonCard, IonText, IonBadge } from '@ionic/angular';

import type { Expense, ExpenseCategory } from '../models/expense.model';
import type { Trip } from '../models/trip.model';
import { BudgetService } from '../services/budget.service';
import { TripViewService } from '../services/trip-view.service';
import { TripService } from '../services/trip.service';
import { NavComponent } from '../shared/nav.component';
import { balances, settle } from '../utils/settle';

const CATEGORIES: { value: ExpenseCategory; label: string; color: string }[] = [
  { value: 'STAY', label: 'Lưu trú', color: '#5055a8' },
  { value: 'FOOD', label: 'Ăn uống', color: '#b4532c' },
  { value: 'TRANSPORT', label: 'Di chuyển', color: '#a86f22' },
  { value: 'TICKET', label: 'Vé tham quan', color: '#3b6b76' },
  { value: 'OTHER', label: 'Khác', color: '#8b989e' },
];

const FROM_PLACE: Record<string, ExpenseCategory> = {
  HOTEL: 'STAY', ACCOMMODATION: 'STAY', RESTAURANT: 'FOOD', CAFE: 'FOOD', ATTRACTION: 'TICKET',
};

import { OfflineComponent } from '../shared/offline.component';

@Component({
  selector: 'app-budget',
  templateUrl: 'budget.page.html',
  styleUrls: ['budget.page.scss'],
  imports: [IonText, IonBadge, IonButton, IonCard, NavComponent, RouterLink, IonSpinner, OfflineComponent],
})
export class BudgetPage {
  private trips = inject(TripService);
  private views = inject(TripViewService);
  private budget = inject(BudgetService);

  readonly tripId = inject(ActivatedRoute).snapshot.paramMap.get('tripId') ?? '';
  readonly categories = CATEGORIES;

  trip = signal<Trip | null>(null);
  expenses = signal<Expense[]>([]);
  planned = signal<Record<string, number>>({});
  loading = signal(true);
  error = signal('');
  saving = signal(false);
  formError = signal('');
  alertsOn = signal(true);
  private auth = inject(AuthService);
  private fireAuth = inject(Auth);

  amount = signal('');
  category = signal<ExpenseCategory>('FOOD');
  paidBy = signal('');
  newPerson = signal('');

  participants = computed(() => this.trip()?.participants ?? []);
  spent = computed(() => this.expenses().reduce((s, e) => s + e.amountVnd, 0));
  perHead = computed(() => Math.round(this.spent() / (this.participants().length || 1)));
  plannedTotal = computed(() => Object.values(this.planned()).reduce((s, v) => s + v, 0));

  rows = computed(() =>
    CATEGORIES.map((c) => ({
      ...c,
      planned: this.planned()[c.value] ?? 0,
      actual: this.expenses()
        .filter((e) => e.category === c.value)
        .reduce((s, e) => s + e.amountVnd, 0),
    })).filter((r) => r.value !== 'OTHER' || r.planned || r.actual),
  );

  donut = computed(() => {
    const total = this.plannedTotal();
    if (!total) return '#e8e4dc';
    let at = 0;
    const parts = this.rows().map((r) => {
      const from = at;
      at += (r.planned / total) * 100;
      return `${r.color} ${from}% ${at}%`;
    });
    return `conic-gradient(${parts.join(', ')})`;
  });

  private bal = computed(() =>
    balances(this.expenses(), this.participants().map((p) => p.participantId)),
  );

  members = computed(() =>
    this.participants().map((p) => ({
      id: p.participantId,
      name: p.name,
      paid: this.expenses()
        .filter((e) => e.paidBy === p.participantId)
        .reduce((s, e) => s + e.amountVnd, 0),
      diff: this.bal()[p.participantId] ?? 0,
    })),
  );

  transfers = computed(() =>
    settle(this.bal()).map((t) => ({
      from: this.nameOf(t.from), to: this.nameOf(t.to), amount: t.amount,
    })),
  );

  constructor() {
    void this.load();
    void this.fireAuth.authStateReady().then(async () => {
      if (!this.fireAuth.currentUser) return;
      const p = await this.auth.getProfile();
      this.alertsOn.set(p?.['notifySettings']?.budgetAlert ?? true);
    });
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.fetch();
    } catch {
      this.error.set('Không tải được dữ liệu ngân sách.');
    } finally {
      this.loading.set(false);
    }
  }

  async submit(): Promise<void> {
    const amountVnd = Number(this.amount().replace(/\D/g, ''));
    if (amountVnd <= 0 || !this.paidBy()) {
      this.formError.set('Nhập số tiền và chọn người chi.');
      return;
    }
    this.saving.set(true);
    this.formError.set('');
    try {
      await this.budget.add(this.tripId, {
        title: CATEGORIES.find((c) => c.value === this.category())!.label,
        amountVnd,
        category: this.category(),
        paidBy: this.paidBy(),
        splitAmong: this.participants().map((p) => p.participantId),
      });
      this.amount.set('');
      await this.fetch();
    } catch {
      this.formError.set('Không lưu được khoản chi.');
    } finally {
      this.saving.set(false);
    }
  }

  async removeExpense(e: Expense): Promise<void> {
    try {
      await this.budget.remove(this.tripId, e);
      await this.fetch();
    } catch {
      this.formError.set('Không xóa được khoản chi.');
    }
  }

  async addPerson(): Promise<void> {
    const name = this.newPerson().trim();
    if (!name) return;
    try {
      await this.budget.addParticipant(this.tripId, name);
      this.newPerson.set('');
      await this.fetch();
    } catch {
      this.formError.set('Không thêm được người đi cùng.');
    }
  }

  async removePerson(p: Trip['participants'][number]): Promise<void> {
    const used = this.expenses().some(
      (e) => e.paidBy === p.participantId || e.splitAmong.includes(p.participantId),
    );
    if (used) {
      this.formError.set(`Không xóa được ${p.name} vì đã có khoản chi liên quan.`);
      return;
    }
    try {
      await this.budget.removeParticipant(this.tripId, p);
      await this.fetch();
    } catch {
      this.formError.set('Không xóa được người đi cùng.');
    }
  }

  num(v: number): string {
    return v.toLocaleString('vi-VN');
  }

  money(v: number): string {
    return `${this.num(v)}đ`;
  }

  million(v: number): string {
    return `${(v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} tr`;
  }

  pct(value: number, total: number): number {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  }

  nameOf(id: string): string {
    return this.participants().find((p) => p.participantId === id)?.name ?? '?';
  }

  private async fetch(): Promise<void> {
    const [trip, expenses, days] = await Promise.all([
      this.trips.get(this.tripId),
      this.budget.list(this.tripId),
      this.views.getDays(this.tripId),
    ]);
    this.trip.set(trip);
    this.expenses.set(expenses);

    const planned: Record<string, number> = {};
    for (const item of days.flatMap((d) => d.items)) {
      const key = FROM_PLACE[item.category] ?? 'OTHER';
      planned[key] = (planned[key] ?? 0) + item.estimatedCost;
    }
    this.planned.set(planned);

    if (!this.participants().some((p) => p.participantId === this.paidBy())) {
      this.paidBy.set(this.participants()[0]?.participantId ?? '');
    }
  }
}