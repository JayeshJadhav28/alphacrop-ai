"use client";

import type { CurrentWeather, ForecastDay, TemperatureUnit } from '@/types/weather';

interface WeatherDetailsProps {
  current: CurrentWeather;
  todayForecast?: ForecastDay;
  unit: TemperatureUnit;
}

export default function WeatherDetails({ current, todayForecast, unit }: WeatherDetailsProps) {
  const pressure = unit === 'celsius' ? `${current.pressure_mb} hPa` : `${current.pressure_in} inHg`;
  const windSpeed = unit === 'celsius' ? `${current.wind_kph} km/h` : `${current.wind_mph} mph`;
  const visibility = unit === 'celsius' ? `${current.vis_km} km` : `${current.vis_miles} mi`;
  const uvLevel = current.uv <= 2 ? { label: 'Low', color: 'text-green-200' } : current.uv <= 5 ? { label: 'Moderate', color: 'text-yellow-200' } : current.uv <= 7 ? { label: 'High', color: 'text-orange-200' } : { label: 'Very High', color: 'text-red-200' };

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <DetailCard icon="💧" label="Humidity" value={`${current.humidity}%`} sub={current.humidity > 80 ? 'High' : current.humidity > 60 ? 'Moderate' : 'Low'} color="text-blue-200" />
      <DetailCard icon="💨" label="Wind Speed" value={windSpeed} sub={`Direction: ${current.wind_dir}`} color="text-cyan-200" />
      <DetailCard icon="🧭" label="Pressure" value={pressure} sub={current.pressure_mb > 1013 ? 'High' : 'Low'} color="text-violet-200" />
      <DetailCard icon="👁️" label="Visibility" value={visibility} sub={current.vis_km < 5 ? 'Poor' : current.vis_km < 10 ? 'Moderate' : 'Good'} color="text-emerald-200" />
      <DetailCard icon="🌡️" label="UV Index" value={current.uv.toString()} sub={uvLevel.label} color={uvLevel.color} />
      <DetailCard icon="☁️" label="Cloud Cover" value={`${current.cloud}%`} sub={current.cloud > 75 ? 'Overcast' : current.cloud > 25 ? 'Partly Cloudy' : 'Clear'} color="text-gray-200" />
      {todayForecast?.astro && (
        <>
          <DetailCard icon="🌅" label="Sunrise" value={todayForecast.astro.sunrise} sub="Local time" color="text-amber-200" />
          <DetailCard icon="🌇" label="Sunset" value={todayForecast.astro.sunset} sub="Local time" color="text-orange-200" />
        </>
      )}
      {current.air_quality && <DetailCard icon="🍃" label="Air Quality" value={current.air_quality} sub={current.air_quality === 'Good' ? 'Safe to breathe' : 'Take care'} color={current.air_quality === 'Good' ? 'text-green-200' : current.air_quality === 'Moderate' ? 'text-yellow-200' : 'text-red-200'} />}
    </div>
  );
}

function DetailCard({ icon, label, value, sub, color }: { icon: string; label: string; value: string; sub: string; color: string; }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm transition-all hover:bg-white/20 dark:bg-gray-800/40 dark:hover:bg-gray-700/40">
      <div className="mb-2 flex items-center gap-2">
        <span className={`text-sm ${color}`}>{icon}</span>
        <span className="text-xs font-medium uppercase tracking-wide text-white/60">{label}</span>
      </div>
      <p className={`text-xl font-semibold ${color}`}>{value}</p>
      <p className="mt-0.5 text-xs text-white/50">{sub}</p>
    </div>
  );
}