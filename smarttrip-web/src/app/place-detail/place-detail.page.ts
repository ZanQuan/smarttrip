import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonSpinner, IonButton, IonCard, IonText, IonBadge } from '@ionic/angular';

import type { Place, PlaceCategory } from '../models/place.model';
import { PlaceService } from '../services/place.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';

const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  ATTRACTION: 'Tham quan', RESTAURANT: 'Ẩm thực', HOTEL: 'Lưu trú',
};

const DAYS: [string, string][] = [
  ['mon', 'Thứ 2'], ['tue', 'Thứ 3'], ['wed', 'Thứ 4'], ['thu', 'Thứ 5'],
  ['fri', 'Thứ 6'], ['sat', 'Thứ 7'], ['sun', 'Chủ nhật'],
];

@Component({
  selector: 'app-place-detail',
  templateUrl: 'place-detail.page.html',
  styleUrls: ['place-detail.page.scss'],
  imports: [IonText, IonBadge, IonButton, IonCard, NavComponent, IconComponent, RouterLink, IonSpinner],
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

  tagList(p: Place): string[] {
    const names: Record<string, string> = {
      CHECKIN: 'Check-in', CHECK_IN: 'Check-in', NATURE: 'Thiên nhiên', THIEN_NHIEN: 'Thiên nhiên',
      CULTURE: 'Văn hóa', VAN_HOA: 'Văn hóa', FOOD: 'Ẩm thực', AM_THUC: 'Ẩm thực',
      RELAX: 'Nghỉ dưỡng', NGHI_DUONG: 'Nghỉ dưỡng', CAP_TREO: 'Cáp treo',
    };
    return [...new Set((p.tags ?? []).map((t) => {
      const text = t.replace(/_/g, ' ').toLowerCase();
      return names[t.toUpperCase()] ?? text.charAt(0).toUpperCase() + text.slice(1);
    }))];
  }

  directions(to: string): string {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(to);
  }

  image(p: Place): string {
    const url = p.images?.[0];
    return url && !url.includes('picsum')
      ? `url("${url}")`
      : 'linear-gradient(135deg, #d6e6ea, #e9f1f1 60%, #f1e4da)';
  }

  categoryText(p: Place): string {
    return CATEGORY_LABEL[p.category] ?? p.category;
  }

  priceText(p: Place): string {
    return p.avgPriceVnd > 0 ? `~${p.avgPriceVnd.toLocaleString('vi-VN')}đ` : 'Miễn phí / chưa có giá';
  }

  durationText(p: Place): string {
    const m = p.durationMinutes;
    if (!m) return 'Chưa có thông tin';
    return m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}` : `${m} phút`;
  }

  hours(p: Place): { day: string; text: string }[] {
    return DAYS.flatMap(([key, day]) => {
      const h = p.openingHours?.[key];
      return h ? [{ day, text: `${h.open} - ${h.close}` }] : [];
    });
  }
}