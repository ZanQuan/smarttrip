import { Injectable, inject } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import {
  Firestore, collection, doc, getDocs, query, where, setDoc, deleteDoc, serverTimestamp,
} from '@angular/fire/firestore';

export interface Review {
  reviewId: string;
  placeId: string;
  userId: string;
  userName: string;
  rating: number; // 1..5
  comment: string;
}

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private db = inject(Firestore);
  private auth = inject(Auth);

  private get user() {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Bạn cần đăng nhập');
    return u;
  }

  // mỗi người 1 đánh giá cho 1 địa điểm, gửi lại là sửa
  async save(placeId: string, rating: number, comment: string) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new Error('Điểm đánh giá từ 1 đến 5');
    }
    if (comment.trim().length > 500) throw new Error('Nhận xét tối đa 500 ký tự');
    const user = this.user;
    const reviewId = `${placeId}_${user.uid}`;
    await setDoc(doc(this.db, 'reviews', reviewId), {
      reviewId, placeId, userId: user.uid,
      userName: user.displayName ?? 'Ẩn danh',
      rating, comment: comment.trim(),
      updatedAt: serverTimestamp(),
    });
  }

  async list(placeId: string) {
    const snap = await getDocs(query(
      collection(this.db, 'reviews'), where('placeId', '==', placeId)));
    const reviews = snap.docs.map((d) => d.data() as Review);
    const average = reviews.length
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    return { reviews, average, count: reviews.length };
  }

  remove(placeId: string) {
    return deleteDoc(doc(this.db, 'reviews', `${placeId}_${this.user.uid}`));
  }
}