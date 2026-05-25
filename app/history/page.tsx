'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';

interface HistoryEntry {
  id: string;
  timestamp: string;
  season: string;
  provider?: string;
  location?: { lat: number; lon: number; city: string; state: string };
  soilParams?: { N: number; P: number; K: number; ph: number; source: string; texture?: string };
  topCrops?: Array<{ name: string; confidence: number; yieldPerAcre?: number; emoji?: string }>;
  riskLevel?: string;
  riskAlerts?: Array<{ type: string; severity: string; message: string }>;
  profitability?: Array<{ crop?: string; expectedRevenue: number; estimatedCost: number }>;
  advisories?: Array<{ category: string; message: string; priority?: string }>;
  weatherSnapshot?: { temperature: number; humidity: number; rainfall: number };
  source?: string;
}

const RISK_COLORS: Record<string, string> = {
  low: 'bg-green-100 text-green-700 border-green-200',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  critical: 'bg-red-100 text-red-700 border-red-200',
};

const RISK_ICONS: Record<string, string> = {
  low: '🟢', medium: '🟡', high: '🟠', critical: '🔴',
};

function HistoryCard({ entry, onDelete }: { entry: HistoryEntry; onDelete: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { idToken } = useAuth();

  const topCrop = entry.topCrops?.[0];
  const riskKey = (entry.riskLevel || 'low') as keyof typeof RISK_COLORS;
  const date = new Date(entry.timestamp);

  const handleDelete = async () => {
    if (!confirm('Delete this recommendation from history?')) return;
    setDeleting(true);
    try {
      await fetch(`/api/history?id=${entry.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      onDelete(entry.id);
    } catch {
      alert('Failed to delete. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{topCrop?.emoji || '🌾'}</span>
          <div>
            <p className="font-bold text-gray-900 text-base leading-tight">
              {topCrop?.name || 'AI Crop Report'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">
              📍 {entry.location?.city || 'Unknown'}, {entry.location?.state || ''}
              {entry.location?.lat && (
                <span className="ml-1 text-gray-300">
                  ({entry.location.lat.toFixed(3)}, {entry.location.lon.toFixed(3)})
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${RISK_COLORS[riskKey]}`}>
            {RISK_ICONS[riskKey]} {(entry.riskLevel || 'low').toUpperCase()} RISK
          </span>
          <span className="text-xs text-gray-400">
            {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            {' '}·{' '}
            {date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Quick stats row */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <div className="rounded-lg bg-green-50 p-2.5 text-center">
          <p className="text-xs text-green-600 font-medium">Season</p>
          <p className="text-sm font-bold text-green-900">{entry.season || '—'}</p>
        </div>
        <div className="rounded-lg bg-blue-50 p-2.5 text-center">
          <p className="text-xs text-blue-600 font-medium">Confidence</p>
          <p className="text-sm font-bold text-blue-900">
            {topCrop ? `${Math.round(topCrop.confidence * 100)}%` : '—'}
          </p>
        </div>
        <div className="rounded-lg bg-amber-50 p-2.5 text-center">
          <p className="text-xs text-amber-600 font-medium">Est. Revenue</p>
          <p className="text-sm font-bold text-amber-900">
            {entry.profitability?.[0]?.expectedRevenue
              ? `₹${Math.round(entry.profitability[0].expectedRevenue / 1000)}K`
              : '—'}
          </p>
        </div>
      </div>

      {/* All crops pills */}
      {entry.topCrops && entry.topCrops.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-3">
          {entry.topCrops.map((c, i) => (
            <span
              key={c.name}
              className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full font-medium ${
                i === 0
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {c.emoji || '🌾'} {c.name}
              <span className="opacity-70">· {Math.round(c.confidence * 100)}%</span>
            </span>
          ))}
        </div>
      )}

      {/* Soil summary */}
      {entry.soilParams && (
        <div className="flex items-center gap-3 text-xs text-gray-500 mb-3 bg-gray-50 rounded-lg px-3 py-2">
          <span>🌱 Soil</span>
          <span>N: <strong className="text-gray-700">{entry.soilParams.N}</strong></span>
          <span>P: <strong className="text-gray-700">{entry.soilParams.P}</strong></span>
          <span>K: <strong className="text-gray-700">{entry.soilParams.K}</strong></span>
          <span>pH: <strong className="text-gray-700">{entry.soilParams.ph}</strong></span>
          <span className="ml-auto capitalize text-gray-400">via {entry.soilParams.source}</span>
        </div>
      )}

      {/* Expand / collapse */}
      <div className="flex items-center justify-between border-t border-gray-100 pt-3">
        <div className="flex gap-1.5">
          {entry.source && (
            <span className="text-xs bg-purple-50 text-purple-600 px-2 py-0.5 rounded-full">
              🤖 {entry.provider || 'AI'}
            </span>
          )}
          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
            ID: {entry.id.slice(0, 8)}…
          </span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setExpanded((e) => !e)}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            {expanded ? '▲ Less' : '▼ Details'}
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors disabled:opacity-50"
          >
            {deleting ? '...' : '🗑 Delete'}
          </button>
        </div>
      </div>

      {/* Expanded details */}
      {expanded && (
        <div className="mt-4 space-y-4 border-t border-gray-100 pt-4 animate-fade-in">

          {/* Risk Alerts */}
          {entry.riskAlerts && entry.riskAlerts.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">⚠️ Risk Alerts</h4>
              <div className="space-y-1.5">
                {entry.riskAlerts.map((alert, i) => (
                  <div key={i} className={`text-xs px-3 py-2 rounded-lg border ${RISK_COLORS[alert.severity] || RISK_COLORS.medium}`}>
                    <span className="font-bold capitalize">{alert.type}</span>: {alert.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Profitability */}
          {entry.profitability && entry.profitability.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">💰 Profitability Breakdown</h4>
              <div className="space-y-1.5">
                {entry.profitability.map((p, i) => (
                  <div key={i} className="flex items-center justify-between text-xs bg-green-50 rounded-lg px-3 py-2">
                    <span className="font-semibold text-gray-700">{p.crop || entry.topCrops?.[i]?.name || `Crop ${i + 1}`}</span>
                    <div className="flex gap-4">
                      <span>Revenue: <strong className="text-green-700">₹{p.expectedRevenue?.toLocaleString('en-IN')}</strong></span>
                      <span>Cost: <strong className="text-red-600">₹{p.estimatedCost?.toLocaleString('en-IN')}</strong></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Advisories */}
          {entry.advisories && entry.advisories.length > 0 && (
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">💡 Advisories</h4>
              <div className="space-y-1.5">
                {entry.advisories.map((a, i) => (
                  <div key={i} className="text-xs bg-blue-50 rounded-lg px-3 py-2 flex items-start gap-2">
                    <span className="font-bold text-blue-700 capitalize">{a.category}</span>
                    <span className="text-gray-600">{a.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Weather snapshot */}
          {entry.weatherSnapshot && (
            <div>
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">🌤️ Weather at Time of Analysis</h4>
              <div className="flex gap-4 text-xs bg-sky-50 rounded-lg px-3 py-2">
                <span>🌡️ <strong>{entry.weatherSnapshot.temperature}°C</strong></span>
                <span>💧 <strong>{entry.weatherSnapshot.humidity}%</strong></span>
                <span>🌧️ <strong>{entry.weatherSnapshot.rainfall}mm</strong></span>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function HistoryPage() {
  const { user, idToken, loading: authLoading } = useAuth();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    if (!user || !idToken) return;

    const fetchHistory = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/history?limit=${limit}`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const data = await res.json();
        if (data.success) {
          setHistory(data.history || []);
        } else {
          setError(data.error || 'Failed to fetch history');
        }
      } catch {
        setError('Network error. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [user, idToken, limit]);

  const handleDelete = (id: string) => {
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  if (authLoading) {
    return <div className="flex min-h-96 items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mb-4 text-6xl">📋</div>
        <h2 className="mb-2 text-2xl font-bold text-gray-900">Sign In to View History</h2>
        <p className="mb-6 text-gray-500 text-sm">Your past crop recommendations are saved when you're signed in.</p>
        <Button onClick={() => router.push('/login')} size="lg">Sign In with Google</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">📋 Recommendation History</h1>
          <p className="mt-1 text-sm text-gray-500">
            {loading ? 'Loading...' : `${history.length} saved analysis${history.length !== 1 ? 'es' : ''}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.push('/analytics')}>
            📊 Analytics
          </Button>
          <Button variant="primary" size="sm" onClick={() => router.push('/dashboard')}>
            🌾 New Analysis
          </Button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          ⚠️ {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      )}

      {/* Empty state */}
      {!loading && history.length === 0 && !error && (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 py-16 text-center">
          <div className="mb-3 text-6xl">🌱</div>
          <h3 className="mb-2 text-xl font-bold text-gray-700">No analyses yet</h3>
          <p className="mb-6 text-sm text-gray-500">
            Run your first AI crop recommendation to start building your history.
          </p>
          <Button onClick={() => router.push('/dashboard')}>
            🚀 Get First Recommendation
          </Button>
        </div>
      )}

      {/* History list */}
      {!loading && history.length > 0 && (
        <div className="space-y-4">
          {history.map((entry) => (
            <HistoryCard key={entry.id} entry={entry} onDelete={handleDelete} />
          ))}

          {/* Load more */}
          {history.length >= limit && (
            <div className="flex justify-center pt-2">
              <Button variant="outline" onClick={() => setLimit((l) => l + 10)}>
                Load More
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
