import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { CropPrediction } from '@/types/crop';

export interface CropRecommendationCardProps {
  crop?: CropPrediction;
  rank?: number;
  estimatedEarnings?: number;
  pricePerTon?: number;
  isLoading?: boolean;
}

export function CropRecommendationCard({ crop, rank, estimatedEarnings, pricePerTon, isLoading }: CropRecommendationCardProps) {
  if (isLoading) {
    return (
      <Card variant="elevated" className="animate-pulse">
        <div className="h-12 w-12 rounded-lg bg-slate-200 mb-4"></div>
        <div className="h-6 w-3/4 rounded bg-slate-200 mb-3"></div>
        <div className="h-4 w-full rounded bg-slate-100 mb-2"></div>
        <div className="h-4 w-2/3 rounded bg-slate-100"></div>
      </Card>
    );
  }

  if (!crop) {
    return (
      <Card variant="elevated" className="text-center py-8">
        <p className="text-slate-500">Select a location to get crop recommendations</p>
      </Card>
    );
  }

  return (
    <Card variant="elevated">
      <div className="flex items-start justify-between mb-4">
        <div>
          {typeof rank === 'number' && (
            <div className="mb-2 inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-700">
              #{rank}
            </div>
          )}
          <div className="text-5xl mb-3">{crop.emoji || '🌾'}</div>
          <h3 className="text-2xl font-bold text-emerald-900">{crop.name}</h3>
        </div>
        <Badge variant="success">
          {Math.round(crop.confidence * 100)}% match
        </Badge>
      </div>
      
      <p className="text-slate-600 mb-4">{crop.description}</p>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg bg-emerald-50 p-3">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Water Need</p>
          <p className="text-lg font-bold text-emerald-900 mt-1">{crop.waterRequirement}</p>
        </div>
        <div className="rounded-lg bg-blue-50 p-3">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Season</p>
          <p className="text-lg font-bold text-blue-900 mt-1">{crop.season?.join(', ')}</p>
        </div>
      </div>

      {(estimatedEarnings != null || pricePerTon != null) && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-amber-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Est. Earnings</p>
            <p className="mt-1 text-lg font-bold text-amber-900">₹{(estimatedEarnings || 0).toLocaleString()}</p>
          </div>
          <div className="rounded-lg bg-blue-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Market Price</p>
            <p className="mt-1 text-lg font-bold text-blue-900">₹{(pricePerTon || 0).toLocaleString()}/t</p>
          </div>
        </div>
      )}
      
      {crop.yieldPerAcre > 0 && (
        <div className="mt-4 rounded-lg bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Expected Yield</p>
          <p className="text-2xl font-bold text-amber-900 mt-1">{crop.yieldPerAcre.toFixed(1)} tons/acre</p>
        </div>
      )}
    </Card>
  );
}
