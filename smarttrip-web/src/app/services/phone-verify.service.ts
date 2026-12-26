import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, doc, serverTimestamp, updateDoc } from '@angular/fire/firestore';
import { ConfirmationResult, RecaptchaVerifier, linkWithPhoneNumber } from 'firebase/auth';

const ERRORS: Record<string, string> = {
  'auth/credential-already-in-use': 'Số này đã gắn với tài khoản khác.',
  'auth/account-exists-with-different-credential': 'Số này đã gắn với tài khoản khác.',
  'auth/provider-already-linked': 'Tài khoản đã có số điện thoại.',
  'auth/invalid-phone-number': 'Số điện thoại không hợp lệ.',
  'auth/invalid-verification-code': 'Mã OTP không đúng.',
  'auth/code-expired': 'Mã OTP đã hết hạn, hãy gửi lại.',
  'auth/too-many-requests': 'Bạn thử quá nhiều lần, hãy đợi rồi thử lại.',
  'auth/billing-not-enabled': 'Dự án chưa bật gói Blaze nên chỉ dùng được số thử nghiệm.',
  'auth/operation-not-allowed': 'Chưa bật đăng nhập bằng điện thoại hoặc chưa cho phép vùng Việt Nam.',
};

@Injectable({ providedIn: 'root' })
export class PhoneVerifyService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private recaptcha?: RecaptchaVerifier;

  // số đã xác minh của tài khoản hiện tại (nguồn tin cậy là Firebase Auth)
  async currentPhone(): Promise<string | null> {
    await this.auth.authStateReady();
    return this.auth.currentUser?.phoneNumber ?? null;
  }

  // 0912345678 -> +84912345678
  normalize(input: string): string | null {
    const s = input.replace(/[\s.-]/g, '').replace(/^\+84/, '0');
    return /^0\d{9}$/.test(s) ? `+84${s.slice(1)}` : null;
  }

  // containerId: id của một thẻ div trống đang có trên trang
  async sendCode(phone: string, containerId: string): Promise<ConfirmationResult> {
    await this.auth.authStateReady();
    const user = this.auth.currentUser;
    if (!user) throw new Error('Bạn cần đăng nhập trước.');
    this.recaptcha?.clear();
    this.recaptcha = new RecaptchaVerifier(this.auth, containerId, { size: 'invisible' });
    // link: gắn số vào tài khoản đang đăng nhập, không tạo tài khoản mới
    return linkWithPhoneNumber(user, phone, this.recaptcha);
  }

  async confirm(confirmation: ConfirmationResult, code: string): Promise<void> {
    const { user } = await confirmation.confirm(code);
    await updateDoc(doc(this.db, 'users', user.uid), {
      phone: user.phoneNumber, phoneVerified: true, updatedAt: serverTimestamp(),
    });
  }

  message(e: unknown): string {
    const err = e as { code?: string; message?: string };
    return ERRORS[err.code ?? ''] ?? err.message ?? 'Có lỗi xảy ra, hãy thử lại.';
  }
}