import { NextRequest, NextResponse } from 'next/server';

interface MandiRecord {
  State?: string;
  state?: string;
  District?: string;
  district?: string;
  Market?: string;
  market?: string;
  Commodity?: string;
  commodity?: string;
  Variety?: string;
  variety?: string;
  Grade?: string;
  grade?: string;
  Arrival_Date?: string;
  arrival_date?: string;
  Min_Price?: string;
  min_price?: string;
  Max_Price?: string;
  max_price?: string;
  Modal_Price?: string;
  modal_price?: string;
}

function getFallbackPrices(state: string) {
  const arrivalDate = new Date().toLocaleDateString('en-IN');

  return [
    {
      state,
      district: 'N/A',
      market: 'Average Market',
      commodity: 'Rice',
      variety: 'Common',
      grade: 'FAQ',
      arrivalDate,
      minPrice: 1800,
      maxPrice: 2200,
      modalPrice: 2100,
    },
    {
      state,
      district: 'N/A',
      market: 'Average Market',
      commodity: 'Wheat',
      variety: 'Common',
      grade: 'FAQ',
      arrivalDate,
      minPrice: 2000,
      maxPrice: 2400,
      modalPrice: 2150,
    },
    {
      state,
      district: 'N/A',
      market: 'Average Market',
      commodity: 'Maize',
      variety: 'Common',
      grade: 'FAQ',
      arrivalDate,
      minPrice: 1400,
      maxPrice: 1800,
      modalPrice: 1600,
    },
    {
      state,
      district: 'N/A',
      market: 'Average Market',
      commodity: 'Cotton',
      variety: 'Common',
      grade: 'FAQ',
      arrivalDate,
      minPrice: 5500,
      maxPrice: 6500,
      modalPrice: 6000,
    },
    {
      state,
      district: 'N/A',
      market: 'Average Market',
      commodity: 'Soybean',
      variety: 'Common',
      grade: 'FAQ',
      arrivalDate,
      minPrice: 3800,
      maxPrice: 4200,
      modalPrice: 4000,
    },
  ];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const state = searchParams.get('state') || 'Maharashtra';
  const commodity = searchParams.get('commodity') || '';
  const limit = searchParams.get('limit') || '50';

  const apiKey = process.env.DATA_GOV_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 });
  }

  const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
  let url = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${apiKey}&format=json&limit=${limit}`;

  if (state) {
    url += `&filters[State]=${encodeURIComponent(state)}`;
  }

  if (commodity) {
    url += `&filters[Commodity]=${encodeURIComponent(commodity)}`;
  }

  try {
    const response = await fetch(url, {
      next: { revalidate: 1800 },
    });

    if (!response.ok) {
      throw new Error(`API responded with status: ${response.status}`);
    }

    const data = await response.json();
    const rawRecords = Array.isArray(data.records) ? data.records : [];

    if (rawRecords.length === 0) {
      throw new Error('No mandi records returned from data.gov.in');
    }

    const records = rawRecords.map((item: MandiRecord) => ({
      state: item.State || item.state || '',
      district: item.District || item.district || '',
      market: item.Market || item.market || '',
      commodity: item.Commodity || item.commodity || '',
      variety: item.Variety || item.variety || '',
      grade: item.Grade || item.grade || '',
      arrivalDate: item.Arrival_Date || item.arrival_date || '',
      minPrice: parseFloat(item.Min_Price || item.min_price || '0'),
      maxPrice: parseFloat(item.Max_Price || item.max_price || '0'),
      modalPrice: parseFloat(item.Modal_Price || item.modal_price || '0'),
    }));

    return NextResponse.json({
      success: true,
      total: data.total || records.length,
      count: records.length,
      state,
      records,
    });
  } catch (error) {
    console.error('Mandi API Error:', error);

    return NextResponse.json({
      success: false,
      error: 'Failed to fetch live mandi prices',
      records: getFallbackPrices(state),
      isFallback: true,
    });
  }
}