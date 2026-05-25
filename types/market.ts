export interface MarketPrice {
  crop: string;
  pricePerQuintal: number;
  state: string;
  market: string;
  date: string;
}

export interface MarketData {
  prices: MarketPrice[];
  fetchedAt: string;
  source: 'live' | 'static';
}

export interface MandiPrice {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  grade: string;
  arrivalDate: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface MandiApiResponse {
  success: boolean;
  total?: number;
  count: number;
  state: string;
  records: MandiPrice[];
  error?: string;
  isFallback?: boolean;
}

export interface MandiFilters {
  state: string;
  commodity?: string;
  limit?: number;
}
