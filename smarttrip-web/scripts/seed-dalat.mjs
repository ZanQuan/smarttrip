import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, GeoPoint } from 'firebase-admin/firestore';
import ts from 'typescript';

// đọc file .ts: bỏ các dòng import rồi chuyển sang JavaScript
const source = readFileSync(new URL('./data/dalat-places-2026_seed.ts', import.meta.url), 'utf8')
  .replace(/^import .*$/gm, '');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const exported = {};
new Function('exports', 'GeoPoint', js)(exported, GeoPoint);

const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[đĐ]/g, 'd').toLowerCase().trim();

// thêm nhãn sở thích mà thuật toán đang dùng
const MAP = {
  NATURE: ['THIEN_NHIEN', 'THAC_NUOC', 'HOA'],
  CULTURE: ['LICH_SU', 'KIEN_TRUC', 'VAN_HOA', 'TAM_LINH', 'BAO_TANG'],
  FOOD: ['AM_THUC', 'MON_VIET', 'NUONG', 'LAU', 'BUFFET', 'BBQ'],
  CHECKIN: ['CHECK_IN'],
  RELAX: ['NGHI_DUONG', 'DI_DAO', 'YEN_TINH'],
};

const places = exported.DALAT_PLACES_2026.map((p) => ({
  ...p,
  nameNormalized: normalize(p.name),
  tags: [...new Set([...p.tags,
    ...Object.keys(MAP).filter((k) => MAP[k].some((t) => p.tags.includes(t)))])],
  images: p.images.filter((url) => !url.includes('place-placeholder')),
}));

console.log('Số địa điểm:', places.length);
if (process.argv.includes('--dry')) process.exit(0);

const key = JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'));
initializeApp({ credential: cert(key) });
const db = getFirestore();
const batch = db.batch();
places.forEach((p) => batch.set(db.collection('places').doc(p.placeId), p));

// ẩn các địa điểm mẫu cũ (mã dl-...), không xóa
if (process.argv.includes('--hide-old')) {
  const old = await db.collection('places').get();
  old.docs.filter((d) => d.id.startsWith('dl-'))
    .forEach((d) => batch.update(d.ref, { status: 'HIDDEN' }));
}
await batch.commit();
console.log('Đã nạp xong', places.length, 'địa điểm');