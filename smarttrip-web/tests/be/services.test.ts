// Kiểm thử Service thật của app: CẦN Auth + Firestore Emulator
import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from 'firebase/firestore';
import { beforeEach, describe, expect, it } from 'vitest';

import { AuthService } from '../../src/app/services/auth.service';
import { PlaceService } from '../../src/app/services/place.service';
import { TripService } from '../../src/app/services/trip.service';
import { WeatherService } from '../../src/app/services/weather.service';

const PROJECT = 'demo-smarttrip';
const app = initializeApp({ projectId: PROJECT, apiKey: 'fake-key' });
const auth = getAuth(app);
const db = getFirestore(app);
connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
connectFirestoreEmulator(db, '127.0.0.1', 8080);

const injector = Injector.create({
  providers: [
    { provide: Auth, useValue: auth },
    { provide: Firestore, useValue: db },
    { provide: PlaceService, useFactory: () => new PlaceService(), deps: [] },
    { provide: WeatherService, useFactory: () => new WeatherService(), deps: [] },
  ],
});
const make = <T>(Service: new () => T) => runInInjectionContext(injector, () => new Service());

beforeEach(async () => {
  await auth.signOut();
  // Xóa sạch dữ liệu Emulator trước mỗi test
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
});

describe('AuthService', () => {
  it('BE-YC1-REG-01: tạo hồ sơ sau đăng ký', async () => {
    const user = await make(AuthService).register('Nguyễn An', 'an@test.vn', 'Test@1234');
    const data = (await getDoc(doc(db, 'users', user.uid))).data()!;
    expect(data).toMatchObject({ role: 'MEMBER', language: 'vi', displayName: 'Nguyễn An' });
    expect(data['theme']).toBe('light'); // theo SRS
  });

  it('BE-YC1-REG-02: chuẩn hóa email', async () => {
    const user = await make(AuthService).register('An', '  AN@Test.VN ', 'Test@1234');
    expect(user.email).toBe('an@test.vn');
  });

  it('BE-YC1-REG-03: từ chối email trùng', async () => {
    const service = make(AuthService);
    await service.register('An', 'an@test.vn', 'Test@1234');
    await expect(service.register('An', 'an@test.vn', 'Test@1234'))
      .rejects.toMatchObject({ code: 'auth/email-already-in-use' });
  });
});

describe('TripService.create', () => {
  const trip = (endDate: string) => ({
    title: 'Đà Lạt', city: 'Đà Lạt', startDate: '2027-01-01', endDate,
    travelers: 3, budget: 6000000, preferences: [],
  }) as any;

  beforeEach(async () => {
    await make(AuthService).register('Owner', 'owner@test.vn', 'Test@1234');
  });

  it.each(['2027-01-01', '2027-01-14'])('chấp nhận ngày về %s', async (end) => {
    await expect(make(TripService).create(trip(end))).resolves.toBeTruthy();
  });
  it.each(['2026-12-31', '2027-01-15'])('từ chối ngày về %s', async (end) => {
    await expect(make(TripService).create(trip(end))).rejects.toThrow('1 đến 14 ngày');
  });
});
