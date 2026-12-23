import type { Place } from '../models/place.model';

export const MOCK_PLACES: Place[] = [
  {
    id: 'p1',
    name: 'Hồ Xuân Hương',
    city: 'Đà Lạt',
    category: 'nature',
    description: 'Hồ trung tâm thành phố, đi dạo buổi sáng rất đẹp.',
    imageUrl: 'https://picsum.photos/seed/xuanhuong/400/240',
    rating: 4.6,
    priceFrom: 0,
  },
  {
    id: 'p2',
    name: 'Chợ đêm Đà Lạt',
    city: 'Đà Lạt',
    category: 'food',
    description: 'Ăn vặt, đồ lưu niệm, nhiều món địa phương.',
    imageUrl: 'https://picsum.photos/seed/chodem/400/240',
    rating: 4.4,
    priceFrom: 30000,
  },
  {
    id: 'p3',
    name: 'Thung lũng Tình Yêu',
    city: 'Đà Lạt',
    category: 'nature',
    description: 'Khu cảnh quan có hoa, đồi thông và hồ nước.',
    imageUrl: 'https://picsum.photos/seed/tinhyeu/400/240',
    rating: 4.2,
    priceFrom: 100000,
  },
];