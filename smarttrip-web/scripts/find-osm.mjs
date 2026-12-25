// Dò tọa độ trên OpenStreetMap (Overpass) rồi ghi đề xuất ra scripts/coords.txt để duyệt.
// Không ghi gì vào Firestore. Chạy: node scripts/find-osm.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const out = new URL('./coords.txt', import.meta.url);
if (existsSync(out)) throw new Error('Đã có coords.txt, hãy đổi tên file cũ trước');

const clean = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[đĐ]/g, 'd').toLowerCase()
  .replace(/\([^)]*\)/g, ' ')                       // bỏ phần trong ngoặc
  .replace(/da lat|da nang|hoi an|phu quoc/g, ' ')  // bỏ tên thành phố
  .split(/[^a-z0-9]+/).filter(Boolean);

// khớp khi mọi từ của tên ngắn hơn (ít nhất 2 từ) đều có trong tên dài hơn
const same = (a, b) => {
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  if (!s.length) return false;
  if (s.join(' ') === l.join(' ')) return true;
  return s.length >= 2 && s.every((w) => l.includes(w));
};

const km = (a, b) => Math.hypot(a.lat - b.lat,
  (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180)) * 111;

initializeApp({ credential: cert(JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'))) });
const places = (await getFirestore().collection('places').where('status', '==', 'ACTIVE').get())
  .docs.map((d) => d.data())
  .map((p) => ({ name: p.name, city: p.cityNormalized, lat: p.location.latitude, lng: p.location.longitude }));

const lines = ['# Kiểm tra từng nơi trên Google Maps, đúng thì xóa dấu # ở đầu dòng tọa độ'];
for (const city of [...new Set(places.map((p) => p.city))]) {
  const mine = places.filter((p) => p.city === city);
  const lats = mine.map((p) => p.lat), lngs = mine.map((p) => p.lng);
  const box = [Math.min(...lats) - 0.05, Math.min(...lngs) - 0.05,
    Math.max(...lats) + 0.05, Math.max(...lngs) + 0.05].join(',');
  const query = `[out:json][timeout:90];(${['tourism', 'amenity', 'historic', 'natural', 'leisure', 'man_made']
    .map((k) => `nwr["name"]["${k}"](${box});`).join('')});out center tags;`;

  console.log('Đang dò', city, '...');
  // máy chủ công cộng hay ngắt kết nối: thử lại tối đa 3 lần
  let elements = null;
  for (let i = 1; i <= 3 && !elements; i++) {
    try {
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'User-Agent': 'SmartTrip-student-project' },
        body: new URLSearchParams({ data: query }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      elements = (await res.json()).elements;
    } catch (e) {
      console.log(`Lần ${i} lỗi: ${e.cause?.code ?? e.message}`);
      if (i < 3) await new Promise((r) => setTimeout(r, 20000));
    }
  }
  if (!elements) { lines.push(`# CHƯA DÒ ĐƯỢC: ${city}`); continue; }
  const osm = elements.map((e) => ({
    lat: e.lat ?? e.center.lat,
    lng: e.lon ?? e.center.lon,
    label: e.tags.name,
    names: [e.tags.name, e.tags['name:vi'], e.tags['name:en']].filter(Boolean).map(clean),
  }));

  for (const p of mine) {
    const words = clean(p.name);
    const hits = osm.filter((o) => o.names.some((n) => same(words, n)))
      .map((o) => ({ ...o, d: km(p, o) }))
      .sort((a, b) => a.d - b.d).slice(0, 3);
    if (!hits.length) { lines.push(`# KHÔNG CÓ TRÊN OSM: ${p.name}`); continue; }
    if (hits[0].d < 0.1) continue; // đã gần đúng (dưới 100 m)
    for (const h of hits) {
      lines.push(`# OSM "${h.label}", lệch ${h.d.toFixed(1)} km: https://www.google.com/maps?q=${h.lat},${h.lng}`);
      lines.push(`#${p.name} | ${h.lat}, ${h.lng}`);
    }
  }
  await new Promise((r) => setTimeout(r, 5000));
}
writeFileSync(out, lines.join('\n') + '\n', 'utf8');
console.log('Đã ghi scripts/coords.txt, hãy mở ra duyệt');