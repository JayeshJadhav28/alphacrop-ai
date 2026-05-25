"use client";

import type { CurrentWeather, TemperatureUnit, WeatherLocation } from '@/types/weather';

interface CurrentWeatherCardProps {
  current: CurrentWeather;
  location: WeatherLocation;
  unit: TemperatureUnit;
  onToggleUnit: () => void;
}

const AQI_COLOR: Record<string, string> = {
  Good: 'text-green-200',
  Moderate: 'text-yellow-200',
  'Unhealthy for Sensitive': 'text-orange-200',
  Unhealthy: 'text-red-200',
  Hazardous: 'text-purple-200',
};

export default function CurrentWeatherCard({ current, location, unit, onToggleUnit }: CurrentWeatherCardProps) {
  const temp = unit === 'celsius' ? `${Math.round(current.temp_c)}°C` : `${Math.round(current.temp_f)}°F`;
  const feelsLike = unit === 'celsius' ? `${Math.round(current.feelslike_c)}°C` : `${Math.round(current.feelslike_f)}°F`;
  const dateStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="text-white">
      <div className="mb-6">
        <div className="mb-1 flex items-center gap-2">
          <span className="text-sm text-white/70">📍</span>
          <h1 className="text-2xl font-bold sm:text-3xl">{location.name}</h1>
          {location.country && <span className="text-sm text-white/60">{location.country}</span>}
        </div>
        <p className="text-sm text-white/70">{dateStr} · {timeStr}</p>
      </div>

      <div className="mb-6 flex items-start gap-6">
        <div className="text-6xl drop-shadow-lg sm:text-8xl">☀️</div>
        <div>
          <button onClick={onToggleUnit} className="cursor-pointer text-6xl font-thin tracking-tight drop-shadow-lg transition-transform hover:scale-105 sm:text-8xl" title="Click to toggle °C / °F">
            {temp}
          </button>
          <p className="mt-1 text-xl capitalize text-white/80">{current.condition.text}</p>
          <p className="text-sm text-white/60">Feels like {feelsLike}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-white/80">
        <QuickStat icon="💧" value={`${current.humidity}%`} label="Humidity" />
        <QuickStat icon="💨" value={unit === 'celsius' ? `${current.wind_kph} km/h` : `${current.wind_mph} mph`} label={`Wind ${current.wind_dir}`} />
        <QuickStat icon="👁️" value={`${current.vis_km} km`} label="Visibility" />
        <QuickStat icon="🌡️" value={`UV ${current.uv}`} label={current.uv <= 2 ? 'Low' : current.uv <= 5 ? 'Moderate' : current.uv <= 7 ? 'High' : 'Very High'} />
        {current.air_quality && <QuickStat icon="🍃" value={current.air_quality} label="Air Quality" valueClass={AQI_COLOR[current.air_quality] ?? 'text-white'} />}
      </div>
    </div>
  );
}

function QuickStat({ icon, value, label, valueClass = 'text-white' }: { icon: string; value: string; label: string; valueClass?: string; }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur-sm">
      <span>{icon}</span>
      <span className={`text-sm font-medium ${valueClass}`}>{value}</span>
      <span className="text-xs text-white/50">{label}</span>
    </div>
  );
}