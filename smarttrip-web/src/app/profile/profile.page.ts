import { IonButton, IonCard, IonText } from '@ionic/angular';
import { Component, computed, inject, signal } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, getDoc, updateDoc, arrayRemove } from '@angular/fire/firestore';
import { Router, RouterLink } from '@angular/router';

import { PREFERENCE_OPTIONS } from '../models/preference';
import { AuthService } from '../services/auth.service';
import { ThemeService, type Theme } from '../services/theme.service';
import { IconComponent } from '../shared/icon.component';
import { NavComponent } from '../shared/nav.component';

type Notice = 'tripReminder' | 'budgetAlert' | 'groupUpdate';

@Component({
  selector: 'app-profile',
  templateUrl: 'profile.page.html',
  styleUrls: ['profile.page.scss'],
  imports: [IonText, IonButton, IonCard, NavComponent, IconComponent, RouterLink],
})
export class ProfilePage {
  private auth = inject(AuthService);
  private fireAuth = inject(Auth);
  private db = inject(Firestore);
  private router = inject(Router);
  private theme = inject(ThemeService);

  readonly options = [...PREFERENCE_OPTIONS, { value: 'ADVENTURE', label: 'Phượt' }];
  readonly notices: { key: Notice; label: string }[] = [
    { key: 'tripReminder', label: 'Nhắc lịch trình trước 1 ngày' },
    { key: 'budgetAlert', label: 'Cảnh báo khi vượt ngân sách' },
    { key: 'groupUpdate', label: 'Khi bạn bè chỉnh sửa lộ trình chung' },
  ];

  name = signal('');
  email = signal('');
  verified = signal(true);
  avatar = signal('');
  selected = signal<string[]>([]);
  mode = signal<Theme>('light');
  settings = signal<Record<Notice, boolean>>({ tripReminder: true, budgetAlert: true, groupUpdate: false });
  favorites = signal<{ id: string; name: string; city: string }[]>([]);
  saving = signal(false);
  message = signal('');

  initials = computed(() =>
    this.name().trim().split(/\s+/).slice(-2).map((w) => w.charAt(0)).join('').toUpperCase() || '?');

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.message.set('');
    try {
      await this.fireAuth.authStateReady();
      const user = this.fireAuth.currentUser;
      if (!user) return void this.router.navigateByUrl('/login');
      const p = await this.auth.getProfile();
      this.name.set(p?.['displayName'] ?? user.displayName ?? '');
      this.email.set(user.email ?? '');
      this.verified.set(user.emailVerified);
      this.avatar.set(p?.['avatar'] ?? '');
      this.selected.set(p?.['defaultPreferences'] ?? []);
      void this.loadFavorites(p?.['favoritePlaceIds'] ?? []);
      this.settings.update((s) => ({ ...s, ...p?.['notifySettings'] }));
      this.mode.set(this.theme.current());
    } catch {
      this.message.set('Không tải được hồ sơ.');
    }
  }

  private async loadFavorites(ids: string[]): Promise<void> {
    const results = await Promise.allSettled(ids.map((id) => getDoc(doc(this.db, 'places', id))));
    this.favorites.set(results.flatMap((r, i) =>
      r.status === 'fulfilled' && r.value.exists()
        ? [{ id: ids[i], name: r.value.data()['name'], city: r.value.data()['city'] }]
        : []));
  }

  async removeFavorite(id: string): Promise<void> {
    const user = this.fireAuth.currentUser;
    if (!user) return;
    try {
      await updateDoc(doc(this.db, 'users', user.uid), { favoritePlaceIds: arrayRemove(id) });
      this.favorites.update((list) => list.filter((f) => f.id !== id));
    } catch {
      this.message.set('Không bỏ yêu thích được.');
    }
  }

  readonly lang = localStorage.getItem('lang') ?? 'vi';

  setLang(lang: string): void {
    localStorage.setItem('lang', lang);
    location.reload();
  }

  setMode(mode: Theme): void {
    this.mode.set(mode);
    this.theme.set(mode);
  }

  go(section: HTMLElement): void {
    section.scrollIntoView({ behavior: 'smooth' });
  }

  toggle(value: string): void {
    this.selected.update((l) => (l.includes(value) ? l.filter((v) => v !== value) : [...l, value]));
  }

  setNotice(key: Notice, on: boolean): void {
    this.settings.update((s) => ({ ...s, [key]: on }));
    if (on && key === 'tripReminder' && 'Notification' in window) void Notification.requestPermission();
  }

  async pickAvatar(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return this.message.set('Ảnh lớn hơn 2 MB.');
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const side = Math.min(bitmap.width, bitmap.height);
    canvas.getContext('2d')!.drawImage(
      bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 128, 128);
    this.avatar.set(canvas.toDataURL('image/jpeg', 0.85));
    this.message.set('Bấm Lưu thay đổi để giữ ảnh mới.');
  }

  async save(): Promise<void> {
    const user = this.fireAuth.currentUser;
    const displayName = this.name().trim();
    if (!user) return;
    if (displayName.length < 2 || displayName.length > 50) {
      return this.message.set('Họ tên phải từ 2 đến 50 ký tự.');
    }
    this.saving.set(true);
    try {
      await this.auth.saveProfile({ displayName, defaultPreferences: this.selected(), theme: this.mode() });
      await updateDoc(doc(this.db, 'users', user.uid), {
        avatar: this.avatar(), notifySettings: this.settings(),
      });
      this.theme.set(this.mode());
      this.auth.avatar.set(this.avatar());
      this.message.set('Đã lưu.');
    } catch {
      this.message.set('Không lưu được, vui lòng thử lại.');
    } finally {
      this.saving.set(false);
    }
  }

  async changePassword(): Promise<void> {
    try {
      await this.auth.resetPassword(this.email());
      alert('Đã gửi link đổi mật khẩu tới ' + this.email() + '. Kiểm tra cả mục Spam.');
    } catch (e) {
      const code = (e as { code?: string }).code;
      alert(code === 'auth/too-many-requests'
        ? 'Bạn đã spam hoặc gửi quá nhiều lần, vui lòng thử lại.'
        : 'Không gửi được email. Mã lỗi: ' + (code ?? e));
    }
  }

  async resend(): Promise<void> {
    try {
      await this.auth.resendVerification();
      this.message.set('Đã gửi lại email xác minh.');
    } catch {
      this.message.set('Không gửi được, đợi một lát rồi thử lại.');
    }
  }

  async logout(): Promise<void> {
    if (!window.confirm('Bạn có chắc muốn đăng xuất?')) return;
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}