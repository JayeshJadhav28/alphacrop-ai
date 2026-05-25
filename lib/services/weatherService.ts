import type {
  CitySearchResult,
  ForecastDay,
  HourlyWeather,
  WeatherApiResponse,
  WeatherData,
  WeatherCurrent,
} from '@/types/weather';

export async function fetchWeatherData(lat: number, lon: number): Promise<WeatherData> {
  const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
  if (!res.ok) throw new Error('Failed to fetch weather data');
  return res.json();
}

export async function searchWeatherCities(query: string): Promise<CitySearchResult[]> {
  const res = await fetch(`/api/weather-proxy?type=search&q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Failed to search cities');
  const data = await res.json();
  return data.results ?? [];
}

export async function fetchWeatherProxyByCity(city: string): Promise<WeatherApiResponse> {
  const res = await fetch(`/api/weather-proxy?type=city&city=${encodeURIComponent(city)}`);
  if (!res.ok) throw new Error('Failed to fetch weather');
  const data = await res.json();
  return data.data;
}

export async function fetchWeatherProxyByCoords(lat: number, lon: number): Promise<WeatherApiResponse> {
  const res = await fetch(`/api/weather-proxy?type=coords&lat=${lat}&lon=${lon}`);
  if (!res.ok) throw new Error('Failed to fetch weather');
  const data = await res.json();
  return data.data;
}

// Server-side: called from API routes
export async function fetchWeatherFromOWM(
  lat: number,
  lon: number,
  apiKey: string
): Promise<WeatherData> {
  const [currentRes, forecastRes] = await Promise.all([
    fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`,
      { next: { revalidate: 0 } }
    ),
    fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`,
      { next: { revalidate: 0 } }
    ),
  ]);

  if (!currentRes.ok || !forecastRes.ok) {
    throw new Error('OpenWeatherMap API error');
  }

  const currentData = await currentRes.json();
  const forecastData = await forecastRes.json();

  const current: WeatherCurrent = {
    temperature: Math.round(currentData.main.temp),
    humidity: currentData.main.humidity,
    rainfall: currentData.rain?.['1h'] || currentData.rain?.['3h'] || 0,
    windSpeed: Math.round(currentData.wind.speed * 3.6), // m/s to km/h
    description: currentData.weather[0].description,
    icon: currentData.weather[0].icon,
    feelsLike: Math.round(currentData.main.feels_like),
    pressure: currentData.main.pressure,
  };

  // Group forecast by day (OWM returns 3-hour intervals)
  const dailyMap = new Map<string, ForecastDay>();
  for (const item of forecastData.list) {
    const date = item.dt_txt.split(' ')[0];
    if (!dailyMap.has(date)) {
      dailyMap.set(date, {
        date,
        tempMax: item.main.temp_max,
        tempMin: item.main.temp_min,
        rainfall: item.rain?.['3h'] || 0,
        humidity: item.main.humidity,
        windSpeed: Math.round(item.wind.speed * 3.6),
        description: item.weather[0].description,
        icon: item.weather[0].icon,
      });
    } else {
      const existing = dailyMap.get(date)!;
      existing.tempMax = Math.max(existing.tempMax, item.main.temp_max);
      existing.tempMin = Math.min(existing.tempMin, item.main.temp_min);
      existing.rainfall += item.rain?.['3h'] || 0;
    }
  }

  const forecast = Array.from(dailyMap.values()).slice(0, 7);

  return { current, forecast, fetchedAt: new Date().toISOString(), source: 'live' };
}
