// Phân quyền: cần Firestore Emulator
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { addDoc, collection, deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-smarttrip',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env?.cleanup());

const trip = { ownerId: 'owner', isPublic: false, budget: 1000000, travelers: 3, sharedWith: {} };
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/owner'), { role: 'MEMBER' });
    await setDoc(doc(db, 'places/active'), { status: 'ACTIVE' });
    await setDoc(doc(db, 'places/hidden'), { status: 'HIDDEN' });
    await setDoc(doc(db, 'trips/private'), trip);
    await setDoc(doc(db, 'trips/public'), { ...trip, isPublic: true, isTemplate: true });

    await setDoc(doc(db, 'publicTrips/public'), { ownerId: 'owner' });
    await setDoc(doc(db, 'trips/private/days/day_1'), { items: [] });
    await setDoc(doc(db, 'trips/private/expenses/e1'), { amount: 1000 });
    await setDoc(doc(db, 'trips/public/expenses/e1'), { amount: 1000 });
    await setDoc(doc(db, 'reviews/p_owner'), { userId: 'owner', placeId: 'p', rating: 4 });
  });
});

const guest = () => env.unauthenticatedContext().firestore();
const as = (uid: string) => env.authenticatedContext(uid).firestore();
const review = (uid: string, rating: number) => ({ userId: uid, placeId: 'p', rating });

describe('Ma trận phân quyền', () => {
  it('BE-SEC-RBAC-01: Guest đọc địa điểm và mẫu công khai', async () => {
    await assertSucceeds(getDoc(doc(guest(), 'places/active')));
    await assertSucceeds(getDoc(doc(guest(), 'publicTrips/public')));
  });
  it('BE-SEC-RBAC-02: Member đọc địa điểm và mẫu công khai', async () => {
    await assertSucceeds(getDoc(doc(as('other'), 'places/active')));
    await assertSucceeds(getDoc(doc(as('other'), 'publicTrips/public')));
  });
  it('BE-SEC-RBAC-07: Guest không tạo được lộ trình', () =>
    assertFails(addDoc(collection(guest(), 'trips'), trip)));
  it('BE-SEC-RBAC-08: Member tạo được lộ trình của mình', () =>
    assertSucceeds(addDoc(collection(as('other'), 'trips'), { ...trip, ownerId: 'other' })));
  it('BE-SEC-RBAC-13: Guest không xem lịch riêng tư', () => assertFails(getDoc(doc(guest(), 'trips/private/days/day_1'))));
  it('BE-SEC-RBAC-14: người ngoài không xem lịch riêng tư', () => assertFails(getDoc(doc(as('other'), 'trips/private/days/day_1'))));
  it('BE-SEC-RBAC-19: Guest không sửa điểm dừng', () => assertFails(updateDoc(doc(guest(), 'trips/private/days/day_1'), { items: [1] })));
  it('BE-SEC-RBAC-20: người ngoài không sửa điểm dừng', () => assertFails(updateDoc(doc(as('other'), 'trips/private/days/day_1'), { items: [1] })));
  it('BE-SEC-RBAC-25: Guest không xem ngân sách', () => assertFails(getDoc(doc(guest(), 'trips/private/expenses/e1'))));
  it('BE-SEC-RBAC-26: người ngoài không xem ngân sách', () => assertFails(getDoc(doc(as('other'), 'trips/private/expenses/e1'))));
  it('BE-SEC-RBAC-31: Guest không ghi khoản chi', () => assertFails(setDoc(doc(guest(), 'trips/private/expenses/e2'), { amount: 1 })));
  it('BE-SEC-RBAC-32: người ngoài không ghi khoản chi', () => assertFails(setDoc(doc(as('other'), 'trips/private/expenses/e2'), { amount: 1 })));
  it('BE-SEC-RBAC-43: Guest không đổi trạng thái, chia sẻ, xóa', async () => {
    await assertFails(updateDoc(doc(guest(), 'trips/private'), { isPublic: true }));
    await assertFails(deleteDoc(doc(guest(), 'trips/private')));
  });
  it('BE-SEC-RBAC-44: người ngoài không đổi trạng thái, chia sẻ, xóa', async () => {
    await assertFails(updateDoc(doc(as('other'), 'trips/private'), { isPublic: true }));
    await assertFails(deleteDoc(doc(as('other'), 'trips/private')));
  });
  it('BE-SEC-RBAC-49: Guest không đánh giá', () => assertFails(setDoc(doc(guest(), 'reviews/p_x'), review('x', 5))));
  it('BE-SEC-RBAC-50: Member đánh giá được', () => assertSucceeds(setDoc(doc(as('other'), 'reviews/p_other'), review('other', 5))));
  it('BE-SEC-RBAC-55: Guest không quản trị địa điểm', () => assertFails(setDoc(doc(guest(), 'places/x'), { status: 'ACTIVE' })));
  it('BE-SEC-RBAC-56: Member không quản trị địa điểm', () => assertFails(setDoc(doc(as('other'), 'places/x'), { status: 'ACTIVE' })));
});

describe('Ràng buộc dữ liệu và riêng tư', () => {
  it('BE-YC3-DETAIL-02: không đọc địa điểm HIDDEN', () => assertFails(getDoc(doc(as('other'), 'places/hidden'))));
  it('BE-YC3-FAV-04: không ghi hồ sơ người khác', () => assertFails(updateDoc(doc(as('other'), 'users/owner'), { favoritePlaceIds: ['p'] })));
  it('BE-YC4-PLAN-15: ownerId khác người tạo bị chặn', () => assertFails(addDoc(collection(as('other'), 'trips'), trip)));
  it('BE-YC4-PLAN-16: ngân sách âm bị chặn', () => assertFails(addDoc(collection(as('owner'), 'trips'), { ...trip, budget: -1 })));
  it('BE-YC4-PLAN-17: 0 người bị chặn', () => assertFails(addDoc(collection(as('owner'), 'trips'), { ...trip, travelers: 0 })));
  it('BE-YC4-PLAN-18: 51 người bị chặn', () => assertFails(addDoc(collection(as('owner'), 'trips'), { ...trip, travelers: 51 })));
  it('BE-YC5-VIEW-03: người ngoài không đọc days', () => assertFails(getDoc(doc(as('other'), 'trips/private/days/day_1'))));
  it('BE-YC5-DND-04: người ngoài không ghi days', () => assertFails(updateDoc(doc(as('other'), 'trips/private/days/day_1'), { items: [] })));
  it('BE-YC7-BUD-03: người ngoài không đọc khoản chi', () => assertFails(getDoc(doc(as('other'), 'trips/private/expenses/e1'))));
  it('BE-YC7-SPLIT-09: chủ chuyến ghi khoản chi được', () => assertSucceeds(setDoc(doc(as('owner'), 'trips/private/expenses/e2'), { amount: 5 })));
  it('BE-YC8-SHARE-02: trip công khai không lộ khoản chi', () => assertFails(getDoc(doc(as('other'), 'trips/public/expenses/e1'))));
  it('BE-YC8-SHARE-05: trip công khai không lộ sharedWith', () => assertFails(getDoc(doc(as('other'), 'trips/public'))));
  it('BE-YC8-SHARE-07: không đọc trip riêng tư', () => assertFails(getDoc(doc(as('other'), 'trips/private'))));
  it('BE-YC8-SHARE-08: không ghi days trip công khai', () => assertFails(setDoc(doc(as('other'), 'trips/public/days/day_1'), { items: [] })));
  it('BE-YC8-REVIEW-04: không sửa đánh giá người khác', () => assertFails(updateDoc(doc(as('other'), 'reviews/p_owner'), { rating: 1 })));
  it('BE-YC8-REVIEW-05: rating 0 bị chặn', () => assertFails(setDoc(doc(as('other'), 'reviews/p_other'), review('other', 0))));
  it('BE-YC8-REVIEW-06: rating 6 bị chặn', () => assertFails(setDoc(doc(as('other'), 'reviews/p_other'), review('other', 6))));
  it('BE-YC8-REVIEW-07: sửa rating thành 6 bị chặn', () => assertFails(updateDoc(doc(as('owner'), 'reviews/p_owner'), { rating: 6 })));
  it('BE-YC9-PROF-02: không ghi hồ sơ người khác', () => assertFails(updateDoc(doc(as('other'), 'users/owner'), { displayName: 'x' })));
  it('BE-YC9-PROF-03: không ghi avatar người khác', () => assertFails(updateDoc(doc(as('other'), 'users/owner'), { avatar: 'x' })));
  it('BE-YC9-PROF-04: không đọc hồ sơ người khác', () => assertFails(getDoc(doc(as('other'), 'users/owner'))));
});
