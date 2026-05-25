"use client";

import { useRef } from 'react';
import type { HourlyWeather, TemperatureUnit } from '@/types/weather';

interface HourlyForecastProps {
  hourly: HourlyWeather[];
  unit: TemperatureUnit;
}

export default function HourlyForecast({ hourly, unit }: HourlyForecastProps) {
  const sliderRef = useRef<HTMLDivElement>(null);
  if (!hourly.length) return null;

  const scroll = (dir: 'left' | 'right') => {
    sliderRef.current?.scrollBy({ left: dir === 'left' ? -200 : 200, behavior: 'smooth' });
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm dark:bg-gray-800/40">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold text-white"><span>🕒</span> Hourly Forecast</h3>
        <div className="flex gap-1">
          {(['left', 'right'] as const).map((dir) => (
            <button key={dir} onClick={() => scroll(dir)} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-xs text-white transition-colors hover:bg-white/20">{dir === 'left' ? '‹' : '›'}</button>
          ))}
        </div>
      </div>
      <div ref={sliderRef} className="flex gap-3 overflow-x-auto pb-2 scroll-smooth" style={{ scrollbarWidth: 'thin' }}>
        {hourly.map((hour, index) => {
          const time = new Date(hour.time * 1000);
          const isNow = index === 0;
          const temp = unit === 'celsius' ? `${Math.round(hour.temp_c)}°C` : `${Math.round(hour.temp_f)}°F`;
          return (
            <div key={`${hour.time}-${index}`} className={`flex min-w-[72px] flex-shrink-0 flex-col items-center gap-1.5 rounded-xl px-3 py-3 ${isNow ? 'bg-white/25 ring-1 ring-white/40' : 'bg-white/10 hover:bg-white/20'}`}>
              <span className="text-xs font-medium text-white/70">{isNow ? 'Now' : time.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true })}</span>
              <span className="text-2xl text-white">☀️</span>
              <span className="text-sm font-semibold text-white">{temp}</span>
              {hour.chance_of_rain > 0 && <span className="flex items-center gap-0.5 text-[10px] text-blue-300">💧 {hour.chance_of_rain}%</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}