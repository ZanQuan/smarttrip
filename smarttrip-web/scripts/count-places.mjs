import { readFileSync } from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const key = JSON.parse(readFileSync('D:/code/serviceAccountKey.json', 'utf8'));
initializeApp({ credential: cert(key) });

const snap = await getFirestore().collection('places').get();
const count = {};
for (const d of snap.docs) {
  const p = d.data();
  const k = `${p.cityNormalized} | ${p.status}`;
  count[k] = (count[k] ?? 0) + 1;
}
console.table(count);