import { Card } from '../ui/Card';
import type { Advisory } from '@/types/recommendation';

export interface AdvisorySectionProps {
  advisories?: Advisory[];
  advisory?: Advisory[];
  isLoading?: boolean;
}

const ADVISORY_ICONS: Record<string, string> = {
  planting: '🌱',
  watering: '💧',
  fertilizing: '🪨',
  harvesting: '🌾',
  pest: '🐛',
  disease: '⚠️',
  weather: '⛈️',
  market: '💰',
};

export function AdvisorySection({ advisories, advisory, isLoading }: AdvisorySectionProps) {
  const items = advisories ?? advisory ?? [];

  if (isLoading) {
    return (
      <Card variant="elevated" className="animate-pulse">
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 rounded-lg bg-slate-100"></div>
          ))}
        </div>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card variant="elevated" className="text-center py-8">
        <p className="text-slate-500">No advisories available yet</p>
      </Card>
    );
  }

  return (
    <Card variant="elevated">
      <h3 className="text-lg font-bold text-slate-900 mb-4">Farming Advisories</h3>
      <div className="space-y-3">
        {items.map((advisoryItem, idx) => {
          const icon = ADVISORY_ICONS[advisoryItem.category?.toLowerCase() || 'planting'] || '🌾';
          const categoryColors: Record<string, { bg: string; border: string; text: string }> = {
            planting: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700' },
            watering: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700' },
            fertilizing: { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700' },
            harvesting: { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-700' },
            pest: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700' },
            disease: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' },
            weather: { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700' },
            market: { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700' },
          };
          const colors = categoryColors[advisoryItem.category?.toLowerCase() || 'planting'] || categoryColors.planting;
          
          return (
            <div key={idx} className={`rounded-lg border p-3 ${colors.bg} ${colors.border}`}>
              <div className="flex gap-3">
                <span className="text-2xl flex-shrink-0">{icon}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${colors.text} mb-0.5`}>
                    {advisoryItem.category}
                  </p>
                  <p className="text-sm text-slate-700">{advisoryItem.message}</p>
                  {advisoryItem.timestamp && (
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(advisoryItem.timestamp).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
