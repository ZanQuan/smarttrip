import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonChip, IonLabel,
  IonGrid, IonRow, IonCol, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle,
  IonCardContent, IonSpinner, IonButton, IonButtons,
} from '@ionic/angular';

import type { Place, PlaceCategory } from '../models/place.model';
import { PlaceService } from '../services/place.service';

interface CategoryChip {
  value: PlaceCategory | null;
  label: string;
}

const FALLBACK_IMAGE = 'https://picsum.photos/seed/smarttrip/400/240';

const normalize = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().trim();

@Component({
  selector: 'app-places',
  templateUrl: 'places.page.html',
  styleUrls: ['places.page.scss'],
  imports: [
    RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonChip, IonLabel,
    IonGrid, IonRow, IonCol, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle,
    IonCardContent, IonSpinner, IonButton, IonButtons,
  ],
})
export class PlacesPage {
  private placeService = inject(PlaceService);

  readonly chips: CategoryChip[] = [
    { value: null, label: 'Tất cả' },
    { value: 'ATTRACTION', label: 'Tham quan' },
    { value: 'RESTAURANT', label: 'Ẩm thực' },
    { value: 'HOTEL', label: 'Lưu trú' },
  ];

  places = signal<Place[]>([]);
  keyword = signal('');
  category = signal<PlaceCategory | null>(null);
  loading = signal(true);
  error = signal('');

  filtered = computed<Place[]>(() => {
    const q = normalize(this.keyword());
    const c = this.category();
    return this.places().filter(
      (p) => (!c || p.category === c) && p.nameNormalized.includes(q),
    );
  });

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.places.set(await this.placeService.search('Đà Lạt'));
    } catch {
      this.error.set('Không tải được danh sách địa điểm.');
    } finally {
      this.loading.set(false);
    }
  }

  onSearch(ev: Event): void {
    this.keyword.set((ev as CustomEvent).detail.value ?? '');
  }

  selectCategory(value: PlaceCategory | null): void {
    this.category.set(value);
  }

  imageOf(p: Place): string {
    return p.images?.[0] ?? FALLBACK_IMAGE;
  }

  priceText(p: Place): string {
    return p.avgPriceVnd > 0
      ? `~${p.avgPriceVnd.toLocaleString('vi-VN')}đ`
      : 'Miễn phí / chưa có giá';
  }
}