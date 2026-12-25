// Sửa tọa độ địa điểm theo file scripts/coords.txt, mỗi dòng:
//   Tên địa điểm | vĩ độ, kinh độ
// Chạy thử: node scripts/fix-coords.mjs --dry   |   Cập nhật: node scripts/fix-coords.mjs
import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, GeoPoint } from 'firebase-admin/firestore';

const rows = readFileSync(new URL('./coords.txt', import.meta.url), 'utf8')
  .split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
  .map((line) => {
    const [name, pair = ''] = line.split('|').map((s) => s.trim());
    const [lat, lng] = pair.split(',').map(Number);
    // chỉ nhận tọa độ nằm trong Việt Nam, tránh gõ nhầm hoặc đảo thứ tự
    if (!(lat > 8 && lat < 24 && lng > 102 && lng < 110)) {
      throw new Error(`Dòng sai: ${line}`);
    }
    return { name, lat, lng };
  });

initializeApp({ credential: cert(JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'))) });
const db = getFirestore();
const all = (await db.collection('places').get()).docs;

for (const { name, lat, lng } of rows) {
  const found = all.filter((d) => d.data().name.normalize('NFC') === name.normalize('NFC'));
  if (!found.length) { console.log('KHÔNG CÓ TÊN NÀY |', name); continue; }
  for (const doc of found) {
    const old = doc.data().location;
    console.log(`${name}: ${old.latitude}, ${old.longitude} -> ${lat}, ${lng}`);
    // chỉ đổi tọa độ, giữ nguyên ảnh và đánh giá
    if (!process.argv.includes('--dry')) await doc.ref.update({ location: new GeoPoint(lat, lng) });
  }
}
console.log('Xong', rows.length, 'dòng');