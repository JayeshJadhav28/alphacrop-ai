import { NextRequest, NextResponse } from 'next/server';
import { getStaticMarketData } from '@/lib/services/marketService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region') || 'National';

    const apiKey = process.env.DATA_GOV_API_KEY || process.env.NEXT_PUBLIC_DATA_GOV_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ success: true, market: getStaticMarketData(), region });
    }

    const response = await fetch(
      `https://api.data.gov.in/resource/55f7f9f7-5c0b-4e5c-b0fc-3d7f5ce38108?api-key=${apiKey}&format=json`,
      { cache: 'no-store' }
    );
    if (!response.ok) {
      return NextResponse.json({ success: true, market: getStaticMarketData(), region });
    }

    const data = await response.json();
    return NextResponse.json({ success: true, market: data, region });
  } catch {
    return NextResponse.json({ success: true, market: getStaticMarketData(), region: 'fallback' });
  }
}