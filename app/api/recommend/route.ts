import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { buildFeatureVector } from '@/lib/utils/featureBuilder';
import { analyzeRisks } from '@/lib/utils/riskAnalyzer';
import { fetchWeatherFromOWM } from '@/lib/services/weatherService';
import { fetchSoilFromISRIC } from '@/lib/services/soilService';
import { getStaticMarketData, getPriceForCrop } from '@/lib/services/marketService';
import { getCropPredictions, getCropYield } from '@/lib/services/mlService';
import { getSeason } from '@/lib/utils/formatters';
import { getDefaultSoilParams } from '@/lib/services/soilService';
import type { WeatherData } from '@/types/weather';
import type { SoilParams } from '@/types/soil';

const Schema = z.object({
  lat: z.number(),
  lon: z.number(),
  city: z.string().optional().default(''),
  state: z.string().optional().default(''),
  season: z.string().optional(),
  soilParams: z.object({
    N: z.number(),
    P: z.number(),
    K: z.number(),
    ph: z.number(),
    source: z.enum(['manual', 'api', 'cache']),
    texture: z.string().optional(),
  }).optional(),
});

type AdvisoryPriority = 'low' | 'medium' | 'high';

type Advisory = {
  category: string;
  message: string;
  timestamp: string;
  priority: AdvisoryPriority;
};

function buildAdvisories(riskLevel: string) {
  const advisories: Advisory[] = [
    { category: 'planting', message: 'Prepare your field before sowing and verify soil moisture.', timestamp: new Date().toISOString(), priority: 'medium' },
    { category: 'watering', message: 'Adjust irrigation based on rainfall and forecast conditions.', timestamp: new Date().toISOString(), priority: 'low' },
  ];

  if (riskLevel === 'high' || riskLevel === 'critical') {
    advisories.push({ category: 'weather', message: 'Monitor short-term weather shifts before planting a high-value crop.', timestamp: new Date().toISOString(), priority: 'high' });
  }

  return advisories;
}

function getFallbackWeather(lat: number, lon: number): WeatherData {
  return {
    current: {
      temperature: 28,
      humidity: 65,
      rainfall: 0,
      windSpeed: 10,
      description: 'partly cloudy',
      icon: '02d',
      feelsLike: 30,
      pressure: 1012,
    },
    forecast: Array.from({ length: 7 }, (_, index) => ({
      date: new Date(Date.now() + index * 86400000).toISOString().split('T')[0],
      tempMax: 30,
      tempMin: 22,
      rainfall: index % 3 === 0 ? 2 : 0,
      humidity: 60,
      windSpeed: 10,
      description: 'partly cloudy',
      icon: '02d',
    })),
    fetchedAt: new Date().toISOString(),
    source: 'cache',
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
    }

    const market = getStaticMarketData();
    const apiKey = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY;
    const weather = apiKey
      ? await fetchWeatherFromOWM(parsed.data.lat, parsed.data.lon, apiKey).catch(() => getFallbackWeather(parsed.data.lat, parsed.data.lon))
      : getFallbackWeather(parsed.data.lat, parsed.data.lon);

    const soil: SoilParams = parsed.data.soilParams || (apiKey
      ? await fetchSoilFromISRIC(parsed.data.lat, parsed.data.lon).catch(() => getDefaultSoilParams())
      : getDefaultSoilParams());
    const season = parsed.data.season || getSeason();
    const featureVector = buildFeatureVector(weather, soil);
    const { level, alerts } = analyzeRisks(weather.forecast, weather.current.temperature, weather.current.humidity);
    const predictions = await getCropPredictions(featureVector);

    const topCrops = await Promise.all(predictions.map(async (crop) => ({
      ...crop,
      yieldPerAcre: await getCropYield(crop.name, featureVector),
    })));

    const profitability = topCrops.map((crop) => {
      const pricePerTon = getPriceForCrop(market, crop.name);
      const expectedRevenue = Math.round((crop.yieldPerAcre * pricePerTon) / 1000);
      const estimatedCost = Math.round(Math.max(25000, crop.yieldPerAcre * 6000));
      return {
        crop: crop.name,
        expectedRevenue,
        estimatedCost,
        profit: expectedRevenue - estimatedCost,
      };
    });

    const result = {
      success: true,
      topCrops,
      riskLevel: level,
      riskAlerts: alerts,
      profitability,
      advisories: buildAdvisories(level),
      weatherSnapshot: weather.current,
      soilParams: soil,
      forecast: weather.forecast,
      season,
      location: {
        lat: parsed.data.lat,
        lon: parsed.data.lon,
        city: parsed.data.city || 'Unknown',
        state: parsed.data.state || '',
        country: 'IN',
        source: parsed.data.soilParams?.source === 'api' ? 'gps' : 'ip',
      },
      timestamp: new Date().toISOString(),
    };

    const authHeader = request.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
        const recommendationId = await adminDb.collection('recommendations').add({
          userId: decoded.uid,
          ...result,
          timestamp: new Date(),
        });
        return NextResponse.json({ ...result, recommendationId: recommendationId.id });
      } catch {
        return NextResponse.json(result);
      }
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Recommendation error:', error);
    return NextResponse.json({ success: false, error: 'Failed to generate recommendation' }, { status: 500 });
  }
}