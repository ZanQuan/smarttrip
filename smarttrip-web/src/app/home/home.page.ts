import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonSpinner,
  IonButton, IonButtons, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
} from '@ionic/angular';

import type { Place } from '../models/place.model';
import { AuthService } from '../services/auth.service';
import { PlaceService } from '../services/place.service';

const FALLBACK_IMAGE = 'https://picsum.photos/seed/smarttrip/400/240';

const normalize = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().trim();

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    AsyncPipe, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonSpinner,
    IonButton, IonButtons, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent,
  ],
})
export class HomePage {
  private placeService = inject(PlaceService);
  private auth = inject(AuthService);
  private router = inject(Router);

  user$ = this.auth.user$;

  places = signal<Place[]>([]);
  query = signal('');
  loading = signal(true);
  error = signal('');

  filtered = computed<Place[]>(() => {
    const q = normalize(this.query());
    return q ? this.places().filter((p) => p.nameNormalized.includes(q)) : this.places();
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
    this.query.set((ev as CustomEvent).detail.value ?? '');
  }

  imageOf(p: Place): string {
    return p.images?.[0] ?? FALLBACK_IMAGE;
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}