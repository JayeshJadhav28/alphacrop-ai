import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (lat && lon) {
      const apiKey = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY;
      if (apiKey) {
        const response = await fetch(
          `https://api.openweathermap.org/geo/1.0/reverse?lat=${lat}&lon=${lon}&limit=1&appid=${apiKey}`,
          { cache: 'no-store' }
        );
        const data = await response.json();
        const location = data?.[0] || null;
        return NextResponse.json({
          ok: true,
          location: location
            ? {
                lat: Number(lat),
                lon: Number(lon),
                city: location.name || 'Unknown',
                state: location.state || '',
                country: location.country || 'IN',
                source: 'gps',
              }
            : null,
        });
      }
    }

    const response = await fetch('https://ipapi.co/json/', { cache: 'no-store' });
    const data = await response.json();
    return NextResponse.json({
      ok: true,
      location: {
        lat: Number(data.latitude || 0),
        lon: Number(data.longitude || 0),
        city: data.city || 'Unknown',
        state: data.region || '',
        country: data.country_code || 'IN',
        source: 'ip',
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to resolve location' }, { status: 500 });
  }
}