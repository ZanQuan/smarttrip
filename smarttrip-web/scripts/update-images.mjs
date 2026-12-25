import { readFileSync, readdirSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const key = JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'));
initializeApp({ credential: cert(key) });
const db = getFirestore();

const files = readdirSync('src/assets/images/places')
  .filter((f) => /\.(webp|jpe?g|png)$/i.test(f));

for (const file of files) {
  const id = file.replace(/\.[^.]+$/, '');
  const ref = db.collection('places').doc(id);
  if (!(await ref.get()).exists) {
    console.log('Sai tên, không có địa điểm:', file);
    continue;
  }
  await ref.update({ images: [`/assets/images/places/${file}`] });
  console.log('Đã gắn ảnh:', id);
}
console.log('Xong, đã xét', files.length, 'ảnh');