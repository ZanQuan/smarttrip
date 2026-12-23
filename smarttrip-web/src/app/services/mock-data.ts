import type { Place } from '../models/place.model';

export type PlaceCard = Pick<
  Place,
  'placeId' | 'name' | 'city' | 'category' | 'address' | 'images' | 'avgPriceVnd' | 'ratingAvg'
>;

export const MOCK_PLACES: PlaceCard[] = [
  {
    placeId: 'p1',
    name: 'Hồ Xuân Hương',
    city: 'Đà Lạt',
    category: 'ATTRACTION',
    address: 'Phường 1, Đà Lạt',
    images: ['https://picsum.photos/seed/xuanhuong/400/240'],
    avgPriceVnd: 0,
    ratingAvg: 4.6,
  },
  {
    placeId: 'p2',
    name: 'Chợ đêm Đà Lạt',
    city: 'Đà Lạt',
    category: 'RESTAURANT',
    address: 'Nguyễn Thị Minh Khai, Đà Lạt',
    images: ['https://picsum.photos/seed/chodem/400/240'],
    avgPriceVnd: 30000,
    ratingAvg: 4.4,
  },
  {
    placeId: 'p3',
    name: 'Thung lũng Tình Yêu',
    city: 'Đà Lạt',
    category: 'ATTRACTION',
    address: 'Phù Đổng Thiên Vương, Đà Lạt',
    images: ['https://picsum.photos/seed/tinhyeu/400/240'],
    avgPriceVnd: 100000,
    ratingAvg: 4.2,
  },
];