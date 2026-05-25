'use client';

import { Card } from '@/components/ui/Card';
import type { SoilParams } from '@/types/soil';

interface Props {
  soil: SoilParams;
}

interface SoilMetric {
  key: keyof Omit<SoilParams, 'source' | 'texture'>;
  label: string;
  unit: string;
  min: number;
  max: number;
  idealMin: number;
  idealMax: number;
  icon: string;
}

const METRICS: SoilMetric[] = [
  { key: 'N', label: 'Nitrogen', unit: 'mg/kg', min: 0, max: 300, idealMin: 60, idealMax: 120, icon: '🟢' },
  { key: 'P', label: 'Phosphorus', unit: 'mg/kg', min: 0, max: 150, idealMin: 30, idealMax: 70, icon: '🟡' },
  { key: 'K', label: 'Potassium', unit: 'mg/kg', min: 0, max: 300, idealMin: 30, idealMax: 80, icon: '🔵' },
  { key: 'ph', label: 'Soil pH', unit: '', min: 0, max: 14, idealMin: 6.0, idealMax: 7.5, icon: '⚗️' },
];

function getStatus(value: number, idealMin: number, idealMax: number) {
  if (value < idealMin * 0.7 || value > idealMax * 1.3) return { label: 'Poor', color: 'text-red-600', bg: 'bg-red-500' };
  if (value < idealMin || value > idealMax) return { label: 'Fair', color: 'text-yellow-600', bg: 'bg-yellow-500' };
  return { label: 'Ideal', color: 'text-green-600', bg: 'bg-green-500' };
}

export function SoilHealthMeter({ soil }: Props) {
  const overallScore = METRICS.reduce((sum, metric) => {
    const value = soil[metric.key] as number;
    const { label } = getStatus(value, metric.idealMin, metric.idealMax);
    return sum + (label === 'Ideal' ? 100 : label === 'Fair' ? 60 : 20);
  }, 0) / METRICS.length;

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🧪</span>
          <h2 className="text-lg font-bold text-gray-900">Soil Health</h2>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-extrabold ${overallScore >= 80 ? 'text-green-600' : overallScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
            {Math.round(overallScore)}
          </div>
          <div className="text-xs text-gray-400">Health Score</div>
        </div>
      </div>

      <div className="space-y-4">
        {METRICS.map((metric) => {
          const value = soil[metric.key] as number;
          const pct = Math.min(100, (value / metric.max) * 100);
          const status = getStatus(value, metric.idealMin, metric.idealMax);
          const idealStartPct = (metric.idealMin / metric.max) * 100;
          const idealEndPct = (metric.idealMax / metric.max) * 100;

          return (
            <div key={metric.key}>
              <div className="mb-1 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="text-sm">{metric.icon}</span>
                  <span className="text-sm font-medium text-gray-700">{metric.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-900">
                    {typeof value === 'number' ? value.toFixed(metric.key === 'ph' ? 1 : 0) : value}
                    {metric.unit && ` ${metric.unit}`}
                  </span>
                  <span className={`text-xs font-medium ${status.color}`}>{status.label}</span>
                </div>
              </div>

              <div className="relative h-3 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="absolute top-0 bottom-0 bg-green-100"
                  style={{ left: `${idealStartPct}%`, width: `${idealEndPct - idealStartPct}%` }}
                />
                <div
                  className={`absolute top-0 left-0 bottom-0 rounded-full transition-all duration-700 ${status.bg}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-0.5 flex justify-between text-xs text-gray-400">
                <span>{metric.min}</span>
                <span className="text-green-500">Ideal: {metric.idealMin}–{metric.idealMax}</span>
                <span>{metric.max}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 border-t border-gray-100 pt-3 text-center text-xs text-gray-400">
        Source: {soil.source === 'api' ? '🛰️ SoilGrids API' : soil.source === 'cache' ? '💾 Cached' : '✏️ Manual Input'}
      </div>
    </Card>
  );
}