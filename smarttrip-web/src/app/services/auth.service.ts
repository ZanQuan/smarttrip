import { Injectable, inject } from '@angular/core';
import {
  Auth, User, authState, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile,
  sendEmailVerification, sendPasswordResetEmail,
} from '@angular/fire/auth';
import {
  setPersistence, browserLocalPersistence, browserSessionPersistence,
  GoogleAuthProvider, signInWithPopup,
} from 'firebase/auth';
import { Firestore, doc, getDoc, setDoc, serverTimestamp } from '@angular/fire/firestore';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private db = inject(Firestore);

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

  async loginWithGoogle() {
    const { user } = await signInWithPopup(this.auth, new GoogleAuthProvider());
    await this.ensureProfile(user);
    return user;
  }

  logout() {
    return signOut(this.auth);
  }

  resetPassword(email: string) {
    return sendPasswordResetEmail(this.auth, email.trim().toLowerCase());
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