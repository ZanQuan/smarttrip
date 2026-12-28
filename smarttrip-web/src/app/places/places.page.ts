import { Component, computed, inject, signal } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, arrayUnion, doc, updateDoc, arrayRemove, getDoc } from '@angular/fire/firestore';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonSpinner, IonButton, IonCard, IonText, IonBadge } from '@ionic/angular';

import type { Place, PlaceCategory } from '../models/place.model';
import { PlaceService } from '../services/place.service';
import { TripViewService } from '../services/trip-view.service';
import { TripService } from '../services/trip.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';

type Key = 'distance' | 'rating';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();

@Component({
  selector: 'app-places',
  templateUrl: 'places.page.html',
  styleUrls: ['places.page.scss'],
  imports: [IonText, IonBadge, IonButton, IonCard, NavComponent, IconComponent, RouterLink, IonSpinner],
})
export class PlacesPage {
  private placeService = inject(PlaceService);
  private trips = inject(TripService);
  private views = inject(TripViewService);
  private auth = inject(Auth);
  private db = inject(Firestore);
  private router = inject(Router);

  readonly cats: { value: PlaceCategory; label: string }[] = [
    { value: 'ATTRACTION', label: 'Tham quan' },
    { value: 'RESTAURANT', label: 'Ăn uống' },
    { value: 'HOTEL', label: 'Lưu trú' },
  ];
  readonly groups: { key: Key; label: string; options: { value: string; label: string }[] }[] = [
    { key: 'distance', label: 'Khoảng cách từ trung tâm', options: [
      { value: '3', label: 'Dưới 3 km' }, { value: '10', label: 'Dưới 10 km' }] },
    { key: 'rating', label: 'Đánh giá', options: [
      { value: '4', label: 'Từ 4,0 sao' }, { value: '4.5', label: 'Từ 4,5 sao' }] },
  ];

  places = signal<Place[]>([]);
  readonly cities = ['Đà Lạt', 'Đà Nẵng', 'Hội An', 'Phú Quốc'];
  city = signal(inject(ActivatedRoute).snapshot.queryParamMap.get('city') ?? 'Đà Lạt');

  setCity(city: string): void {
    this.city.set(city);
    this.places.set([]);
    this.resetPrice();
    this.picked.set(null);
    this.loading.set(true);
    this.error.set('');
    void this.load();
  }
  keyword = signal('');
  typed = signal(''); 

  search(ev: Event): void {
    ev.preventDefault();
    this.keyword.set(this.typed());
  }

  category = signal<PlaceCategory>('ATTRACTION');
  filters = signal<Partial<Record<Key, string>>>({});
  picked = signal<Place | null>(null);
  loading = signal(true);
  adding = signal(false);
  error = signal('');
  message = signal('');
  favoriteIds = signal<string[]>([]);

  priceMin = signal(0);
  priceMax = signal<number | null>(null); 

  
  priceCeil = computed(() => {
    const top = Math.max(0, ...this.places()
      .filter((p) => p.category === this.category())
      .map((p) => p.avgPriceVnd));
    return Math.max(100000, Math.ceil(top / 50000) * 50000);
  });
  low = computed(() => Math.min(this.priceMin(), this.priceCeil()));
  high = computed(() => Math.min(this.priceMax() ?? this.priceCeil(), this.priceCeil()));

  filtered = computed(() => {
    const q = normalize(this.keyword());
    const f = this.filters();
    return this.places().filter((p) =>
      p.category === this.category() &&
      p.nameNormalized.includes(q) &&
      p.avgPriceVnd >= this.low() &&
      (this.priceMax() === null || p.avgPriceVnd <= this.high()) &&
      (!f.distance || this.km(p) < Number(f.distance)) &&
      (!f.rating || p.ratingAvg >= Number(f.rating)));
  });

  current = computed(() =>
    this.filtered().find((p) => p.placeId === this.picked()?.placeId) ?? this.filtered()[0]);

  constructor() {
    void this.loadFavorites();
    void this.load();
  }

  
  ionViewWillEnter(): void {
    const city = this.router.parseUrl(this.router.url).queryParamMap.get('city');
    if (city && city !== this.city()) this.setCity(city);
  }

  async load(): Promise<void> {
    try {
      const city = this.city();
      const list = await this.placeService.search(city);
      if (city === this.city()) this.places.set(list);
    } catch {
      this.error.set('Không tải được danh sách địa điểm.');
    } finally {
      this.loading.set(false);
    }
  }

  pick(p: Place): void {
    this.picked.set(p);
    this.message.set('');
  }

  toggle(key: Key, value: string): void {
    this.filters.update((f) => ({ ...f, [key]: f[key] === value ? undefined : value }));
  }

  setMin(input: HTMLInputElement): void {
    const v = Math.min(Number(input.value), this.high());
    input.value = String(v);
    this.priceMin.set(v);
  }

  setMax(input: HTMLInputElement): void {
    const v = Math.max(Number(input.value), this.low());
    input.value = String(v);
    this.priceMax.set(v >= this.priceCeil() ? null : v);
  }

  setCategory(category: PlaceCategory): void {
    this.category.set(category);
    this.resetPrice();
  }

  resetPrice(): void {
    this.priceMin.set(0);
    this.priceMax.set(null);
  }

  clearFilters(): void {
    this.filters.set({});
    this.resetPrice();
  }

  money(v: number): string {
    return `${v.toLocaleString('vi-VN')}đ`;
  }

  km(p: Place): number {
    const rad = Math.PI / 180;
    const all = this.places();
    const cLat = all.reduce((s, x) => s + x.location.latitude, 0) / (all.length || 1);
    const cLng = all.reduce((s, x) => s + x.location.longitude, 0) / (all.length || 1);
    const { latitude: lat, longitude: lng } = p.location;
    const a = Math.sin(((lat - cLat) * rad) / 2) ** 2 +
      Math.cos(cLat * rad) * Math.cos(lat * rad) * Math.sin(((lng - cLng) * rad) / 2) ** 2;
    return Math.round(127420 * Math.asin(Math.sqrt(a))) / 10;
  }

  price(p: Place): string {
    return p.avgPriceVnd ? `${p.avgPriceVnd.toLocaleString('vi-VN')}đ` : 'Miễn phí';
  }

  hours(p: Place): string {
    if (!p.openingHours) return 'chưa có giờ';
    const h = p.openingHours[DAYS[new Date().getDay()]];
    return h ? `${h.open}–${h.close}` : 'đóng cửa';
  }

  image(p: Place): string {
    const url = p.images?.[0];
    return url && !url.includes('picsum')
      ? `url("${url}")`
      : 'linear-gradient(135deg, #d6e6ea, #e9f1f1 60%, #f1e4da)';
  }

  label(p: Place): string {
    return this.cats.find((c) => c.value === p.category)?.label ?? '';
  }

  private async loadFavorites(): Promise<void> {
    await this.auth.authStateReady();
    const user = this.auth.currentUser;
    if (!user) return;
    try {
      const snap = await getDoc(doc(this.db, 'users', user.uid));
      this.favoriteIds.set(snap.data()?.['favoritePlaceIds'] ?? []);
    } catch {
      // Không tải được thì để tim trống
    }
  }

  // Bấm lần nữa để bỏ yêu thích
  async favorite(p: Place): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) return void this.router.navigateByUrl('/login');
    const liked = this.favoriteIds().includes(p.placeId);
    try {
      await updateDoc(doc(this.db, 'users', user.uid), {
        favoritePlaceIds: liked ? arrayRemove(p.placeId) : arrayUnion(p.placeId),
      });
      this.favoriteIds.update((ids) =>
        liked ? ids.filter((id) => id !== p.placeId) : [...ids, p.placeId]);
      this.message.set(liked ? 'Đã bỏ yêu thích.' : 'Đã thêm vào yêu thích.');
    } catch {
      this.message.set('Không lưu được mục yêu thích.');
    }
  }

  async addToTrip(p: Place): Promise<void> {
    if (!this.auth.currentUser) return void this.router.navigateByUrl('/login');
    this.adding.set(true);
    try {
      const [trip] = await this.trips.listMine();
      if (!trip) return void this.router.navigateByUrl('/planner');
      if (!normalize(trip.city).includes(normalize(this.city()))) {
        this.message.set('Chuyến mới nhất ở ' + trip.city + ', không thêm được địa điểm ở ' + this.city() + '.');
        return;
      }
      const days = await this.views.getDays(trip.tripId);
      const day = days[0];
      const last = day.items[day.items.length - 1];
      const start = last
        ? Math.min(Number(last.startTime.slice(0, 2)) * 60 + Number(last.startTime.slice(3)) + last.durationMinutes + 30, 1380)
        : 480;
      const cost = p.avgPriceVnd * trip.travelers;
      day.items.push({
        itemId: crypto.randomUUID(), placeId: p.placeId, placeNameSnapshot: p.name,
        category: p.category, lat: p.location.latitude, lng: p.location.longitude,
        session: start < 660 ? 'MORNING' : start < 840 ? 'NOON' : start < 1080 ? 'AFTERNOON' : 'EVENING',
        orderIndex: day.items.length,
        startTime: `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`,
        durationMinutes: p.durationMinutes, estimatedCost: cost, priority: 'MEDIUM',
        notes: '', travelMinutes: 0, distanceKm: 0, conflicts: [],
      });
      const total = days.flatMap((d) => d.items).reduce((s, i) => s + i.estimatedCost, 0);
      await this.views.saveDays(trip.tripId, [day], total);
      this.message.set(`Đã thêm vào Ngày 1 của "${trip.title}".`);
    } catch {
      this.message.set('Không thêm được, vui lòng thử lại.');
    } finally {
      this.adding.set(false);
    }
  }
}