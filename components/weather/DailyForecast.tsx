"use client";

import type { ForecastDay, TemperatureUnit } from '@/types/weather';

interface DailyForecastProps {
  forecast: ForecastDay[];
  unit: TemperatureUnit;
}

export default function DailyForecast({ forecast, unit }: DailyForecastProps) {
  if (!forecast.length) return null;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm dark:bg-gray-800/40">
      <h3 className="mb-3 font-semibold text-white"><span className="mr-2">📅</span> 7-Day Forecast</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {forecast.map((day, index) => {
          const date = new Date(day.date);
          const isToday = index === 0;
          const dayName = isToday ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
          const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          const high = unit === 'celsius' ? `${Math.round(day.day.maxtemp_c)}°C` : `${Math.round(day.day.maxtemp_f)}°F`;
          const low = unit === 'celsius' ? `${Math.round(day.day.mintemp_c)}°C` : `${Math.round(day.day.mintemp_f)}°F`;
          const wind = unit === 'celsius' ? `${Math.round(day.day.maxwind_kph)} km/h` : `${Math.round(day.day.maxwind_mph)} mph`;

          return (
            <div key={`${day.date}-${index}`} className={`rounded-xl p-3 ${isToday ? 'bg-white/20 ring-1 ring-white/30' : 'bg-white/10 hover:bg-white/15'}`}>
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{dayName}</p>
                  <p className="text-xs text-white/50">{dateStr}</p>
                </div>
                <span className="text-2xl">☀️</span>
              </div>
              <p className="mb-2 truncate text-xs capitalize text-white/70">{day.day.condition.text}</p>
              <div className="mb-2 flex items-center gap-2">
                <span className="font-bold text-white">{high}</span>
                <span className="text-sm text-white/40">/</span>
                <span className="text-sm text-white/60">{low}</span>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-white/60">
                {day.day.daily_chance_of_rain > 0 && <span className="flex items-center gap-1">💧 {day.day.daily_chance_of_rain}%</span>}
                <span className="flex items-center gap-1">💨 {wind}</span>
                <span className="flex items-center gap-1">🌡️ UV {day.day.uv}</span>
              </div>
              {day.astro && <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-[10px] text-white/40"><span>🌅 {day.astro.sunrise}</span><span>🌙 {day.astro.sunset}</span></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}