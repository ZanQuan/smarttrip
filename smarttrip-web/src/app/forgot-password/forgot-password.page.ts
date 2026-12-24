import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton, IonSpinner,
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  templateUrl: 'forgot-password.page.html',
  imports: [
    ReactiveFormsModule, RouterLink, IonHeader, IonToolbar, IonTitle, IonContent,
    IonInput, IonButton, IonSpinner,
  ],
})
export class ForgotPasswordPage {
  private auth = inject(AuthService);

  email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  loading = signal(false);
  message = signal('');

  async send(): Promise<void> {
    if (this.email.invalid) {
      this.message.set('Email không hợp lệ.');
      return;
    }
    this.loading.set(true);
    this.message.set('');
    try {
      await this.auth.resetPassword(this.email.value);
      this.message.set('Nếu email đã đăng ký, bạn sẽ nhận được link đặt lại mật khẩu.');
    } catch {
      this.message.set('Không gửi được, vui lòng thử lại.');
    } finally {
      this.loading.set(false);
    }
  }
}