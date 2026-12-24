import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ThemeService } from '../services/theme.service';
import { TripService } from '../services/trip.service';
import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { BrandComponent } from './brand.component';
import { IconComponent, type IconName } from './icon.component';

export type NavKey = 'home' | 'explore' | 'planner' | 'map' | 'trips' | 'budget' | 'profile';

interface NavLink {
  key: NavKey;
  label: string;
  href: string;
  icon?: IconName;
}

@Component({
  selector: 'app-nav',
  imports: [RouterLink, BrandComponent, IconComponent],
  template: `
    <header class="topnav">
      <div class="topnav__in">
        <a routerLink="/home" class="logo"><app-brand /></a>
        <nav class="links">
          @for (l of links; track l.key) {
            <a [routerLink]="l.href" [class.active]="active() === l.key">{{ l.label }}</a>
          }
        </nav>
        <a routerLink="/profile" class="avatar" aria-label="Tài khoản" [style.background]="auth.avatar() ? 'center / cover url(' + auth.avatar() + ')' : null">{{ auth.avatar() ? '' : initials() }}</a>
      </div>
    </header>

    <header class="mobilebar">
      @if (title()) {
        <strong class="mobilebar__title">{{ title() }}</strong>
      } @else {
        <a routerLink="/home"><app-brand /></a>
      }
      <a routerLink="/profile" class="avatar" aria-label="Tài khoản" [style.background]="auth.avatar() ? 'center / cover url(' + auth.avatar() + ')' : null">{{ auth.avatar() ? '' : initials() }}</a>
    </header>

    <nav class="tabbar">
      @for (t of tabs; track t.key) {
        <a [routerLink]="t.href" [class.active]="active() === t.key">
          <app-icon [name]="t.icon!" />
          <span>{{ t.label }}</span>
        </a>
      }
    </nav>
  `,
  styles: [
    `
      :host { display: contents; }

      .topnav { order: -1; background: #fff; border-bottom: 1px solid var(--st-border); }
      .topnav__in { display: flex; align-items: center; gap: 28px; height: 56px; padding: 0 26px; }
      .logo { text-decoration: none; }
      .links { display: flex; gap: 26px; flex: 1; align-self: stretch; }
      .links a {
        position: relative; display: flex; align-items: center;
        font-size: 14px; font-weight: 500; color: var(--st-gray); text-decoration: none;
      }
      .links a:hover { color: var(--st-ink); }
      .links a.active { color: var(--st-teal-dark); font-weight: 700; }
      .links a.active::after {
        content: ''; position: absolute; left: 0; right: 0; bottom: -1px;
        height: 2px; background: var(--st-orange);
      }

      .avatar {
        display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%;
        background: var(--st-teal-light); color: var(--st-teal-dark);
        font-size: 12px; font-weight: 700; text-decoration: none;
      }

      .mobilebar, .tabbar { display: none; }

      @media (max-width: 767px) {
        .topnav { display: none; }

        .mobilebar {
          order: -1; display: flex; align-items: center; justify-content: space-between;
          height: 56px; padding: 0 16px; background: #fff; border-bottom: 1px solid var(--st-border);
        }
        .mobilebar a { text-decoration: none; }
        .mobilebar__title { font-size: 18px; font-weight: 700; }

        .tabbar {
          order: 2; display: flex; background: #fff; border-top: 1px solid var(--st-border);
          padding-bottom: env(safe-area-inset-bottom, 0);
        }
        .tabbar a {
          flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3px;
          padding: 8px 0 7px; font-size: 11px; font-weight: 500; color: var(--st-gray); text-decoration: none;
        }
        .tabbar a.active { color: var(--st-teal-dark); font-weight: 700; }
        .tabbar a.active app-icon { color: var(--st-teal); }
      }
    `,
  ],
})
export class NavComponent {
  active = input<NavKey>('home');
  title = input('');

  auth = inject(AuthService);
  private trips = inject(TripService);
  private theme = inject(ThemeService);

  constructor() {
    this.auth.user$.pipe(takeUntilDestroyed()).subscribe((u) => {
      if (u) void this.loadProfile();
      else this.auth.avatar.set('');
    });
  }

  private async loadProfile(): Promise<void> {
    const p = await this.auth.getProfile();
    this.auth.avatar.set(p?.['avatar'] ?? '');
    if (p?.['notifySettings']?.tripReminder === false) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString('en-CA');
    if (localStorage.getItem('reminded') === tomorrow) return;
    const due = (await this.trips.listMine()).filter((t) => t.startDate === tomorrow);
    due.forEach((t) => new Notification('SmartTrip', { body: 'Ngày mai khởi hành: ' + t.title }));
    if (due.length) localStorage.setItem('reminded', tomorrow);
  }
  private user = toSignal(this.auth.user$, { initialValue: null });

  readonly links: NavLink[] = [
    { key: 'home', label: 'Trang chủ', href: '/home' },
    { key: 'explore', label: 'Khám phá', href: '/places' },
    { key: 'planner', label: 'Tạo lộ trình', href: '/planner' },
    { key: 'map', label: 'Bản đồ', href: '/map' },
    { key: 'trips', label: 'Lộ trình của tôi', href: '/trips' },
    { key: 'budget', label: 'Ngân sách', href: '/budget' },
  ];

  readonly tabs: NavLink[] = [
    { key: 'home', label: 'Trang chủ', href: '/home', icon: 'home' },
    { key: 'explore', label: 'Khám phá', href: '/places', icon: 'compass' },
    { key: 'planner', label: 'Tạo mới', href: '/planner', icon: 'plus' },
    { key: 'trips', label: 'Chuyến đi', href: '/trips', icon: 'briefcase' },
    { key: 'profile', label: 'Tài khoản', href: '/profile', icon: 'user' },
  ];

  initials = computed(() => {
    const u = this.user();
    const name = (u?.displayName || u?.email || '').trim();
    if (!name) return '?';
    const parts = name.split(/\s+/);
    const text =
      parts.length > 1 ? parts[parts.length - 2][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
    return text.toUpperCase();
  });
}