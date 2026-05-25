import type { CropPrediction } from './crop';
import type { WeatherCurrent, ForecastDay } from './weather';
import type { SoilParams } from './soil';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface RiskAlert {
  type: 'drought' | 'flood' | 'frost' | 'wind' | 'pest';
  severity: 'warning' | 'critical';
  message: string;
  daysUntil?: number;
}

export interface Profitability {
  expectedRevenue: number;
  estimatedCost: number;
  profit?: number;
}

export interface Advisory {
  category: 'planting' | 'watering' | 'fertilizing' | 'harvesting' | 'pest' | 'disease' | 'weather' | 'market';
  message: string;
  timestamp?: string;
  priority?: 'high' | 'medium' | 'low';
}

export interface LocationData {
  lat: number;
  lon: number;
  city: string;
  state: string;
  country: string;
  source: 'gps' | 'ip';
}

export interface RecommendationResult {
  success: boolean;
  recommendationId?: string;
  topCrops: CropPrediction[];
  riskLevel: RiskLevel;
  riskAlerts: RiskAlert[];
  profitability: Profitability[];
  advisories: Advisory[];
  weatherSnapshot: WeatherCurrent;
  soilParams: SoilParams;
  forecast: ForecastDay[];
  season: string;
  location: LocationData;
  timestamp: string;
  error?: string;
}


