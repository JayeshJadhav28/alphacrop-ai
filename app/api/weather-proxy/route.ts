import { NextRequest, NextResponse } from 'next/server';
import type {
  CurrentWeather,
  CitySearchResult,
  ForecastDay,
  HourlyWeather,
  WeatherApiResponse,
  WeatherLocation,
} from '@/types/weather';

const OWM_BASE = 'https://api.openweathermap.org';

interface RawWeather {
  name?: string;
  sys?: { country?: string; sunrise?: number; sunset?: number };
  main?: { temp?: number; feels_like?: number; humidity?: number; pressure?: number };
  weather?: Array<{ id?: number; main?: string; description?: string; icon?: string }>;
  wind?: { speed?: number; deg?: number; gust?: number };
  clouds?: { all?: number };
  visibility?: number;
  rain?: { '1h'?: number };
  dt?: number;
  coord?: { lat?: number; lon?: number };
}

interface RawForecastItem {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
    pressure: number;
    temp_max: number;
    temp_min: number;
  };
  weather: Array<{ id: number; main: string; description: string; icon?: string }>;
  wind: { speed: number; deg: number };
  clouds: { all: number };
  visibility?: number;
  rain?: { '3h'?: number; '1h'?: number };
  pop?: number;
  dt_txt?: string;
}

interface RawForecast {
  list: RawForecastItem[];
  city?: { sunrise?: number; sunset?: number };
}

interface RawGeoResult {
  name: string;
  country: string;
  state?: string;
  lat: number;
  lon: number;
}

async function owmFetch(endpoint: string, params: Record<string, string>) {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  if (!apiKey || apiKey === 'your_openweather_api_key_here') {
    throw new Error('OPENWEATHER_API_KEY not configured');
  }

  const url = new URL(`${OWM_BASE}${endpoint}`);
  url.searchParams.set('appid', apiKey);
  url.searchParams.set('units', 'metric');
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

  const response = await fetch(url.toString(), { next: { revalidate: 1800 } });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`OWM API ${response.status}: ${text}`);
  }

  return response.json();
}

function celsiusToF(c: number) {
  return Math.round((c * 9) / 5 + 32);
}

function mpsToMph(speed: number) {
  return Math.round(speed * 2.237);
}

function mpsToKph(speed: number) {
  return Math.round(speed * 3.6);
}

function mmToInches(value: number) {
  return Math.round(value * 0.03937 * 100) / 100;
}

function mbToInches(value: number) {
  return Math.round(value * 0.02953 * 100) / 100;
}

function kmToMiles(value: number) {
  return Math.round(value * 0.621371 * 10) / 10;
}

function getWindDir(deg: number) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

function getWeatherIcon(main: string, description = '') {
  const desc = description.toLowerCase();
  const hour = new Date().getHours();
  const isDay = hour >= 6 && hour <= 18;

  switch (main) {
    case 'Thunderstorm': return 'fas fa-bolt';
    case 'Drizzle': return 'fas fa-cloud-drizzle';
    case 'Rain': return desc.includes('heavy') ? 'fas fa-cloud-showers-heavy' : 'fas fa-cloud-rain';
    case 'Snow': return 'fas fa-snowflake';
    case 'Atmosphere': return 'fas fa-smog';
    case 'Clear': return isDay ? 'fas fa-sun' : 'fas fa-moon';
    case 'Clouds': return desc.includes('few') || desc.includes('scattered') ? (isDay ? 'fas fa-cloud-sun' : 'fas fa-cloud-moon') : 'fas fa-cloud';
    default: return 'fas fa-cloud';
  }
}

function calculateUvIndex(raw: RawWeather) {
  const hour = new Date().getHours();
  const isDay = (raw.dt ?? 0) > (raw.sys?.sunrise ?? 0) && (raw.dt ?? 0) < (raw.sys?.sunset ?? 0);
  if (!isDay) return 0;
  let uv = hour >= 10 && hour <= 16 ? 8 : hour >= 8 ? 5 : 2;
  const clouds = raw.clouds?.all ?? 0;
  if (clouds > 80) uv = Math.max(1, uv - 4);
  else if (clouds > 50) uv = Math.max(2, uv - 2);
  else if (clouds > 20) uv = Math.max(3, uv - 1);
  return Math.round(uv);
}

function calculateAirQuality(raw: RawWeather) {
  const humidity = raw.main?.humidity ?? 50;
  const visibility = (raw.visibility ?? 10000) / 1000;
  const windSpeed = raw.wind?.speed ?? 0;
  const main = raw.weather?.[0]?.main ?? 'Clear';

  let score = 1;
  if (humidity > 90) score += 2;
  else if (humidity > 80) score += 1;
  if (visibility < 5) score += 3;
  else if (visibility < 10) score += 2;
  else if (visibility < 15) score += 1;
  if (main === 'Atmosphere') score += 3;
  else if (main === 'Rain') score -= 1;
  if (windSpeed < 2) score += 2;
  else if (windSpeed > 8) score -= 1;

  score = Math.max(1, Math.min(15, score));
  if (score <= 3) return 'Good';
  if (score <= 5) return 'Moderate';
  if (score <= 7) return 'Unhealthy for Sensitive';
  if (score <= 9) return 'Unhealthy';
  return 'Hazardous';
}

function buildWeatherResponse(raw: RawWeather, forecast: RawForecast, location: { name: string; country: string; lat?: number; lon?: number }): WeatherApiResponse {
  const weather = raw.weather?.[0];
  const main = raw.main ?? {};
  const wind = raw.wind ?? {};
  const uv = calculateUvIndex(raw);
  const airQuality = calculateAirQuality(raw);

  const byDay = new Map<string, RawForecastItem[]>();
  forecast.list?.forEach((item) => {
    const date = item.dt_txt?.split(' ')[0] ?? new Date(item.dt * 1000).toISOString().split('T')[0];
    const items = byDay.get(date) ?? [];
    items.push(item);
    byDay.set(date, items);
  });

  const hourly: HourlyWeather[] = (forecast.list ?? []).slice(0, 8).map((item) => {
    const condition = item.weather[0];
    return {
      time: item.dt,
      temp_c: Math.round(item.main.temp),
      temp_f: celsiusToF(item.main.temp),
      condition: { text: condition.description, icon: getWeatherIcon(condition.main, condition.description), code: condition.id },
      wind_kph: mpsToKph(item.wind.speed),
      wind_mph: mpsToMph(item.wind.speed),
      wind_dir: getWindDir(item.wind.deg),
      humidity: item.main.humidity,
      chance_of_rain: Math.round((item.pop ?? 0) * 100),
      precip_mm: item.rain?.['3h'] ?? 0,
      precip_in: mmToInches(item.rain?.['3h'] ?? 0),
      feelslike_c: Math.round(item.main.feels_like),
      feelslike_f: celsiusToF(item.main.feels_like),
      vis_km: (item.visibility ?? 10000) / 1000,
      vis_miles: kmToMiles((item.visibility ?? 10000) / 1000),
      uv: 0,
    };
  });

  const forecastday: ForecastDay[] = Array.from(byDay.entries()).slice(0, 7).map(([date, items]) => {
    const temps = items.map((item) => item.main.temp);
    const winds = items.map((item) => item.wind.speed);
    const humidities = items.map((item) => item.main.humidity);
    const first = items[0];
    const condition = first.weather[0];
    const maxRain = Math.max(...items.map((item) => Math.round((item.pop ?? 0) * 100)));

    return {
      date,
      date_epoch: items[0].dt,
      day: {
        maxtemp_c: Math.round(Math.max(...temps)),
        maxtemp_f: celsiusToF(Math.max(...temps)),
        mintemp_c: Math.round(Math.min(...temps)),
        mintemp_f: celsiusToF(Math.min(...temps)),
        avgtemp_c: Math.round(temps.reduce((sum, temp) => sum + temp, 0) / temps.length),
        avgtemp_f: celsiusToF(temps.reduce((sum, temp) => sum + temp, 0) / temps.length),
        maxwind_mph: mpsToMph(Math.max(...winds)),
        maxwind_kph: mpsToKph(Math.max(...winds)),
        totalprecip_mm: items.reduce((sum, item) => sum + (item.rain?.['3h'] ?? 0), 0),
        totalprecip_in: 0,
        avgvis_km: 10,
        avgvis_miles: 6,
        avghumidity: Math.round(humidities.reduce((sum, humidity) => sum + humidity, 0) / humidities.length),
        daily_will_it_rain: maxRain > 50 ? 1 : 0,
        daily_chance_of_rain: maxRain,
        daily_will_it_snow: 0,
        daily_chance_of_snow: 0,
        condition: { text: condition.description, icon: getWeatherIcon(condition.main, condition.description), code: condition.id },
        uv: 5,
      },
      astro: {
        sunrise: forecast.city?.sunrise ? new Date(forecast.city.sunrise * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '06:00 AM',
        sunset: forecast.city?.sunset ? new Date(forecast.city.sunset * 1000).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : '06:00 PM',
        moonrise: '12:00 AM',
        moonset: '12:00 PM',
        moon_phase: 'New Moon',
        moon_illumination: '0',
      },
      hour: [],
    };
  });

  const current: CurrentWeather = {
    last_updated_epoch: raw.dt ?? 0,
    last_updated: new Date((raw.dt ?? 0) * 1000).toISOString().slice(0, 19).replace('T', ' '),
    temp_c: Math.round(main.temp ?? 0),
    temp_f: celsiusToF(main.temp ?? 0),
    is_day: (raw.dt ?? 0) > (raw.sys?.sunrise ?? 0) && (raw.dt ?? 0) < (raw.sys?.sunset ?? 0),
    condition: {
      text: weather?.description ?? 'Unknown',
      icon: getWeatherIcon(weather?.main ?? '', weather?.description ?? ''),
      code: weather?.id ?? 1000,
    },
    wind_mph: mpsToMph(wind.speed ?? 0),
    wind_kph: mpsToKph(wind.speed ?? 0),
    wind_degree: wind.deg ?? 0,
    wind_dir: getWindDir(wind.deg ?? 0),
    pressure_mb: main.pressure ?? 0,
    pressure_in: mbToInches(main.pressure ?? 0),
    precip_mm: raw.rain?.['1h'] ?? 0,
    precip_in: mmToInches(raw.rain?.['1h'] ?? 0),
    humidity: main.humidity ?? 0,
    cloud: raw.clouds?.all ?? 0,
    feelslike_c: Math.round(main.feels_like ?? main.temp ?? 0),
    feelslike_f: celsiusToF(main.feels_like ?? main.temp ?? 0),
    vis_km: (raw.visibility ?? 10000) / 1000,
    vis_miles: kmToMiles((raw.visibility ?? 10000) / 1000),
    uv,
    gust_mph: mpsToMph(wind.gust ?? 0),
    gust_kph: mpsToKph(wind.gust ?? 0),
    air_quality: airQuality,
  };

  const locationData: WeatherLocation = {
    name: location.name,
    region: '',
    country: location.country,
    lat: location.lat ?? raw.coord?.lat ?? 0,
    lon: location.lon ?? raw.coord?.lon ?? 0,
    tz_id: 'UTC',
    localtime_epoch: raw.dt ?? 0,
    localtime: new Date((raw.dt ?? 0) * 1000).toISOString().slice(0, 19).replace('T', ' '),
  };

  return {
    location: locationData,
    current,
    forecast: { forecastday },
    hourly,
  };
}

function generateDemoData(name: string): WeatherApiResponse {
  const now = Math.floor(Date.now() / 1000);
  const location: WeatherLocation = {
    name,
    region: '',
    country: 'IN',
    lat: 0,
    lon: 0,
    tz_id: 'UTC',
    localtime_epoch: now,
    localtime: new Date(now * 1000).toISOString().slice(0, 19).replace('T', ' '),
  };
  const current: CurrentWeather = {
    last_updated_epoch: now,
    last_updated: new Date(now * 1000).toISOString().slice(0, 19).replace('T', ' '),
    temp_c: 24,
    temp_f: 75,
    is_day: true,
    condition: { text: 'Clear', icon: 'fas fa-sun', code: 1000 },
    wind_mph: 5,
    wind_kph: 8,
    wind_degree: 180,
    wind_dir: 'S',
    pressure_mb: 1013,
    pressure_in: 29.91,
    precip_mm: 0,
    precip_in: 0,
    humidity: 50,
    cloud: 10,
    feelslike_c: 26,
    feelslike_f: 79,
    vis_km: 10,
    vis_miles: 6,
    uv: 5,
    gust_mph: 0,
    gust_kph: 0,
    air_quality: 'Good',
  };
  const day = {
    maxtemp_c: 30,
    maxtemp_f: 86,
    mintemp_c: 21,
    mintemp_f: 70,
    avgtemp_c: 25,
    avgtemp_f: 77,
    maxwind_mph: 8,
    maxwind_kph: 13,
    totalprecip_mm: 0,
    totalprecip_in: 0,
    avgvis_km: 10,
    avgvis_miles: 6,
    avghumidity: 55,
    daily_will_it_rain: 0,
    daily_chance_of_rain: 0,
    daily_will_it_snow: 0,
    daily_chance_of_snow: 0,
    condition: { text: 'Clear', icon: 'fas fa-sun', code: 1000 },
    uv: 5,
  };
  const forecastDay: ForecastDay = {
    date: new Date(now * 1000).toISOString().split('T')[0],
    date_epoch: now,
    day,
    astro: {
      sunrise: '06:00 AM', sunset: '06:00 PM', moonrise: '12:00 AM', moonset: '12:00 PM', moon_phase: 'New Moon', moon_illumination: '0',
    },
    hour: [],
  };
  const hourly = Array.from({ length: 8 }, (_, index) => ({
    time: now + index * 10800,
    temp_c: 24 + index % 3,
    temp_f: 75 + index % 3,
    condition: { text: 'Clear', icon: 'fas fa-sun', code: 1000 },
    wind_kph: 8,
    wind_mph: 5,
    wind_dir: 'SE',
    humidity: 50,
    chance_of_rain: 0,
    precip_mm: 0,
    precip_in: 0,
    feelslike_c: 26,
    feelslike_f: 79,
    vis_km: 10,
    vis_miles: 6,
    uv: 5,
  }));

  return { location, current, forecast: { forecastday: [forecastDay] }, hourly };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const city = searchParams.get('city');
  const lat = searchParams.get('lat');
  const lon = searchParams.get('lon');
  const query = searchParams.get('q');

  try {
    if (type === 'search' && query) {
      const geoData = await owmFetch('/geo/1.0/direct', { q: query, limit: '5' });
      const results = (geoData as RawGeoResult[]).map((item) => ({
        name: item.name,
        country: item.country,
        state: item.state,
        lat: item.lat,
        lon: item.lon,
        displayName: [item.name, item.state, item.country].filter(Boolean).join(', '),
      } satisfies CitySearchResult));
      return NextResponse.json({ success: true, results });
    }

    if (type === 'coords' && lat && lon) {
      const [weatherRaw, forecastRaw] = await Promise.all([
        owmFetch('/data/2.5/weather', { lat, lon }),
        owmFetch('/data/2.5/forecast', { lat, lon }),
      ]);
      const data = buildWeatherResponse(weatherRaw as RawWeather, forecastRaw as RawForecast, {
        name: (weatherRaw as RawWeather).name || 'Current Location',
        country: (weatherRaw as RawWeather).sys?.country || '',
        lat: Number(lat),
        lon: Number(lon),
      });
      return NextResponse.json({ success: true, data });
    }

    if (type === 'city' && city) {
      const [weatherRaw, forecastRaw] = await Promise.all([
        owmFetch('/data/2.5/weather', { q: city }),
        owmFetch('/data/2.5/forecast', { q: city }),
      ]);
      const data = buildWeatherResponse(weatherRaw as RawWeather, forecastRaw as RawForecast, {
        name: city,
        country: (weatherRaw as RawWeather).sys?.country || '',
      });
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json({ success: false, error: 'Invalid request parameters' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Weather proxy error:', message);
    return NextResponse.json({ success: false, error: message, data: generateDemoData(city || 'Demo Location'), isFallback: true });
  }
}