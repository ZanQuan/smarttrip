// Kiểm thử Security Rules: CẦN Firestore Emulator
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

let env: RulesTestEnvironment;
beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-smarttrip',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  // Tạo dữ liệu nền, bỏ qua Rules
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/owner'), { role: 'MEMBER' });
    await setDoc(doc(db, 'places/active'), { status: 'ACTIVE' });
    await setDoc(doc(db, 'places/hidden'), { status: 'HIDDEN' });
    await setDoc(doc(db, 'trips/t1'), { ownerId: 'owner', isPublic: false, budget: 1000000, travelers: 3 });
  });
});

const guest = () => env.unauthenticatedContext().firestore();
const as = (uid: string) => env.authenticatedContext(uid).firestore();

describe('users', () => {
  it('BE-YC1-REG-07: không tự tạo hồ sơ role=ADMIN', () =>
    assertFails(setDoc(doc(as('new'), 'users/new'), { role: 'ADMIN' })));
  it('BE-YC1-REG-08: không tự nâng quyền', () =>
    assertFails(updateDoc(doc(as('owner'), 'users/owner'), { role: 'ADMIN' })));
});

describe('places', () => {
  it('Guest đọc được địa điểm ACTIVE', () => assertSucceeds(getDoc(doc(guest(), 'places/active'))));
  it('Guest không đọc được địa điểm HIDDEN', () => assertFails(getDoc(doc(guest(), 'places/hidden'))));
  it('Member không được ghi địa điểm', () =>
    assertFails(setDoc(doc(as('owner'), 'places/x'), { status: 'ACTIVE' })));
});

describe('trips', () => {
  it('Owner đọc được', () => assertSucceeds(getDoc(doc(as('owner'), 'trips/t1'))));
  it('Người ngoài không đọc được trip riêng tư', () => assertFails(getDoc(doc(as('other'), 'trips/t1'))));
  it('Guest không đọc được trip riêng tư', () => assertFails(getDoc(doc(guest(), 'trips/t1'))));
  it('Không cho ngân sách âm', () => assertFails(updateDoc(doc(as('owner'), 'trips/t1'), { budget: -1 })));
  it('Không cho 0 người', () => assertFails(updateDoc(doc(as('owner'), 'trips/t1'), { travelers: 0 })));
  it('Không cho khoản chi 0 đồng', () =>
    assertFails(setDoc(doc(as('owner'), 'trips/t1/expenses/e1'), { amount: 0 })));
  it('Cho khoản chi 1 đồng', () =>
    assertSucceeds(setDoc(doc(as('owner'), 'trips/t1/expenses/e1'), { amount: 1 })));
});
