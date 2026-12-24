import { Injectable, inject } from '@angular/core';
import {
  Auth, User, authState, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile,
  sendEmailVerification, sendPasswordResetEmail,
} from '@angular/fire/auth';
import {
  setPersistence, browserLocalPersistence, browserSessionPersistence,
  GoogleAuthProvider, FacebookAuthProvider, signInWithPopup,
  RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult,
} from 'firebase/auth';
import { Firestore, doc, getDoc, setDoc, serverTimestamp } from '@angular/fire/firestore';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private recaptcha?: RecaptchaVerifier;

  readonly user$ = authState(this.auth);

  async register(name: string, email: string, password: string) {
    const { user } = await createUserWithEmailAndPassword(
      this.auth, email.trim().toLowerCase(), password);
    await updateProfile(user, { displayName: name.trim() });
    await this.ensureProfile(user);
    await sendEmailVerification(user);
    return user;
  }

  async login(email: string, password: string, remember = true) {
    await setPersistence(this.auth,
      remember ? browserLocalPersistence : browserSessionPersistence);
    const { user } = await signInWithEmailAndPassword(
      this.auth, email.trim().toLowerCase(), password);
    await this.ensureProfile(user); // tạo bù nếu lần đăng ký ghi lỗi
    return user;
  }

  // Google, Facebook: gọi ngay trong sự kiện bấm nút để popup không bị chặn
  loginWithGoogle() {
    return this.popup(new GoogleAuthProvider());
  }

  loginWithFacebook() {
    return this.popup(new FacebookAuthProvider());
  }

  // OTP: phone dạng +84..., containerId là id một thẻ div trống trên trang
  sendOtp(phone: string, containerId: string): Promise<ConfirmationResult> {
    this.recaptcha?.clear();
    this.recaptcha = new RecaptchaVerifier(this.auth, containerId, { size: 'invisible' });
    return signInWithPhoneNumber(this.auth, phone, this.recaptcha);
  }

  async confirmOtp(confirmation: ConfirmationResult, code: string) {
    const { user } = await confirmation.confirm(code);
    await this.ensureProfile(user);
    return user;
  }

  logout() {
    return signOut(this.auth);
  }

  resetPassword(email: string) {
    return sendPasswordResetEmail(this.auth, email.trim().toLowerCase());
  }

  private async popup(provider: GoogleAuthProvider | FacebookAuthProvider) {
    const { user } = await signInWithPopup(this.auth, provider);
    await this.ensureProfile(user);
    return user;
  }

  private async ensureProfile(user: User) {
    const ref = doc(this.db, 'users', user.uid);
    if ((await getDoc(ref)).exists()) return;
    await setDoc(ref, {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName ?? '',
      photoURL: user.photoURL,
      role: 'MEMBER',
      defaultPreferences: [],
      favoritePlaceIds: [],
      language: 'vi',
      theme: 'light',
      notifySettings: { tripReminder: true, shareInvite: true, groupUpdate: true },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}