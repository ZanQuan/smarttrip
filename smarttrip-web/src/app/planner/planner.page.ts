import { IonButton, IonCard } from '@ionic/angular';
import { ActivatedRoute } from '@angular/router';
import { Auth } from '@angular/fire/auth';
import { AuthService } from '../services/auth.service';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { TripService } from '../services/trip.service';
import { WeatherService, type WeatherSummary } from '../services/weather.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';

interface Option {
  value: string;
  label: string;
}

const iso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const inDays = (n: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

@Component({
  selector: 'app-planner',
  templateUrl: 'planner.page.html',
  styleUrls: ['planner.page.scss'],
  host: { class: 'ion-page' },
  imports: [IonButton, IonCard, NavComponent, IconComponent],
})
export class PlannerPage {
  private trips = inject(TripService);
  private weather = inject(WeatherService);
  private router = inject(Router);
  private auth = inject(AuthService);
  private fireAuth = inject(Auth);

  private async loadPreferences(): Promise<void> {
    await this.fireAuth.authStateReady();
    if (!this.fireAuth.currentUser) return;
    const p = await this.auth.getProfile();
    if (!this.selected().length) this.selected.set(p?.['defaultPreferences'] ?? []);
  }

  // Các giá trị này khớp với tags trong dữ liệu địa điểm
  readonly options: Option[] = [
    { value: 'FOOD', label: 'Ẩm thực' },
    { value: 'NATURE', label: 'Thiên nhiên' },
    { value: 'CULTURE', label: 'Văn hóa' },
    { value: 'CHECKIN', label: 'Check-in' },
    { value: 'RELAX', label: 'Nghỉ dưỡng' },
    { value: 'ADVENTURE', label: 'Phượt' },
  ];

  readonly paces = ['Thư thả', 'Vừa phải', 'Dày đặc'];

  readonly coords: Record<string, [number, number]> = {
    'Đà Lạt': [11.9404, 108.4583], 'Đà Nẵng': [16.0544, 108.2022],
    'Hội An': [15.8801, 108.338], 'Phú Quốc': [10.2899, 103.984],
  };
  readonly cityNames = Object.keys(this.coords);
  private query = inject(ActivatedRoute).snapshot.queryParamMap.get('city') ?? '';
  city = signal(this.query in this.coords ? this.query : 'Đà Lạt');

  setCity(city: string): void {
    this.city.set(city);
    this.loadForecast();
  }

  private loadForecast(): void {
    const city = this.city();
    this.forecast.set({});
    void this.weather.forecast(...this.coords[city]).then((f) => {
      if (city === this.city()) this.forecast.set(f);
    });
  }

  startDate = signal(iso(inDays(1)));
  endDate = signal(iso(inDays(3)));
  travelers = signal(2);
  budget = signal(3000000);
  selected = signal<string[]>([]);
  pace = signal('Vừa phải');
  preferIndoorWhenRain = signal(true);

  loading = signal(false);
  error = signal('');
  forecast = signal<Record<string, WeatherSummary>>({});

  days = computed(() => {
    const s = Date.parse(this.startDate());
    const e = Date.parse(this.endDate());
    if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
    return Math.round((e - s) / 86400000) + 1;
  });

  errors = computed(() => {
    const out: { dates?: string; budget?: string } = {};
    if (!this.startDate() || !this.endDate()) {
      out.dates = 'Vui lòng chọn ngày đi và ngày về.';
    } else if (Date.parse(this.endDate()) < Date.parse(this.startDate())) {
      out.dates = 'Ngày về phải sau hoặc cùng ngày đi.';
    } else if (this.days() > 14) {
      out.dates = 'Chuyến đi tối đa 14 ngày.';
    }
    if (this.budget() < 0) out.budget = 'Ngân sách không được là số âm.';
    else if (this.budget() === 0) out.budget = 'Chưa đặt hạn mức, vui lòng nhập ngân sách.';
    return out;
  });

  valid = computed(() => !this.errors().dates && !this.errors().budget);

  lowBudget = computed(() => {
    const d = this.days();
    return d > 0 && this.budget() > 0 && this.budget() / (this.travelers() * d) < 200000;
  });

  onTravelers(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    this.travelers.set(Math.min(50, Math.max(1, Math.floor(Number(input.value)) || 1)));
    input.value = String(this.travelers());
  }

  budgetText = computed(() => this.budget().toLocaleString('vi-VN'));

  perPersonText = computed(() => {
    const d = this.days();
    if (d <= 0 || this.travelers() <= 0 || this.budget() < 0) return '';
    const v = Math.round(this.budget() / (this.travelers() * d));
    return `≈ ${v.toLocaleString('vi-VN')}đ mỗi người mỗi ngày`;
  });

  rangeText = computed(() => {
    const s = this.startDate().split('-');
    const e = this.endDate().split('-');
    if (s.length < 3 || e.length < 3) return '';
    return `${s[2]}–${e[2]}/${e[1]}`;
  });

  stopsText = computed(() => `Khoảng ${Math.max(this.days(), 1) * 4} điểm dừng, xếp theo khoảng cách`);

  weatherText = computed(() => {
    const f = this.forecast()[this.startDate()];
    if (!f) return 'Chưa có dự báo cho ngày này (hệ thống chỉ có dự báo trong 16 ngày tới).';
    const temp = `${Math.round(f.tempMin)}–${Math.round(f.tempMax)}°C`;
    return f.rainProb >= 0.6
      ? `${temp}, khả năng mưa cao. Nên mang ô hoặc áo mưa.`
      : `${temp}, ít mưa. Nên mang áo khoác mỏng cho buổi sáng và tối.`;
  });

  constructor() {
    // Tọa độ trung tâm Đà Lạt
    void this.loadPreferences();
    this.loadForecast();
  }

  val(ev: Event): string {
    return (ev.target as HTMLInputElement).value;
  }

  step(delta: number): void {
    this.travelers.update((n) => Math.min(50, Math.max(1, n + delta)));
  }

  onBudget(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const negative = input.value.trim().startsWith('-');
    const digits = input.value.replace(/\D/g, '').slice(0, 9);
    const n = digits ? Number(digits) : 0;
    this.budget.set(negative ? -n : n);
    input.value = this.budgetText();
  }

  isOn(value: string): boolean {
    return this.selected().includes(value);
  }

  toggle(value: string): void {
    this.selected.update((list) =>
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
    );
  }

  async submit(ev: Event): Promise<void> {
    ev.preventDefault();
    if (!this.valid() || this.loading()) return;

    const days = this.days();
    this.loading.set(true);
    this.error.set('');
    try {
      const tripId = await this.trips.create({
        title: `${this.city()} ${days} ngày ${Math.max(days - 1, 0)} đêm`,
        city: this.city(),
        startDate: this.startDate(),
        endDate: this.endDate(),
        travelers: this.travelers(),
        budget: this.budget(),
        preferences: this.selected(),
      });
      await this.trips.generate(tripId);
      await this.router.navigate(['/trips', tripId]);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      this.loading.set(false);
    }
  }
}