'use client';

import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils/formatters';
import type { CropPrediction } from '@/types/crop';
import type { Profitability } from '@/types/recommendation';

interface Props {
  crops: CropPrediction[];
  profitability: Profitability[];
}

const waterColors = {
  low: 'text-yellow-600 bg-yellow-50',
  medium: 'text-blue-600 bg-blue-50',
  high: 'text-indigo-600 bg-indigo-50',
};

export function CropComparisonTable({ crops, profitability }: Props) {
  return (
    <Card padding="none">
      <div className="border-b border-gray-100 p-5">
        <div className="flex items-center gap-2">
          <span className="text-xl">📊</span>
          <h2 className="text-lg font-bold text-gray-900">Side-by-Side Comparison</h2>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-5 py-3 text-left font-semibold text-gray-600">Crop</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-600">AI Score</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-600">Yield/Acre</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-600">Market Price</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-600">Est. Earnings</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-600">Water Need</th>
              <th className="px-4 py-3 text-center font-semibold text-gray-600">Season</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {crops.map((crop, index) => {
              const profit = profitability[index];
              const isTop = index === 0;

              return (
                <tr key={crop.name} className={`transition-colors hover:bg-gray-50 ${isTop ? 'bg-green-50/50' : ''}`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      {isTop && <span className="text-base text-yellow-500">⭐</span>}
                      <span className="text-xl">{crop.emoji}</span>
                      <div>
                        <p className="font-semibold text-gray-900">{crop.name}</p>
                        <p className="max-w-[120px] truncate text-xs text-gray-400">{crop.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      <span className={`font-bold ${crop.confidence > 0.85 ? 'text-green-600' : crop.confidence > 0.7 ? 'text-blue-600' : 'text-yellow-600'}`}>
                        {Math.round(crop.confidence * 100)}%
                      </span>
                      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-gray-200">
                        <div className="h-full rounded-full bg-green-500" style={{ width: `${crop.confidence * 100}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center font-medium text-gray-800">{crop.yieldPerAcre.toFixed(1)} t</td>
                  <td className="px-4 py-3 text-center text-gray-700">{profit ? formatCurrency(profit.expectedRevenue / Math.max(crop.yieldPerAcre, 1)) : '—'}</td>
                  <td className="px-4 py-3 text-center font-bold text-gray-700">{profit ? formatCurrency(profit.expectedRevenue) : '—'}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${waterColors[crop.waterRequirement]}`}>{crop.waterRequirement}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex flex-wrap justify-center gap-1">
                      {crop.season.map((season) => (
                        <span key={season} className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-700">{season}</span>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}