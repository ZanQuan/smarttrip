import { Injectable } from '@angular/core';

export interface WeatherSummary {
  condition: string;
  tempMin: number;
  tempMax: number;
  rainProb: number; // 0..1
}

@Injectable({ providedIn: 'root' })
export class WeatherService {
  // Open-Meteo: không cần API key, dự báo tối đa 16 ngày
  async forecast(lat: number, lng: number): Promise<Record<string, WeatherSummary>> {
    const url = 'https://api.open-meteo.com/v1/forecast'
      + `?latitude=${lat}&longitude=${lng}&timezone=Asia%2FBangkok&forecast_days=16`
      + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max';
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { daily } = await res.json();
      const result: Record<string, WeatherSummary> = {};
      (daily.time as string[]).forEach((date, i) => {
        const rainProb = (daily.precipitation_probability_max[i] ?? 0) / 100;
        result[date] = {
          condition: rainProb >= 0.6 ? 'RAIN' : 'DRY',
          tempMin: daily.temperature_2m_min[i],
          tempMax: daily.temperature_2m_max[i],
          rainProb,
        };
      });
      return result;
    } catch (e) {
      console.warn('Không lấy được thời tiết, vẫn tạo lịch bình thường', e);
      return {};
    }
  }
}