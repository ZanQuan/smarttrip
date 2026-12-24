import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
  IonProgressBar, IonInput, IonSelect, IonSelectOption, IonSpinner, IonText,
} from '@ionic/angular';

import type { Expense, ExpenseCategory } from '../models/expense.model';
import type { Trip } from '../models/trip.model';
import { BudgetService } from '../services/budget.service';
import { TripService } from '../services/trip.service';
import { balances, settle } from '../utils/settle';

const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  FOOD: 'Ăn uống',
  TRANSPORT: 'Di chuyển',
  STAY: 'Lưu trú',
  TICKET: 'Vé tham quan',
  OTHER: 'Khác',
};

@Component({
  selector: 'app-budget',
  templateUrl: 'budget.page.html',
  styleUrls: ['budget.page.scss'],
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
    IonProgressBar, IonInput, IonSelect, IonSelectOption, IonSpinner, IonText,
  ],
})
export class BudgetPage {
  private route = inject(ActivatedRoute);
  private trips = inject(TripService);
  private budget = inject(BudgetService);

  readonly tripId = this.route.snapshot.paramMap.get('tripId') ?? '';
  readonly categories = (Object.keys(CATEGORY_LABEL) as ExpenseCategory[]).map((value) => ({
    value,
    label: CATEGORY_LABEL[value],
  }));

  trip = signal<Trip | null>(null);
  expenses = signal<Expense[]>([]);
  loading = signal(true);
  error = signal('');
  saving = signal(false);
  formError = signal('');

  // dữ liệu form
  title = signal('');
  amount = signal('');
  category = signal<ExpenseCategory>('FOOD');
  paidBy = signal('');
  splitAmong = signal<string[]>([]);
  newPerson = signal('');

  participants = computed(() => this.trip()?.participants ?? []);
  spent = computed(() => this.expenses().reduce((sum, e) => sum + e.amountVnd, 0));
  ratio = computed(() => {
    const b = this.trip()?.budget ?? 0;
    return b > 0 ? this.spent() / b : 0;
  });
  percent = computed(() => Math.round(this.ratio() * 100));
  barValue = computed(() => Math.min(this.ratio(), 1));

  // BR-10: dưới 80% xanh, 80-100% vàng, vượt 100% đỏ
  level = computed<'success' | 'warning' | 'danger'>(() => {
    if (this.ratio() > 1) return 'danger';
    return this.ratio() >= 0.8 ? 'warning' : 'success';
  });

  byCategory = computed(() => {
    const total = this.spent();
    return this.categories
      .map((c) => {
        const amount = this.expenses()
          .filter((e) => e.category === c.value)
          .reduce((sum, e) => sum + e.amountVnd, 0);
        return { label: c.label, amount, share: total > 0 ? amount / total : 0 };
      })
      .filter((c) => c.amount > 0);
  });

  private bal = computed(() =>
    balances(this.expenses(), this.participants().map((p) => p.participantId)),
  );

  balanceList = computed(() =>
    this.participants().map((p) => ({ name: p.name, amount: this.bal()[p.participantId] ?? 0 })),
  );

  transfers = computed(() =>
    settle(this.bal()).map((t) => ({
      from: this.nameOf(t.from),
      to: this.nameOf(t.to),
      amount: t.amount,
    })),
  );

  constructor() {
    void this.load();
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

  onTitle(ev: Event): void {
    this.title.set(String(this.valueOf(ev) ?? ''));
  }

  onAmount(ev: Event): void {
    this.amount.set(String(this.valueOf(ev) ?? ''));
  }

  onCategory(ev: Event): void {
    this.category.set(this.valueOf(ev) as ExpenseCategory);
  }

  onPaidBy(ev: Event): void {
    this.paidBy.set(String(this.valueOf(ev) ?? ''));
  }

  onSplit(ev: Event): void {
    this.splitAmong.set((this.valueOf(ev) as string[] | undefined) ?? []);
  }

  onNewPerson(ev: Event): void {
    this.newPerson.set(String(this.valueOf(ev) ?? ''));
  }

  async submit(): Promise<void> {
    const amountVnd = Number(this.amount().replace(/\D/g, ''));
    if (!this.title().trim() || amountVnd <= 0 || !this.paidBy() || this.splitAmong().length === 0) {
      this.formError.set('Nhập đủ tên khoản chi, số tiền (đồng), người trả và người chia.');
      return;
    }

    this.saving.set(true);
    this.formError.set('');
    try {
      await this.budget.add(this.tripId, {
        title: this.title().trim(),
        amountVnd,
        category: this.category(),
        paidBy: this.paidBy(),
        splitAmong: this.splitAmong(),
      });
      this.title.set('');
      this.amount.set('');
      await this.fetch();
    } catch {
      this.formError.set('Không lưu được khoản chi. Kiểm tra quyền Firestore hoặc thử lại.');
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
      const id = await this.budget.addParticipant(this.tripId, name);
      this.newPerson.set('');
      await this.fetch();
      this.splitAmong.update((list) => [...list, id]);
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
      this.splitAmong.update((list) => list.filter((id) => id !== p.participantId));
      await this.fetch();
    } catch {
      this.formError.set('Không xóa được người đi cùng.');
    }
  }

  money(v: number): string {
    return `${v.toLocaleString('vi-VN')}đ`;
  }

  categoryText(c: ExpenseCategory): string {
    return CATEGORY_LABEL[c] ?? c;
  }

  nameOf(id: string): string {
    return this.participants().find((p) => p.participantId === id)?.name ?? '?';
  }

  private async fetch(): Promise<void> {
    const [trip, expenses] = await Promise.all([
      this.trips.get(this.tripId),
      this.budget.list(this.tripId),
    ]);
    this.trip.set(trip);
    this.expenses.set(expenses);

    const ids = (trip?.participants ?? []).map((p) => p.participantId);
    if (!ids.includes(this.paidBy())) this.paidBy.set(ids[0] ?? '');
    if (this.splitAmong().length === 0) this.splitAmong.set(ids);
  }

  private valueOf(ev: Event): unknown {
    return (ev as CustomEvent).detail.value;
  }
}