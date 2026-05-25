import type { ForecastDay } from '@/types/weather';
import type { RiskAlert, RiskLevel } from '@/types/recommendation';

export function analyzeRisks(
  forecast: ForecastDay[],
  temperature: number,
  humidity: number
): { level: RiskLevel; alerts: RiskAlert[] } {
  const alerts: RiskAlert[] = [];
  let score = 0;

  const totalRain = forecast.reduce((sum, day) => sum + day.rainfall, 0);
  const floodWindow = forecast.slice(0, 3).reduce((sum, day) => sum + day.rainfall, 0);
  const highWindDay = forecast.find((day) => day.windSpeed >= 60);
  const frostIndex = forecast.findIndex((day) => day.tempMin <= 4);
  const pestRisk = humidity >= 85 && temperature >= 24 && totalRain >= 20;

  if (temperature >= 35 && totalRain < 20) {
    alerts.push({ type: 'drought', severity: 'critical', message: 'High temperature and low rainfall indicate drought stress.', daysUntil: 3 });
    score += 4;
  } else if (temperature >= 32 && totalRain < 40) {
    alerts.push({ type: 'drought', severity: 'warning', message: 'Hot and dry conditions may reduce soil moisture.', daysUntil: 5 });
    score += 2;
  }

  if (floodWindow >= 120 || totalRain >= 180) {
    alerts.push({ type: 'flood', severity: 'critical', message: 'Heavy rainfall may cause flooding or waterlogging.', daysUntil: 2 });
    score += 4;
  } else if (floodWindow >= 80) {
    alerts.push({ type: 'flood', severity: 'warning', message: 'Rainfall is building up and may saturate fields.', daysUntil: 3 });
    score += 2;
  }

  if (frostIndex >= 0) {
    alerts.push({ type: 'frost', severity: 'critical', message: 'Cold night temperatures may damage crops.', daysUntil: frostIndex + 1 });
    score += 4;
  }

  if (highWindDay) {
    alerts.push({ type: 'wind', severity: 'warning', message: 'Strong winds may damage tender crops.', daysUntil: forecast.indexOf(highWindDay) + 1 });
    score += 2;
  }

  if (pestRisk) {
    alerts.push({ type: 'pest', severity: 'warning', message: 'Warm, humid conditions can increase pest pressure.', daysUntil: 4 });
    score += 2;
  }

  const level: RiskLevel = score >= 6 ? 'critical' : score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low';
  return { level, alerts };
}
