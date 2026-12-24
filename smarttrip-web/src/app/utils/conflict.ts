import type { Place } from '../models/place.model';
import type { TripItem } from '../models/trip.model';

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function checkDay(items: TripItem[], date: string, places: Map<string, Place>) {
  const day = DAYS[new Date(date).getUTCDay()];
  let prevEnd = 0;

  for (const item of items) {
    const start = toMin(item.startTime);
    const end = start + item.durationMinutes;
    const hours = places.get(item.placeId ?? '')?.openingHours;
    item.conflicts = [];
    const add = (code: string, severity: string, message: string) =>
      item.conflicts.push({ code, severity, message });

    if (!hours) add('UNKNOWN_HOURS', 'INFO', 'Chưa có giờ mở cửa');
    else if (!hours[day]) add('CLOSED_DAY', 'ERROR', 'Đóng cửa ngày này');
    else if (start < toMin(hours[day].open) || end > toMin(hours[day].close))
      add('OUTSIDE_OPENING_HOURS', 'ERROR', 'Ngoài giờ mở cửa');

    if (prevEnd && prevEnd + item.travelMinutes > start)
      add('TIME_OVERLAP', 'WARNING', 'Không kịp giờ do điểm trước');
    prevEnd = end;
  }
}