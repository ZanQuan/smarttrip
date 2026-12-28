import { IonButton, IonText, IonBadge } from '@ionic/angular';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { BrandComponent } from '../shared/brand.component';
import { IconComponent } from '../shared/icon.component';

type Mode = 'login' | 'register';
type Field = 'name' | 'email' | 'password';

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  host: { class: 'ion-page' },
  imports: [IonText, IonBadge, IonButton, ReactiveFormsModule, BrandComponent, IconComponent],
})
export class LoginPage {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  mode = signal<Mode>('register');
  loading = signal(false);
  submitted = signal(false);
  error = signal('');
  showPass = signal(false);
  showConfirm = signal(false);
  notice = signal('');

  form = this.fb.nonNullable.group({
    name: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirm: [''],
    agree: [false],
    remember: [true],
  });

  setMode(value: Mode): void {
    this.mode.set(value);
    this.error.set('');
    this.notice.set('');
    this.submitted.set(false);
    this.form.controls.agree.reset();
    this.form.controls.confirm.reset();

    const name = this.form.controls.name;
    if (value === 'register') {
      name.setValidators([Validators.required, Validators.pattern(/^\s*\S.{0,48}\S\s*$/)]);
    } else {
      name.clearValidators();
    }
    name.updateValueAndValidity();
  }

  constructor() {
    this.setMode('register');
  }

  fieldError(field: Field): string {
    const c = this.form.controls[field];
    if (!(this.submitted() || c.touched) || c.valid) return '';
    if (field === 'name') return 'Họ tên phải từ 2 đến 50 ký tự.';
    if (field === 'email') return 'Email chưa đúng định dạng, ví dụ ten@gmail.com.';
    return 'Mật khẩu cần tối thiểu 8 ký tự.';
  }

  async social(provider: string): Promise<void> {
    this.notice.set('');
    this.error.set('');
    if (this.mode() === 'register' && !this.form.controls.agree.value) {
      this.error.set('Bạn cần đồng ý với điều khoản trước khi tạo tài khoản.');
      alert(this.error());
      return;
    }
    try {
      await (provider === 'Google' ? this.auth.loginWithGoogle() : this.auth.loginWithFacebook());
      await this.router.navigateByUrl(this.route.snapshot.queryParamMap.get('returnUrl') ?? '/home');
    } catch (e) {
      this.error.set('Đăng nhập ' + provider + ' thất bại: ' + ((e as { code?: string }).code ?? 'lỗi không rõ'));
      alert(this.error());
    }
  }

  async forgot(): Promise<void> {
    this.error.set('');
    this.notice.set('');
    const email = this.form.controls.email;
    if (email.invalid) {
      email.markAsTouched();
      this.error.set('Nhập email hợp lệ ở ô phía trên rồi bấm "Quên mật khẩu?" lại.');
      return;
    }
    try {
      await this.auth.resetPassword(email.value);
      this.notice.set('Đã gửi email đặt lại mật khẩu, vui lòng kiểm tra hộp thư.');
    } catch (e) {
      this.error.set(this.messageOf(e));
    }
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.notice.set('');
    if (this.form.invalid) return;
    if (this.mode() === 'register' && !this.form.controls.agree.value) return;
    const { password: pass, confirm } = this.form.getRawValue();
    if (this.mode() === 'register' && pass !== confirm) return;

    this.loading.set(true);
    this.error.set('');
    const { name, email, password, remember } = this.form.getRawValue();

    try {
      if (this.mode() === 'register') {
        await this.auth.register(name, email, password);
      } else {
        await this.auth.login(email, password, remember);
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