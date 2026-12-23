import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonChip, IonLabel, IonSpinner, IonList, IonItem,
} from '@ionic/angular';

import type { Place, PlaceCategory } from '../models/place.model';
import { PlaceService } from '../services/place.service';

const FALLBACK_IMAGE = 'https://picsum.photos/seed/smarttrip/800/480';

const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  ATTRACTION: 'Tham quan',
  RESTAURANT: 'Ẩm thực',
  HOTEL: 'Lưu trú',
};

const DAY_LABEL: Record<string, string> = {
  mon: 'Thứ 2', tue: 'Thứ 3', wed: 'Thứ 4', thu: 'Thứ 5',
  fri: 'Thứ 6', sat: 'Thứ 7', sun: 'Chủ nhật',
};

@Component({
  selector: 'app-place-detail',
  templateUrl: 'place-detail.page.html',
  styleUrls: ['place-detail.page.scss'],
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
    IonChip, IonLabel, IonSpinner, IonList, IonItem,
  ],
})
export class PlaceDetailPage {
  private route = inject(ActivatedRoute);
  private placeService = inject(PlaceService);

  place = signal<Place | null>(null);
  loading = signal(true);
  error = signal('');

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    const id = this.route.snapshot.paramMap.get('placeId') ?? '';
    try {
      this.place.set(await this.placeService.getById(id));
    } catch {
      this.error.set('Không tải được thông tin địa điểm.');
    } finally {
      this.loading.set(false);
    }
  }

  imageOf(p: Place): string {
    return p.images?.[0] ?? FALLBACK_IMAGE;
  }

  categoryText(p: Place): string {
    return CATEGORY_LABEL[p.category] ?? p.category;
  }

  priceText(p: Place): string {
    return p.avgPriceVnd > 0
      ? `~${p.avgPriceVnd.toLocaleString('vi-VN')}đ`
      : 'Miễn phí / chưa có giá';
  }

  durationText(p: Place): string {
    const m = p.durationMinutes;
    if (!m) return 'Chưa có thông tin';
    return m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`;
  }

  hours(p: Place): { day: string; text: string }[] {
    return Object.entries(p.openingHours ?? {}).map(([k, v]) => ({
      day: DAY_LABEL[k.toLowerCase()] ?? k,
      text: `${v.open} - ${v.close}`,
    }));
  }
}