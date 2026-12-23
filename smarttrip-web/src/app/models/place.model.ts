export interface Place {
  id: string;
  name: string;
  city: string;
  category: 'food' | 'nature' | 'culture' | 'resort' | 'adventure';
  description: string;
  imageUrl: string;
  rating: number;
  priceFrom: number; // VND
}