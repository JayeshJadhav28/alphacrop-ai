'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/utils/formatters';

interface Analytics {
  totalRecommendations: number;
  topCrops: Array<{ crop: string; count: number; pct: number }>;
  seasonFrequency: Record<string, number>;
  avgEstimatedEarnings: number;
  riskDistribution: Record<string, number>;
}

export default function AnalyticsPage() {
  const { user, idToken, loading: authLoading } = useAuth();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || !idToken) return;

    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/analytics', { headers: { Authorization: `Bearer ${idToken}` } });
        const data = await res.json();
        if (data.success) setAnalytics(data.analytics);
      } catch {
        setError('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [user, idToken]);

  if (authLoading || loading) {
    return <div className="flex min-h-96 items-center justify-center"><Spinner size="lg" /></div>;
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mb-4 text-6xl">📊</div>
        <h2 className="mb-3 text-2xl font-bold text-gray-900">Sign In to View Analytics</h2>
        <Button onClick={() => router.push('/login')} size="lg">Sign In with Google</Button>
      </div>
    );
  }

  if (error) {
    return <div className="mx-auto max-w-xl px-4 py-20 text-center text-red-600">{error}</div>;
  }

  if (!analytics) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mb-4 text-6xl">📈</div>
        <h3 className="mb-4 text-xl font-semibold text-gray-700">No data yet</h3>
        <Button onClick={() => router.push('/dashboard')}>Get Your First Recommendation</Button>
      </div>
    );
  }

  const riskColors: Record<string, string> = { low: 'bg-green-500', medium: 'bg-yellow-500', high: 'bg-orange-500', critical: 'bg-red-500' };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">📊 Your Farm Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">Based on your last {analytics.totalRecommendations} recommendations</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Total Sessions', value: analytics.totalRecommendations, icon: '🔄', color: 'bg-blue-50' },
          { label: 'Avg Est. Earnings', value: formatCurrency(analytics.avgEstimatedEarnings), icon: '💰', color: 'bg-green-50' },
          { label: 'Favourite Crop', value: analytics.topCrops[0]?.crop || '—', icon: '🌾', color: 'bg-yellow-50' },
          { label: 'Most Common Season', value: Object.entries(analytics.seasonFrequency).sort(([, a], [, b]) => b - a)[0]?.[0] || '—', icon: '📅', color: 'bg-purple-50' },
        ].map((stat) => (
          <Card key={stat.label} className={stat.color}>
            <div className="mb-1 text-3xl">{stat.icon}</div>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-xs text-gray-500">{stat.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-900"><span>🌱</span> Your Top Recommended Crops</h2>
          <div className="space-y-3">
            {analytics.topCrops.map((item, i) => (
              <div key={item.crop}>
                <div className="mb-1 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-400">#{i + 1}</span>
                    <span className="text-sm font-medium text-gray-900">{item.crop}</span>
                  </div>
                  <div className="text-sm text-gray-500">{item.count}x ({item.pct}%)</div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-green-500" style={{ width: `${item.pct}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-900"><span>⚠️</span> Risk Level Distribution</h2>
          <div className="space-y-3">
            {Object.entries(analytics.riskDistribution).filter(([, count]) => count > 0).sort(([a], [b]) => ['low', 'medium', 'high', 'critical'].indexOf(a) - ['low', 'medium', 'high', 'critical'].indexOf(b)).map(([level, count]) => {
              const pct = Math.round((count / analytics.totalRecommendations) * 100);
              return (
                <div key={level}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-medium capitalize text-gray-700">{level} Risk</span>
                    <span className="text-sm text-gray-500">{count}x ({pct}%)</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100"><div className={`h-full rounded-full ${riskColors[level] || 'bg-gray-400'}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-900"><span>📅</span> Season Distribution</h2>
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(analytics.seasonFrequency).map(([season, count]) => {
              const pct = Math.round((count / analytics.totalRecommendations) * 100);
              return (
                <div key={season} className="rounded-xl bg-gray-50 p-4 text-center">
                  <div className="mb-2 text-3xl">{season === 'Kharif' ? '🌧️' : season === 'Rabi' ? '❄️' : '☀️'}</div>
                  <p className="font-bold text-gray-900">{season}</p>
                  <p className="text-2xl font-extrabold text-green-600">{pct}%</p>
                  <p className="text-xs text-gray-400">{count} sessions</p>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 flex items-center gap-2 font-bold text-gray-900"><span>💰</span> Earnings Insight</h2>
          <div className="space-y-4">
            <div className="rounded-xl bg-green-50 p-4 text-center">
              <p className="mb-1 text-xs text-green-600">Average Estimated Earnings</p>
              <p className="text-3xl font-extrabold text-green-700">{formatCurrency(analytics.avgEstimatedEarnings)}</p>
              <p className="mt-1 text-xs text-green-500">per acre per season</p>
            </div>
            <div className="text-center text-sm text-gray-500">
              <p>Based on AI yield predictions × live market prices</p>
              <p className="mt-1 text-xs">* Actual earnings depend on farming practices and market conditions</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}