import type {
  MandiApiResponse,
  MandiFilters,
  MandiPrice,
  MarketData,
  MarketPrice,
} from '@/types/market';

// Static fallback prices (INR per quintal = 100kg)
const STATIC_PRICES: Record<string, number> = {
  rice: 2183,
  wheat: 2275,
  maize: 1870,
  cotton: 6620,
  sugarcane: 315,
  soybean: 4600,
  chickpea: 5440,
  lentil: 6000,
  mustard: 5650,
  groundnut: 6377,
  jute: 4225,
  coffee: 4500,
  coconut: 3100,
  papaya: 1500,
  orange: 2400,
  apple: 7000,
  mungbean: 8558,
  blackgram: 6950,
  pigeonpeas: 7000,
  mothbeans: 5555,
  pomegranate: 5000,
  grapes: 4000,
  watermelon: 1200,
};

export async function fetchMarketPrices(state: string): Promise<MarketData> {
  const res = await fetch(`/api/market?region=${encodeURIComponent(state)}`);
  if (!res.ok) {
    // Return static fallback
    return getStaticMarketData();
  }
  return res.json();
}

export function getStaticMarketData(): MarketData {
  const prices: MarketPrice[] = Object.entries(STATIC_PRICES).map(([crop, price]) => ({
    crop,
    pricePerQuintal: price,
    state: 'National Average',
    market: 'Static Reference',
    date: new Date().toISOString().split('T')[0],
  }));

  return {
    prices,
    fetchedAt: new Date().toISOString(),
    source: 'static',
  };
}

export function getPriceForCrop(marketData: MarketData, cropName: string): number {
  const cropLower = cropName.toLowerCase();
  const match = marketData.prices.find(
    (p) => p.crop.toLowerCase() === cropLower || cropLower.includes(p.crop.toLowerCase())
  );
  return match?.pricePerQuintal || STATIC_PRICES[cropLower] || 2000;
}

export async function fetchMandiPrices(
  filters: MandiFilters
): Promise<MandiApiResponse> {
  const params = new URLSearchParams({
    state: filters.state,
    limit: String(filters.limit || 50),
  });

  if (filters.commodity) {
    params.append('commodity', filters.commodity);
  }

  const response = await fetch(`/api/mandi?${params.toString()}`);

  if (!response.ok) {
    throw new Error('Failed to fetch mandi prices');
  }

  return response.json();
}

export function getAveragePrice(records: MandiPrice[], commodity: string): number {
  const filtered = records.filter(
    (record) => record.commodity.toLowerCase() === commodity.toLowerCase()
  );

  if (filtered.length === 0) return 0;

  const total = filtered.reduce((sum, record) => sum + record.modalPrice, 0);
  return Math.round(total / filtered.length);
}

export function getPriceTrend(
  minPrice: number,
  maxPrice: number,
  modalPrice: number
): 'high' | 'medium' | 'low' {
  const range = maxPrice - minPrice;
  const position = modalPrice - minPrice;
  const ratio = range > 0 ? position / range : 0.5;

  if (ratio > 0.66) return 'high';
  if (ratio > 0.33) return 'medium';
  return 'low';
}

export function formatIndianPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function getUniqueCommodities(records: MandiPrice[]): string[] {
  return [...new Set(records.map((record) => record.commodity))].sort();
}

export function getUniqueMarkets(records: MandiPrice[]): string[] {
  return [...new Set(records.map((record) => record.market))].sort();
}

export { STATIC_PRICES };
