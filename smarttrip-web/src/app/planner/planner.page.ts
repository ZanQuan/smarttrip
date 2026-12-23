import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonInput, IonChip, IonLabel, IonSpinner, IonText,
} from '@ionic/angular';

import { TripService } from '../services/trip.service';

interface PreferenceOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-planner',
  templateUrl: 'planner.page.html',
  styleUrls: ['planner.page.scss'],
  imports: [
    ReactiveFormsModule, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons,
    IonButton, IonInput, IonChip, IonLabel, IonSpinner, IonText,
  ],
})
export class PlannerPage {
  private fb = inject(FormBuilder);
  private trips = inject(TripService);
  private router = inject(Router);

  // Các nhãn này khớp với tags trong dữ liệu địa điểm
  readonly options: PreferenceOption[] = [
    { value: 'NATURE', label: 'Thiên nhiên' },
    { value: 'CULTURE', label: 'Văn hóa' },
    { value: 'FOOD', label: 'Ẩm thực' },
    { value: 'CHECKIN', label: 'Check-in' },
    { value: 'RELAX', label: 'Nghỉ dưỡng' },
  ];

  selected = signal<string[]>([]);
  loading = signal(false);
  submitted = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    title: ['', [Validators.required]],
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    travelers: [2, [Validators.required, Validators.min(1)]],
    budget: [3000000, [Validators.required, Validators.min(0)]],
  });

  isOn(value: string): boolean {
    return this.selected().includes(value);
  }

  toggle(value: string): void {
    this.selected.update((list) =>
      list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
    );
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set('');
    if (this.form.invalid) return;

    const v = this.form.getRawValue();
    const days = (Date.parse(v.endDate) - Date.parse(v.startDate)) / 86400000 + 1;
    if (!(days >= 1 && days <= 14)) {
      this.error.set('Ngày kết thúc phải sau ngày bắt đầu, và chuyến đi tối đa 14 ngày.');
      return;
    }

    this.loading.set(true);
    try {
      const tripId = await this.trips.create({
        title: v.title.trim(),
        city: 'Đà Lạt',
        startDate: v.startDate,
        endDate: v.endDate,
        travelers: Number(v.travelers),
        budget: Number(v.budget),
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