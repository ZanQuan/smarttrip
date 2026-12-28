import { IonButton, IonCard, IonText, IonBadge } from '@ionic/angular';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';
import { cityImage } from '../utils/city-image';

import { OfflineComponent } from '../shared/offline.component';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  host: { class: 'ion-page' },
  imports: [IonText, IonBadge, IonButton, IonCard, RouterLink, NavComponent, IconComponent, OfflineComponent],
})
export class HomePage {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly cityImage = cityImage;
  private user = toSignal(this.auth.user$, { initialValue: null });

  readonly cities = ['Đà Lạt', 'Đà Nẵng', 'Hội An', 'Phú Quốc', 'Nha Trang'];
  readonly seasons = ['Mùa đông', 'Mùa hè', 'Theo khu vực'];

  // Dữ liệu minh họa giống bản thiết kế
  readonly destinations = [
    { name: 'Đà Lạt', desc: 'Thiên nhiên, cà phê, check-in' },
    { name: 'Hội An', desc: 'Văn hóa, ẩm thực, phố cổ' },
    { name: 'Đà Nẵng', desc: 'Biển, cầu, ẩm thực' },
    { name: 'Phú Quốc', desc: 'Nghỉ dưỡng, đảo, hải sản' },
  ];

  readonly samples = [
    { tag: 'Mùa đông', tone: '', meta: '3 ngày · 4 người', title: 'Đà Lạt 3 ngày 2 đêm',
      desc: 'Hồ Xuân Hương, đồi chè Cầu Đất, chợ đêm.', price: '7.350.000đ', rating: '4,8' },
    { tag: 'Ẩm thực', tone: 'st-pill--food', meta: '4 ngày · 2 người', title: 'Đà Nẵng - Hội An 4 ngày',
      desc: 'Biển Mỹ Khê, phố cổ, mì Quảng, cao lầu.', price: '9.800.000đ', rating: '4,7' },
    { tag: 'Nghỉ dưỡng', tone: 'st-pill--stay', meta: '3 ngày · 2 người', title: 'Phú Quốc thư giãn',
      desc: 'Bãi Sao, chợ đêm, lặn ngắm san hô.', price: '11.200.000đ', rating: '4,6' },
  ];

  city = signal('Đà Lạt');
  season = signal('Mùa đông');
  query = signal('');
  notFound = signal(false);

  shownSamples = computed(() => {
    const season = this.season();
    if (season === 'Theo khu vực') return this.samples.filter((s) => s.title.includes(this.city()));
    const cities = season === 'Mùa đông' ? ['Đà Lạt', 'Phú Quốc'] : ['Đà Nẵng', 'Phú Quốc'];
    return this.samples.filter((s) => cities.some((c) => s.title.includes(c)));
  });

  firstName = computed(() => {
    const name = (this.user()?.displayName ?? '').trim();
    return name ? name.split(/\s+/).pop()! : 'bạn';
  });

  reload(): void {
    location.reload();
  }

  openCity(name: string): void {
    void this.router.navigate(['/places'], { queryParams: { city: name } });
  }

  openSample(title: string): void {
    const city = this.cities.find((c) => title.includes(c)) ?? 'Đà Lạt';
    void this.router.navigate(['/planner'], { queryParams: { city } });
  }

  search(ev: Event): void {
    ev.preventDefault();
    
    const plain = (s: string) =>
      s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
    const q = plain(this.query());
    const city = this.destinations.find((d) => q && plain(d.name).includes(q))?.name;
    this.notFound.set(!!q && !city);
    if (city) this.openCity(city);
    else if (!q) void this.router.navigateByUrl('/places');
  }
}