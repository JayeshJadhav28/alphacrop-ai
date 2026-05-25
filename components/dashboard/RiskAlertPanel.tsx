import { Alert } from '../ui/Alert';
import { Card } from '../ui/Card';
import type { RiskAlert } from '@/types/recommendation';

export interface RiskAlertPanelProps {
  alerts?: RiskAlert[];
  riskLevel?: string;
  isLoading?: boolean;
}

export function RiskAlertPanel({ alerts = [], riskLevel, isLoading }: RiskAlertPanelProps) {
  if (isLoading) {
    return (
      <Card variant="elevated">
        <div className="animate-pulse space-y-3">
          {[1, 2].map(i => (
            <div key={i} className="h-16 rounded-lg bg-slate-100"></div>
          ))}
        </div>
      </Card>
    );
  }

  if (alerts.length === 0) {
    return (
      <Card variant="elevated" className="text-center py-8">
        <p className="text-emerald-600 font-semibold">✓ No risk alerts detected</p>
        <p className="text-sm text-slate-500 mt-1">Conditions look favorable for farming</p>
      </Card>
    );
  }

  return (
    <Card variant="elevated">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-900">Risk Alerts</h3>
        {riskLevel && (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            {riskLevel}
          </span>
        )}
      </div>
      <div className="space-y-3">
        {alerts.map((alert, idx) => {
          const variantMap = {
            critical: 'error' as const,
            warning: 'warning' as const,
          };
          return (
            <Alert 
              key={idx}
              variant={variantMap[alert.severity] || 'warning'}
              title={alert.type.charAt(0).toUpperCase() + alert.type.slice(1)}
            >
              {alert.message}
              {alert.daysUntil && ` (Expected in ${alert.daysUntil} days)`}
            </Alert>
          );
        })}
      </div>
    </Card>
  );
}
