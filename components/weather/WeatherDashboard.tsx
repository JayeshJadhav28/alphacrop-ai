"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import type { CitySearchResult, TemperatureUnit, WeatherApiResponse } from '@/types/weather';
import WeatherBackground, { getWeatherType } from './WeatherBackground';
import WeatherSearch from './WeatherSearch';
import CurrentWeatherCard from './CurrentWeatherCard';
import WeatherDetails from './WeatherDetails';
import HourlyForecast from './HourlyForecast';
import DailyForecast from './DailyForecast';
import { fetchWeatherProxyByCity, fetchWeatherProxyByCoords } from '@/lib/services/weatherService';

export default function WeatherDashboard() {
  const [weatherData, setWeatherData] = useState<WeatherApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState<TemperatureUnit>('celsius');
  const [isFallback, setIsFallback] = useState(false);

  const loadByCoords = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/weather-proxy?type=coords&lat=${lat}&lon=${lon}`);
      const json = await res.json();
      setWeatherData(json.data);
      setIsFallback(json.isFallback ?? false);
      if (!json.success) setError(json.error ?? 'Failed to load weather');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadByCity = useCallback(async (city: CitySearchResult) => {
    setLoading(true);
    setError(null);
    try {
      const data = city.lat && city.lon
        ? await fetchWeatherProxyByCoords(city.lat, city.lon)
        : await fetchWeatherProxyByCity(city.name);
      setWeatherData(data);
      setIsFallback(false);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadByCity({ name: 'Satara', country: 'India', state: 'Maharashtra', lat: 17.686, lon: 74.002, displayName: 'Satara, Maharashtra, India' });
  }, [loadByCity]);

  const weatherType = useMemo(() => (weatherData ? getWeatherType(weatherData.current.condition.text) : 'clear'), [weatherData]);

  return (
    <WeatherBackground weatherType={weatherType}>
      <div className="min-h-screen">
        <header className="sticky top-0 z-50 border-b border-emerald-100 bg-white/90 shadow-sm backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
            <div className="shrink-0 font-bold text-emerald-700">
              <span className="mr-2">⛅</span>
              <span className="hidden sm:inline">AlphaCrop Weather</span>
            </div>
            <div className="flex-1"><WeatherSearch onSelectCity={loadByCity} onSelectCoords={loadByCoords} /></div>
            <button onClick={() => setUnit((value) => (value === 'celsius' ? 'fahrenheit' : 'celsius'))} className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700">{unit === 'celsius' ? '°C' : '°F'}</button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-4 px-4 py-6">
          {isFallback && <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/20 px-4 py-3 text-sm text-amber-100 backdrop-blur-sm">⚠️ Showing demo data — API key may not be configured.</div>}
          {error && !isFallback && <div className="flex items-center justify-between gap-4 rounded-xl border border-red-400/30 bg-red-500/20 px-4 py-3 text-sm text-red-100 backdrop-blur-sm"><span>❌ {error}</span><button onClick={() => setError(null)} className="text-red-200">×</button></div>}
          {loading && <div className="flex flex-col items-center justify-center gap-4 py-24 text-white"><Spinner size="lg" /><p className="text-sm text-white/70">Loading weather data...</p></div>}

          {!loading && weatherData && (
            <>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
                <CurrentWeatherCard current={weatherData.current} location={weatherData.location} unit={unit} onToggleUnit={() => setUnit((value) => (value === 'celsius' ? 'fahrenheit' : 'celsius'))} />
              </div>

              <HourlyForecast hourly={weatherData.hourly} unit={unit} />
              <DailyForecast forecast={weatherData.forecast.forecastday} unit={unit} />

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-white">ℹ️ Weather Details</h3>
                <WeatherDetails current={weatherData.current} todayForecast={weatherData.forecast.forecastday[0]} unit={unit} />
              </div>

              <p className="text-center text-xs text-white/30">📡 Data: OpenWeatherMap API · Updated: {new Date(weatherData.current.last_updated_epoch * 1000).toLocaleTimeString('en-IN')}</p>
            </>
          )}
        </main>
      </div>
    </WeatherBackground>
  );
}