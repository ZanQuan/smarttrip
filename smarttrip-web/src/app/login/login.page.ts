import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonSegment, IonSegmentButton,
  IonLabel, IonInput, IonButton, IonText, IonSpinner,
} from '@ionic/angular';

import { AuthService } from '../services/auth.service';

type Mode = 'login' | 'register';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonTitle, IonContent, IonSegment,
    IonSegmentButton, IonLabel, IonInput, IonButton, IonText, IonSpinner,
  ],
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode = signal<Mode>('login');
  loading = signal(false);
  submitted = signal(false);
  error = signal('');

  form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  setMode(ev: Event): void {
    const value = (ev as CustomEvent).detail.value as Mode;
    this.mode.set(value);
    this.error.set('');
    this.submitted.set(false);

    const name = this.form.controls.name;
    if (value === 'register') {
      name.setValidators([Validators.required]);
    } else {
      name.clearValidators();
    }
    name.updateValueAndValidity();
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) return;

    this.loading.set(true);
    this.error.set('');
    const { name, email, password } = this.form.getRawValue();

    try {
      if (this.mode() === 'register') {
        await this.auth.register(name, email, password);
      } else {
        await this.auth.login(email, password);
      }
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/home';
      await this.router.navigateByUrl(returnUrl);
    } catch (e) {
      this.error.set(this.messageOf(e));
    } finally {
      this.loading.set(false);
    }
  }

  private messageOf(e: unknown): string {
    const code = (e as { code?: string }).code ?? '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email hoặc mật khẩu không đúng.';
      case 'auth/email-already-in-use':
        return 'Email này đã được đăng ký.';
      case 'auth/weak-password':
        return 'Mật khẩu quá yếu.';
      case 'auth/too-many-requests':
        return 'Thử quá nhiều lần, vui lòng đợi một lát.';
      case 'auth/network-request-failed':
        return 'Không có kết nối mạng.';
      case 'auth/operation-not-allowed':
        return 'Đăng nhập bằng email chưa được bật trong Firebase.';
      default:
        return 'Có lỗi xảy ra, vui lòng thử lại.';
    }
  }
}