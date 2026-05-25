import { NextRequest, NextResponse } from 'next/server';
import { checkWeatherCache, setWeatherCache } from '@/lib/firebase/firestore';
import { fetchWeatherFromOWM } from '@/lib/services/weatherService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get('lat'));
    const lon = Number(searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
    }

    const cached = await checkWeatherCache(lat, lon).catch(() => null);
    if (cached) {
      return NextResponse.json({ success: true, weather: cached });
    }

    const apiKey = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OpenWeatherMap key missing' }, { status: 500 });
    }

    const weather = await fetchWeatherFromOWM(lat, lon, apiKey);
    await setWeatherCache(lat, lon, { current: weather.current, forecast: weather.forecast }).catch(() => null);
    return NextResponse.json({ success: true, weather });
  } catch (error) {
    console.error('Weather fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch weather' }, { status: 500 });
  }
}