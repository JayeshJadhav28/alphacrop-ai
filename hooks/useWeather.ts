import { useEffect, useState } from 'react';
import type { WeatherData } from '@/types/weather';
import { fetchWeatherData } from '@/lib/services/weatherService';

export function useWeather(lat: number | null, lon: number | null) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (lat == null || lon == null) return;

    let active = true;
    setLoading(true);
    fetchWeatherData(lat, lon)
      .then((data) => active && setWeather(data))
      .catch(() => active && setWeather(null))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [lat, lon]);

  return { weather, loading };
}
