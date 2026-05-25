import { Card } from '../ui/Card';
import type { Profitability } from '@/types/recommendation';

export interface ProfitabilityPanelProps {
  data?: Profitability;
  profitability?: Profitability[];
  cropName?: string;
  isLoading?: boolean;
}

export function ProfitabilityPanel({ data, profitability, cropName, isLoading }: ProfitabilityPanelProps) {
  const primary = data ?? profitability?.[0];

  if (isLoading) {
    return (
      <Card variant="elevated" className="animate-pulse">
        <div className="space-y-3">
          <div className="h-6 w-1/2 rounded bg-slate-200"></div>
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-20 rounded-lg bg-slate-100"></div>)}
          </div>
        </div>
      </Card>
    );
  }

  if (!primary) {
    return (
      <Card variant="elevated" className="text-center py-8">
        <p className="text-slate-500">Select a crop to view profitability</p>
      </Card>
    );
  }

  const netProfit = primary.expectedRevenue - primary.estimatedCost;
  const roi = ((netProfit / primary.estimatedCost) * 100).toFixed(1);
  const profitPercentage = primary.estimatedCost > 0 ? ((netProfit / primary.estimatedCost) * 100) : 0;

  return (
    <Card variant="elevated">
      <h3 className="text-lg font-bold text-slate-900 mb-4">
        Profitability Analysis{cropName ? ` - ${cropName}` : ''}
      </h3>
      
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-lg bg-amber-50 p-4 border border-amber-100">
          <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Expected Revenue</p>
          <p className="text-2xl font-bold text-amber-900">₹{primary.expectedRevenue.toLocaleString()}</p>
        </div>
        
        <div className="rounded-lg bg-red-50 p-4 border border-red-100">
          <p className="text-xs font-semibold text-red-700 uppercase tracking-wide mb-1">Estimated Cost</p>
          <p className="text-2xl font-bold text-red-900">₹{primary.estimatedCost.toLocaleString()}</p>
        </div>
        
        <div className={`rounded-lg p-4 border ${
          netProfit >= 0 
            ? 'bg-emerald-50 border-emerald-100' 
            : 'bg-orange-50 border-orange-100'
        }`}>
          <p className={`text-xs font-semibold uppercase tracking-wide mb-1 ${
            netProfit >= 0 ? 'text-emerald-700' : 'text-orange-700'
          }`}>Net Profit</p>
          <p className={`text-2xl font-bold ${
            netProfit >= 0 ? 'text-emerald-900' : 'text-orange-900'
          }`}>₹{netProfit.toLocaleString()}</p>
        </div>
        
        <div className="rounded-lg bg-blue-50 p-4 border border-blue-100">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">ROI</p>
          <p className="text-2xl font-bold text-blue-900">{roi}%</p>
        </div>
      </div>
      
      <div className="w-full bg-slate-200 rounded-full h-2">
        <div 
          className={`h-2 rounded-full transition-all ${
            profitPercentage >= 50 ? 'bg-emerald-600' :
            profitPercentage >= 20 ? 'bg-amber-600' : 'bg-red-600'
          }`}
          style={{ width: `${Math.min(profitPercentage, 100)}%` }}
        ></div>
      </div>
      <p className="text-xs text-slate-500 mt-2">Profit Margin: {profitPercentage.toFixed(1)}%</p>
    </Card>
  );
}
