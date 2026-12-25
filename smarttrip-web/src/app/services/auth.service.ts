import { Injectable, inject, signal } from '@angular/core';
import type { User } from '@angular/fire/auth';
import {
  Auth, authState, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile,
  sendEmailVerification, sendPasswordResetEmail,
} from '@angular/fire/auth';
import { Firestore, doc, getDoc, setDoc, updateDoc, serverTimestamp } from '@angular/fire/firestore';
import type { DocumentData } from '@angular/fire/firestore';
import {
  setPersistence, browserLocalPersistence, browserSessionPersistence,
  GoogleAuthProvider, FacebookAuthProvider, signInWithPopup,
  RecaptchaVerifier, signInWithPhoneNumber,
  EmailAuthProvider, reauthenticateWithCredential, updatePassword,
} from 'firebase/auth';
import type { ConfirmationResult } from 'firebase/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private db = inject(Firestore);
  private recaptcha?: RecaptchaVerifier;

  readonly user$ = authState(this.auth);
  readonly avatar = signal('');

  async register(name: string, email: string, password: string): Promise<User> {
    const { user } = await createUserWithEmailAndPassword(
      this.auth, email.trim().toLowerCase(), password);
    await updateProfile(user, { displayName: name.trim() });
    await this.ensureProfile(user);
    await sendEmailVerification(user);
    return user;
  }

  async login(email: string, password: string, remember = true): Promise<User> {
    await setPersistence(this.auth,
      remember ? browserLocalPersistence : browserSessionPersistence);
    const { user } = await signInWithEmailAndPassword(
      this.auth, email.trim().toLowerCase(), password);
    await this.ensureProfile(user);
    return user;
  }

  loginWithGoogle(): Promise<User> {
    return this.popup(new GoogleAuthProvider());
  }

  loginWithFacebook(): Promise<User> {
    return this.popup(new FacebookAuthProvider());
  }

  sendOtp(phone: string, containerId: string): Promise<ConfirmationResult> {
    this.recaptcha?.clear();
    this.recaptcha = new RecaptchaVerifier(this.auth, containerId, { size: 'invisible' });
    return signInWithPhoneNumber(this.auth, phone, this.recaptcha);
  }

  async confirmOtp(confirmation: ConfirmationResult, code: string): Promise<User> {
    const { user } = await confirmation.confirm(code);
    await this.ensureProfile(user);
    return user;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user?.email) throw new Error('Bạn cần đăng nhập bằng email');
    if (!user.providerData.some((p) => p.providerId === 'password')) {
      throw new Error('Tài khoản Google/Facebook không đổi mật khẩu ở đây');
    }
    if (newPassword.length < 8) throw new Error('Mật khẩu mới tối thiểu 8 ký tự');

    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, newPassword);
  }

  logout(): Promise<void> {
    return signOut(this.auth);
  }

  resetPassword(email: string): Promise<void> {
    return sendPasswordResetEmail(this.auth, email.trim().toLowerCase());
  }

  async getProfile(): Promise<DocumentData | undefined> {
    const user = this.auth.currentUser!;
    return (await getDoc(doc(this.db, 'users', user.uid))).data();
  }

  async saveProfile(data: { displayName: string; defaultPreferences: string[]; theme: string }): Promise<void> {
    const user = this.auth.currentUser!;
    await updateProfile(user, { displayName: data.displayName });
    await updateDoc(doc(this.db, 'users', user.uid), { ...data, updatedAt: serverTimestamp() });
  }

  resendVerification(): Promise<void> {
    return sendEmailVerification(this.auth.currentUser!);
  }

  private async popup(provider: GoogleAuthProvider | FacebookAuthProvider): Promise<User> {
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
      theme: 'system',
      notifySettings: { tripReminder: true, shareInvite: true, groupUpdate: true },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}