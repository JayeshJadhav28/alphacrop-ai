import { Card } from '../ui/Card';
import type { LocationData } from '@/types/recommendation';
import type { WeatherData } from '@/types/weather';

export interface LocationWeatherCardProps {
  location?: LocationData;
  weather?: WeatherData;
  isLoading?: boolean;
  locationLoading?: boolean;
  weatherLoading?: boolean;
}

export function LocationWeatherCard({ location, weather, isLoading, locationLoading, weatherLoading }: LocationWeatherCardProps) {
  if (isLoading || locationLoading || weatherLoading) {
    return (
      <Card variant="elevated">
        <div className="space-y-3 animate-pulse">
          <div className="h-6 w-1/2 rounded bg-slate-200"></div>
          <div className="h-4 w-3/4 rounded bg-slate-100"></div>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map(i => <div key={i} className="h-12 rounded bg-slate-100"></div>)}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card variant="elevated">
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">Location</h3>
        <p className="text-2xl font-bold text-emerald-900">
          {location?.city || 'Fetching location...'}
        </p>
        {location?.state && <p className="text-sm text-slate-600">{location.state}, India</p>}
        {location?.source && (
          <p className="mt-1 text-xs text-slate-400 uppercase tracking-wide">Source: {location.source}</p>
        )}
      </div>
      
      {weather?.current && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-slate-600 mb-1">Current Weather</p>
              <p className="text-4xl font-bold text-emerald-900">{weather.current.temperature}°C</p>
            </div>
            <span className="text-6xl">
              {weather.current.icon === '01d' || weather.current.icon === '01n' ? '☀️' :
               weather.current.icon.includes('02') ? '🌤️' :
               weather.current.icon.includes('03') ? '☁️' :
               weather.current.icon.includes('04') ? '🌥️' :
               weather.current.icon.includes('09') || weather.current.icon.includes('10') ? '🌧️' :
               weather.current.icon.includes('11') ? '⛈️' :
               weather.current.icon.includes('13') ? '🌨️' : '🌡️'}
            </span>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-blue-50 p-3">
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Humidity</p>
              <p className="text-xl font-bold text-blue-900 mt-1">{weather.current.humidity}%</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Wind Speed</p>
              <p className="text-xl font-bold text-slate-900 mt-1">{weather.current.windSpeed} km/h</p>
            </div>
            <div className="rounded-lg bg-amber-50 p-3">
              <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Rainfall</p>
              <p className="text-xl font-bold text-amber-900 mt-1">{weather.current.rainfall.toFixed(1)} mm</p>
            </div>
            <div className="rounded-lg bg-purple-50 p-3">
              <p className="text-xs font-semibold text-purple-700 uppercase tracking-wide">Pressure</p>
              <p className="text-xl font-bold text-purple-900 mt-1">{weather.current.pressure} hPa</p>
            </div>
          </div>
          
          <p className="text-sm text-slate-600 capitalize mt-2">▬ {weather.current.description}</p>
        </div>
      )}
    </Card>
  );
}
