import type { Place } from '../models/place.model';
import { planTrip } from './planner';

// Lập lộ trình nằm trong ngân sách. Vượt thì thử lại chỉ với địa điểm vừa túi tiền,
// vẫn vượt thì báo lỗi (chưa ghi gì vào database).
export function fitPlan(places: Place[], days: number, travelers: number,
  budget: number, preferences: string[], rainy: boolean[] = []) {
  const total = (plan: ReturnType<typeof planTrip>) =>
    plan.flat().reduce((s, i) => s + i.estimatedCost, 0);

  const first = planTrip(places, days, travelers, budget, preferences, rainy);
  if (budget <= 0 || total(first) <= budget) return first;

  const cap = budget / (travelers * days);
  const cheap = planTrip(places.filter((p) => p.avgPriceVnd <= cap),
    days, travelers, budget, preferences, rainy);
  // không cắt bữa ăn để cho vừa ngân sách
  const meals = (plan: ReturnType<typeof planTrip>) =>
    plan.flat().filter((i) => i.category === 'RESTAURANT').length;
  if (cheap.every((d) => d.length > 0) && meals(cheap) >= meals(first) &&
    total(cheap) <= budget) return cheap;

  const money = (n: number) => n.toLocaleString('vi-VN') + 'đ';
  throw new Error(`Không thể tạo lộ trình: chi phí ước tính ${money(total(first))} ` +
    `vượt ngân sách ${money(budget)}. Hãy tăng ngân sách, giảm số ngày hoặc số người.`);
}