
const POOLS: Record<string, [prefix: string, names: string[]]> = {
  'Đà Lạt': ['dalat', ['ho-xuan-huong', 'vuon-hoa', 'ga-da-lat', 'quang-truong-lam-vien', 'datanla', 'nha-tho-con-ga']],
  'Đà Nẵng': ['dn-city', ['cau-rong', 'my-khe', 'ba-na', 'linh-ung', 'ngu-hanh-son', 'hai-van', 'asia-park']],
  'Hội An': ['ha-city', ['chua-cau', 'pho-co', 'an-bang', 'rung-dua', 'tra-que', 'an-hoi']],
  'Phú Quốc': ['pq-city', ['bai-sao', 'bai-khem', 'hon-thom', 'dinh-cau', 'bai-dai', 'ganh-dau-cape', 'town']],
};


const SALT = Math.floor(Math.random() * 1000);


export function cityImage(city: string, seed = city): string | null {
  const pool = POOLS[city];
  if (!pool) return null;
  const [prefix, names] = pool;
  let hash = SALT;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `url('assets/images/places/${prefix}-${names[hash % names.length]}.jpg')`;
}