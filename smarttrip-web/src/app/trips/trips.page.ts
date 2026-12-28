import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Firestore, doc, updateDoc } from '@angular/fire/firestore';
import { Router, RouterLink } from '@angular/router';
import { IonSpinner, IonButton, IonCard, IonText, IonBadge } from '@ionic/angular';

import type { Trip, TripInput } from '../models/trip.model';
import { TripViewService } from '../services/trip-view.service';
import { TripService } from '../services/trip.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';
import { cityImage } from '../utils/city-image';

type State = 'created' | 'ongoing' | 'done';
type Review = { rating: number; text: string; images: string[] };

const day = (offset: number) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA');

@Component({
  selector: 'app-trips',
  templateUrl: 'trips.page.html',
  styleUrls: ['trips.page.scss'],
  imports: [IonText, IonBadge, IonButton, IonCard, NavComponent, IconComponent, DatePipe, RouterLink, IonSpinner],
})
export class TripsPage {
  private trips = inject(TripService);
  private views = inject(TripViewService);
  private db = inject(Firestore);
  private router = inject(Router);
  readonly cityImage = cityImage;

  readonly filters: { value: State | 'all'; label: string }[] = [
    { value: 'all', label: 'Tất cả' }, { value: 'created', label: 'Đã tạo' },
    { value: 'ongoing', label: 'Đang thực hiện' }, { value: 'done', label: 'Đã hoàn thành' },
  ];
  readonly samples = [
    { title: 'Đà Lạt cuối tuần', city: 'Đà Lạt', days: 2, budget: 3000000, note: '2 ngày · 2 người · thiên nhiên' },
    { title: 'Đà Nẵng 3 ngày', city: 'Đà Nẵng', days: 3, budget: 5000000, note: '3 ngày · 2 người · biển, ẩm thực' },
  ];

  list = signal<Trip[]>([]);
  stops = signal<Record<string, number>>({});
  filter = signal<State | 'all'>('all');
  loading = signal(true);
  busy = signal(false);
  error = signal('');
  reviewing = signal<Trip | null>(null);
  rating = signal(4);
  text = signal('');
  images = signal<string[]>([]);

  shown = computed(() =>
    this.list().filter((t) => this.filter() === 'all' || this.state(t) === this.filter()));

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const list = await this.trips.listMine();
      this.list.set(list);
      const counts = await Promise.all(list.map(async (t) => {
        const days = await this.views.getDays(t.tripId).catch(() => []);
        return [t.tripId, days.reduce((s, d) => s + d.items.length, 0)] as const;
      }));
      this.stops.set(Object.fromEntries(counts));
    } catch {
      this.error.set('Không tải được danh sách chuyến đi.');
    } finally {
      this.loading.set(false);
    }
  }

  state(t: Trip): State {
    if (t.status === 'COMPLETED' || t.endDate < day(0)) return 'done';
    return t.startDate <= day(0) ? 'ongoing' : 'created';
  }

  stateText(t: Trip): string {
    return { created: 'Đã tạo', ongoing: 'Đang thực hiện', done: 'Đã hoàn thành' }[this.state(t)];
  }

  money(v: number): string {
    return `${v.toLocaleString('vi-VN')}đ`;
  }

  async share(t: Trip): Promise<void> {
    await navigator.clipboard.writeText(`${t.title} · ${t.city} · ${t.startDate} đến ${t.endDate}`);
    alert('Đã sao chép thông tin chuyến đi.');
  }

  async remove(t: Trip): Promise<void> {
    if (!confirm(`Xóa "${t.title}"?`)) return;
    try {
      await this.trips.remove(t.tripId);
      this.list.update((l) => l.filter((x) => x.tripId !== t.tripId));
    } catch {
      this.error.set('Không xóa được chuyến đi.');
    }
  }

  copy(t: Trip): Promise<void> {
    return this.make({
      title: t.title, city: t.city, startDate: day(1), endDate: day(t.totalDays),
      travelers: t.travelers, budget: t.budget, preferences: t.preferences,
    });
  }

  useSample(s: { title: string; city: string; days: number; budget: number }): Promise<void> {
    return this.make({
      title: s.title, city: s.city, startDate: day(1), endDate: day(s.days),
      travelers: 2, budget: s.budget, preferences: [],
    });
  }

  reviewOf(t: Trip): Review | undefined {
    const r = (t as Trip & { review?: Partial<Review> }).review;
    return r?.rating ? { rating: r.rating, text: r.text ?? '', images: r.images ?? [] } : undefined;
  }

  openReview(t: Trip): void {
    const old = this.reviewOf(t);
    this.rating.set(old?.rating ?? 4);
    this.text.set(old?.text ?? '');
    this.images.set(old?.images ?? []);
    this.reviewing.set(t);
  }

  // Ảnh được thu nhỏ rồi lưu thẳng vào Firestore, không cần bật Storage
  async pickPhotos(input: HTMLInputElement): Promise<void> {
    const files = Array.from(input.files ?? []);
    input.value = '';
    for (const file of files) {
      if (this.images().length >= 3) return alert('Tối đa 3 ảnh.');
      if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
        alert(`${file.name}: chỉ nhận ảnh tối đa 5 MB.`);
        continue;
      }
      try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const data = canvas.toDataURL('image/jpeg', 0.7);
        this.images.update((list) => [...list, data]);
      } catch {
        alert(`${file.name}: không đọc được ảnh.`);
      }
    }
  }

  removePhoto(index: number): void {
    this.images.update((list) => list.filter((_, i) => i !== index));
  }

  async sendReview(t: Trip): Promise<void> {
    const review: Review = {
      rating: this.rating(), text: this.text().trim().slice(0, 500), images: this.images(),
    };
    try {
      await updateDoc(doc(this.db, 'trips', t.tripId), { review });
      this.list.update((list) => list.map((x) => (x.tripId === t.tripId ? { ...x, review } : x)));
      this.reviewing.set(null);
      alert('Đã đăng đánh giá.');
    } catch {
      alert('Không lưu được đánh giá.');
    }
  }

  private async make(input: TripInput): Promise<void> {
    this.busy.set(true);
    try {
      const id = await this.trips.create(input);
      await this.trips.generate(id);
      await this.router.navigate(['/trips', id]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Không sao chép được.');
    } finally {
      this.busy.set(false);
    }
  }
}