import type { WeatherData } from '@/types/weather';
import type { SoilParams } from '@/types/soil';
import type { FeatureVector } from '@/types/crop';

export function buildFeatureVector(weather: WeatherData, soil: SoilParams): FeatureVector {
  const rainfall = weather.current.rainfall + weather.forecast.reduce((sum, day) => sum + day.rainfall, 0);

  return {
    N: clamp(soil.N, 0, 300),
    P: clamp(soil.P, 0, 150),
    K: clamp(soil.K, 0, 300),
    temperature: round1(weather.current.temperature),
    humidity: clamp(weather.current.humidity, 0, 100),
    ph: clamp(round1(soil.ph), 0, 14),
    rainfall: round1(rainfall),
  };
}

export function validateFeatureVector(vector: FeatureVector): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (vector.N < 0 || vector.N > 300) errors.push('N out of range');
  if (vector.P < 0 || vector.P > 150) errors.push('P out of range');
  if (vector.K < 0 || vector.K > 300) errors.push('K out of range');
  if (vector.temperature < -10 || vector.temperature > 55) errors.push('temperature out of range');
  if (vector.humidity < 0 || vector.humidity > 100) errors.push('humidity out of range');
  if (vector.ph < 0 || vector.ph > 14) errors.push('pH out of range');
  if (vector.rainfall < 0) errors.push('rainfall out of range');
  return { valid: errors.length === 0, errors };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
