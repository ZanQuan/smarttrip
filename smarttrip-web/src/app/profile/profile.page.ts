import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonButton,
  IonList, IonItem, IonLabel, IonSpinner, IonInput, IonSelect, IonSelectOption,
} from '@ionic/angular';

import { PREFERENCE_OPTIONS } from '../models/preference';
import { AuthService } from '../services/auth.service';
import type { Theme} from '../services/theme.service';
import { ThemeService } from '../services/theme.service';

@Component({
  selector: 'app-profile',
  templateUrl: 'profile.page.html',
  styleUrls: ['profile.page.scss'],
  imports: [
    AsyncPipe, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons,
    IonButton, IonList, IonItem, IonLabel, IonSpinner, IonInput, IonSelect, IonSelectOption,
    ReactiveFormsModule,
  ],
})
export class ProfilePage {
  private auth = inject(AuthService);
  private router = inject(Router);

  user$ = this.auth.user$;
  loggingOut = signal(false);

  private theme = inject(ThemeService);
  readonly options = PREFERENCE_OPTIONS;
  loaded = signal(false);
  saving = signal(false);
  message = signal('');

  form = inject(FormBuilder).nonNullable.group({
    displayName: ['', [Validators.required, Validators.pattern(/.*\S.*/)]],
    defaultPreferences: [[] as string[]],
    theme: ['system' as Theme],
  });

  constructor() {
    void this.load();
  }

  async load(): Promise<void> {
    this.message.set('');
    try {
      const p = await this.auth.getProfile();
      this.form.setValue({
        displayName: p?.['displayName'] ?? '',
        defaultPreferences: p?.['defaultPreferences'] ?? [],
        theme: this.theme.current(),
      });
      this.loaded.set(true);
    } catch {
      this.message.set('Không tải được hồ sơ.');
    }
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.message.set('Vui lòng nhập tên.');
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.message.set('');
    try {
      await this.auth.saveProfile({ ...v, displayName: v.displayName.trim() });
      this.theme.set(v.theme);
      this.message.set('Đã lưu.');
    } catch {
      this.message.set('Không lưu được, vui lòng thử lại.');
    } finally {
      this.saving.set(false);
    }
  }

  async changePassword(email: string): Promise<void> {
    try {
      await this.auth.resetPassword(email);
      this.message.set('Đã gửi link đổi mật khẩu vào email của bạn.');
    } catch {
      this.message.set('Không gửi được email.');
    }
  }

  async resend(): Promise<void> {
    try {
      await this.auth.resendVerification();
      this.message.set('Đã gửi lại email xác minh.');
    } catch {
      this.message.set('Không gửi được, hãy đợi một lát rồi thử lại.');
    }
  }

  initial(name: string | null, email: string | null): string {
    return (name?.trim() || email?.trim() || '?').charAt(0).toUpperCase();
  }

  async logout(): Promise<void> {
    this.loggingOut.set(true);
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/login');
    } finally {
      this.loggingOut.set(false);
    }
  }
}