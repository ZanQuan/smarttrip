// Service: cần Auth + Firestore Emulator
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore } from '@angular/fire/firestore';
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDoc, getFirestore, GeoPoint, setDoc } from 'firebase/firestore';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../src/app/services/auth.service';
import { PlaceService } from '../../src/app/services/place.service';
import { TripViewService } from '../../src/app/services/trip-view.service';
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
    { provide: TripService, useFactory: () => runInInjectionContext(injector, () => new TripService()), deps: [] },
  ],
});
const make = <T>(Service: new () => T) => runInInjectionContext(injector, () => new Service());

beforeEach(async () => {
  await auth.signOut();
  // Xóa sạch dữ liệu Emulator trước mỗi test
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  await fetch(`http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
});


const hours = Object.fromEntries(['mon','tue','wed','thu','fri','sat','sun'].map((d) => [d, { open: '07:00', close: '22:00' }]));

// Nạp địa điểm (Rules không cho app tự ghi places)
async function seed(list: { id: string; [k: string]: unknown }[]) {
  const env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const { id, ...o } of list) {
      await setDoc(doc(ctx.firestore(), 'places', id), {
        placeId: id, name: id, nameNormalized: id, city: 'Đà Lạt', cityNormalized: 'da lat',
        category: 'ATTRACTION', tags: [], location: new GeoPoint(11.94, 108.45), avgPriceVnd: 100000,
        durationMinutes: 60, openingHours: hours, isIndoor: false, ratingAvg: 4, status: 'ACTIVE', ...o,
      });
    }
  });
  await env.cleanup();
}

const input = (o = {}) => ({
  title: 'T', city: 'Đà Lạt', startDate: '2027-01-20', endDate: '2027-01-22',
  travelers: 3, budget: 6000000, preferences: [], ...o,
}) as any;
const login = () => make(AuthService).register('Owner', 'owner@test.vn', 'Test@1234');

// Giả lập API thời tiết, các request khác (Emulator) vẫn đi bình thường
const realFetch = globalThis.fetch;
function weather(handler: (init?: RequestInit) => Promise<Response>) {
  vi.stubGlobal('fetch', (url: any, init?: RequestInit) =>
    String(url).includes('open-meteo') ? handler(init) : realFetch(url, init));
}
const forecast = (rain: number, date = '2027-01-20') => async () => new Response(JSON.stringify({
  daily: { time: [date], precipitation_probability_max: [rain], temperature_2m_max: [24], temperature_2m_min: [15] },
}));
afterEach(() => vi.unstubAllGlobals());

describe('Tìm địa điểm', () => {
  beforeEach(() => seed([
    { id: 'ho xuan huong' },
    { id: 'an', status: 'HIDDEN' },
    { id: 'gan', location: new GeoPoint(11.94 + 1.99 / 111.195, 108.45) },
    { id: 'xa', location: new GeoPoint(11.94 + 2.01 / 111.195, 108.45) },
  ]));
  const find = async (city: string, f = {}) => (await make(PlaceService).search(city, f)).map((p) => p.placeId);
  const near = { near: { lat: 11.94, lng: 108.45, maxKm: 2 } };

  it('BE-YC2-SEARCH-01: tìm có dấu', async () => expect(await find('Đà Lạt')).toContain('ho xuan huong'));
  it('BE-YC2-SEARCH-02: tìm không dấu', async () => expect(await find('da lat')).toContain('ho xuan huong'));
  it('BE-YC2-SEARCH-03: thừa khoảng trắng, viết hoa', async () => expect(await find('  DA LAT ')).toContain('ho xuan huong'));
  it('BE-YC2-SEARCH-04: ký tự đặc biệt', async () => expect(await find('Đà Lạt', { keyword: '@#$%^&*' })).toEqual([]));
  it('BE-YC2-SEARCH-05: chuỗi 5.000 ký tự', async () => {
    await expect(make(PlaceService).search('Đà Lạt', { keyword: 'a'.repeat(5000) })).resolves.toBeDefined();
  });
  it('BE-YC2-SEARCH-06: chuỗi script', async () => expect(await find('Đà Lạt', { keyword: '<script>alert(1)</script>' })).toEqual([]));
  it('BE-YC3-PLACE-03: không trả địa điểm HIDDEN', async () => expect(await find('Đà Lạt')).not.toContain('an'));
  it('BE-YC3-PLACE-05: cách 1,99 km có trong kết quả', async () => expect(await find('Đà Lạt', near)).toContain('gan'));
  it('BE-YC3-PLACE-06: cách 2,01 km không có', async () => expect(await find('Đà Lạt', near)).not.toContain('xa'));
});

describe('Sinh lịch với thời tiết', () => {
  beforeEach(async () => {
    await seed([{ id: 'ngoai', ratingAvg: 4.5 }, { id: 'trong', isIndoor: true }]);
    await login();
  });
  const generate = async () => {
    const service = make(TripService);
    return service.generate(await service.create(input()));
  };

  it('BE-YC4-PLAN-05: mưa 59% không ưu tiên trong nhà', async () => {
    weather(forecast(59));
    expect((await generate()).plan[0][0].placeId).toBe('ngoai');
  });
  it.each([['BE-YC4-PLAN-06', 60], ['BE-YC4-PLAN-07', 72]])('%s: mưa nhiều (%i) ưu tiên trong nhà', async (_id, rain) => {
    weather(forecast(rain as number));
    expect((await generate()).plan[0][0].placeId).toBe('trong');
  });
  it('BE-YC4-PLAN-08: thời tiết quá 5 giây vẫn sinh lịch', async () => {
    weather((init) => new Promise((_, reject) =>
      init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason))));
    expect((await generate()).plan.flat().length).toBeGreaterThan(0);
  });
  it('BE-YC4-PLAN-09: thời tiết lỗi 500 vẫn sinh lịch', async () => {
    weather(async () => new Response('', { status: 500 }));
    expect((await generate()).plan.flat().length).toBeGreaterThan(0);
  });
  it('BE-YC4-PLAN-10: ngoài tầm dự báo vẫn sinh lịch', async () => {
    weather(forecast(90, '2026-01-01'));
    expect((await generate()).plan.flat().length).toBeGreaterThan(0);
  });
});

describe('Lộ trình', () => {
  beforeEach(login);
  const days = (id: string) => make(TripViewService).getDays(id);

  it('BE-YC4-PLAN-13: tạo 1 trip DRAFT và đủ số ngày', async () => {
    const id = await make(TripService).create(input());
    expect((await make(TripService).get(id))!.status).toBe('DRAFT');
    expect(await days(id)).toHaveLength(3);
  });
  it('BE-YC4-PLAN-19: chuyến 15 ngày bị từ chối', async () => {
    await expect(make(TripService).create(input({ endDate: '2027-02-03' }))).rejects.toThrow();
  });
  it('BE-YC5-VIEW-01: days sắp theo dayIndex', async () => {
    const id = await make(TripService).create(input({ endDate: '2027-01-31' }));
    expect((await days(id)).map((d) => d.dayIndex)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
  });
  it('BE-YC8-MYTRIP-01: chỉ thấy chuyến của mình', async () => {
    await make(TripService).create(input());
    await auth.signOut();
    await make(AuthService).register('B', 'b@test.vn', 'Test@1234');
    expect(await make(TripService).listMine()).toEqual([]);
  });
});
