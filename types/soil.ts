export interface SoilParams {
  N: number;
  P: number;
  K: number;
  ph: number;
  source: 'manual' | 'api' | 'cache';
  texture?: string;
}

export interface SoilCacheEntry extends SoilParams {
  lat: number;
  lon: number;
  fetchedAt: string;
}
