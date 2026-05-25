'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import type { SoilParams } from '@/types/soil';

interface SoilAdvice {
  nutrient: string;
  status: string;
  severity: 'high' | 'medium' | 'low' | 'none';
  recommendation: string;
  timing: string;
}

interface Props {
  soil: SoilParams;
  topCrop?: string;
}

const severityStyles: Record<string, string> = {
  high: 'border-l-4 border-red-500 bg-red-50',
  medium: 'border-l-4 border-yellow-500 bg-yellow-50',
  low: 'border-l-4 border-blue-500 bg-blue-50',
  none: 'border-l-4 border-green-500 bg-green-50',
};

const severityIcon: Record<string, string> = {
  high: '🔴',
  medium: '🟡',
  low: '🔵',
  none: '✅',
};

const healthColors: Record<string, string> = {
  good: 'text-green-600',
  fair: 'text-yellow-600',
  poor: 'text-red-600',
};

export function SoilAdvisoryCard({ soil, topCrop }: Props) {
  const [advice, setAdvice] = useState<SoilAdvice[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState('');
  const [summary, setSummary] = useState('');

  const fetchAdvisory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/advisory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ N: soil.N, P: soil.P, K: soil.K, ph: soil.ph, targetCrop: topCrop }),
      });
      const data = await res.json();
      setAdvice(data.advice);
      setHealth(data.overallHealth);
      setSummary(data.summary);
    } catch {
      setAdvice([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🌱</span>
          <h2 className="text-lg font-bold text-gray-900">Soil Amendment Advisory</h2>
        </div>
        {health && <span className={`text-sm font-bold capitalize ${healthColors[health] || ''}`}>{health === 'good' ? '✅' : health === 'fair' ? '⚠️' : '❌'} {health} soil</span>}
      </div>

      {!advice && !loading && (
        <div className="py-6 text-center">
          <p className="mb-4 text-sm text-gray-500">Get personalized fertilizer and soil amendment recommendations</p>
          <Button variant="outline" onClick={fetchAdvisory}>🧪 Analyse My Soil</Button>
        </div>
      )}

      {loading && <div className="flex justify-center py-8"><Spinner size="md" /></div>}

      {advice && !loading && (
        <div className="space-y-3">
          {summary && <p className="mb-3 text-sm text-gray-600">{summary}</p>}
          {advice.map((item, i) => (
            <div key={i} className={`rounded-lg p-3 ${severityStyles[item.severity] || ''}`}>
              <div className="flex items-start gap-2">
                <span>{severityIcon[item.severity]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    {item.nutrient}
                    <span className="ml-2 text-xs font-normal capitalize text-gray-500">({item.status.replace('_', ' ')})</span>
                  </p>
                  <p className="mt-1 text-sm text-gray-700">{item.recommendation}</p>
                  {item.timing && item.timing !== '—' && <p className="mt-1 text-xs text-gray-400">⏱️ When: {item.timing}</p>}
                </div>
              </div>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={fetchAdvisory} className="mt-2">🔄 Re-analyse</Button>
        </div>
      )}
    </Card>
  );
}