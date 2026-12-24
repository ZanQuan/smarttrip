import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore, doc, getDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp,
} from '@angular/fire/firestore';

export interface ProfileUpdate {
  displayName?: string;
  language?: 'vi' | 'en';
  theme?: 'light' | 'dark';
  defaultPreferences?: string[];
  notifySettings?: { tripReminder: boolean; shareInvite: boolean; groupUpdate: boolean };
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private db = inject(Firestore);
  private auth = inject(Auth);

  private get ref() {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Bạn cần đăng nhập');
    return doc(this.db, 'users', u.uid);
  }

  async get() {
    return (await getDoc(this.ref)).data() ?? null;
  }

  update(data: ProfileUpdate) {
    return updateDoc(this.ref, { ...data, updatedAt: serverTimestamp() });
  }

  setFavorite(placeId: string, favorite: boolean) {
    return updateDoc(this.ref, {
      favoritePlaceIds: favorite ? arrayUnion(placeId) : arrayRemove(placeId),
      updatedAt: serverTimestamp(),
    });
  }
}