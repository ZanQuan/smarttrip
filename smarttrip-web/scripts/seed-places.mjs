import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, GeoPoint } from 'firebase-admin/firestore';

const key = JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'));
initializeApp({ credential: cert(key) });
const db = getFirestore();

const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// id, tên, lat, lng, nhãn, số phút, trong nhà
const places = [
  ['dl-lam-vien', 'Quảng trường Lâm Viên', 11.9386, 108.4453, ['CHECKIN'], 45, false],
  ['dl-ho-xuan-huong', 'Hồ Xuân Hương', 11.9416, 108.4453, ['NATURE', 'RELAX'], 60, false],
  ['dl-ga-da-lat', 'Ga Đà Lạt', 11.9416, 108.4546, ['CULTURE', 'CHECKIN'], 60, false],
  ['dl-cho-da-lat', 'Chợ Đà Lạt', 11.9429, 108.4369, ['FOOD'], 90, false],
  ['dl-truc-lam', 'Thiền viện Trúc Lâm', 11.9036, 108.4354, ['CULTURE', 'NATURE'], 90, false],
];

for (const [id, name, lat, lng, tags, minutes, isIndoor] of places) {
  await db.collection('places').doc(id).set({
    placeId: id, name, nameNormalized: normalize(name),
    city: 'Đà Lạt', cityNormalized: normalize('Đà Lạt'),
    category: 'ATTRACTION', tags, location: new GeoPoint(lat, lng),
    address: 'Đà Lạt, Lâm Đồng', images: [],
    avgPriceVnd: 0, priceLevel: 0, durationMinutes: minutes,
    openingHours: null, isIndoor,
    ratingAvg: 0, ratingCount: 0, status: 'ACTIVE',
  });
  console.log('Đã thêm', name);
}