'use client';

import { Card } from '@/components/ui/Card';
import type { ForecastDay } from '@/types/weather';

interface Props {
  forecast: ForecastDay[];
}

function getWeatherEmoji(description: string): string {
  const desc = description.toLowerCase();
  if (desc.includes('clear')) return '☀️';
  if (desc.includes('cloud')) return '⛅';
  if (desc.includes('rain') || desc.includes('drizzle')) return '🌧️';
  if (desc.includes('thunder')) return '⛈️';
  if (desc.includes('snow')) return '❄️';
  if (desc.includes('mist') || desc.includes('fog')) return '🌫️';
  return '🌤️';
}

function getDayLabel(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
}

export function WeatherForecastChart({ forecast }: Props) {
  if (!forecast || forecast.length === 0) return null;

  const maxRain = Math.max(...forecast.map((d) => d.rainfall), 1);
  const maxTemp = Math.max(...forecast.map((d) => d.tempMax));
  const minTemp = Math.min(...forecast.map((d) => d.tempMin));
  const tempRange = maxTemp - minTemp || 1;

  return (
    <Card>
      <div className="mb-4 flex items-center gap-2">
        <span className="text-xl">📅</span>
        <h2 className="text-lg font-bold text-gray-900">7-Day Forecast</h2>
      </div>

      <div className="overflow-x-auto">
        <div className="flex min-w-max gap-3 pb-2">
          {forecast.slice(0, 7).map((day, i) => {
            const rainHeight = Math.max(4, (day.rainfall / maxRain) * 60);
            const tempPos = ((day.tempMax - minTemp) / tempRange) * 60 + 20;

            return (
              <div key={i} className="flex w-20 flex-shrink-0 flex-col items-center gap-1">
                <span className="text-xs font-medium text-gray-500">{getDayLabel(day.date)}</span>
                <span className="text-2xl">{getWeatherEmoji(day.description)}</span>
                <div className="text-center">
                  <span className="text-sm font-bold text-orange-600">{Math.round(day.tempMax)}°</span>
                  <span className="mx-0.5 text-xs text-gray-400">/</span>
                  <span className="text-xs text-blue-500">{Math.round(day.tempMin)}°</span>
                </div>
                <div className="flex w-full flex-col items-center gap-1">
                  <div className="flex h-16 w-8 items-end overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="w-full rounded-full bg-blue-400 transition-all duration-700"
                      style={{ height: `${rainHeight}px`, marginTop: `${Math.max(0, 60 - tempPos)}px` }}
                    />
                  </div>
                  <span className="text-xs text-blue-500">{day.rainfall.toFixed(1)}mm</span>
                </div>
                <span className="text-xs text-gray-400">💧{day.humidity}%</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex gap-4 border-t border-gray-100 pt-3 text-xs text-gray-400">
        <div className="flex items-center gap-1"><span className="h-3 w-3 rounded-full bg-blue-400" /> Rainfall (mm)</div>
        <div className="flex items-center gap-1"><span className="text-orange-500">■</span> Max temp</div>
        <div className="flex items-center gap-1"><span className="text-blue-500">■</span> Min temp</div>
      </div>
    </Card>
  );
}