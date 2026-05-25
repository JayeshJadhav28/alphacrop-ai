import { NextRequest, NextResponse } from 'next/server';
import { checkSoilCache, setSoilCache } from '@/lib/firebase/firestore';
import { fetchSoilFromISRIC } from '@/lib/services/soilService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = Number(searchParams.get('lat'));
    const lon = Number(searchParams.get('lon'));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
    }

    const cached = await checkSoilCache(lat, lon).catch(() => null);
    if (cached) {
      return NextResponse.json({ success: true, soil: cached });
    }

    const soil = await fetchSoilFromISRIC(lat, lon);
    await setSoilCache(lat, lon, { ...soil }).catch(() => null);
    return NextResponse.json({ success: true, soil });
  } catch (error) {
    console.error('Soil fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch soil' }, { status: 500 });
  }
}