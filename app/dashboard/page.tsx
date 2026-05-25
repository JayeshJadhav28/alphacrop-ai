'use client';

import { useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useLocation } from '@/hooks/useLocation';
import { useWeather } from '@/hooks/useWeather';
import { useAuth } from '@/components/auth/AuthProvider';
import { LocationWeatherCard } from '@/components/dashboard/LocationWeatherCard';
import { SoilInputForm } from '@/components/dashboard/SoilInputForm';
import { CropRecommendationCard } from '@/components/dashboard/CropRecommendationCard';
import { RiskAlertPanel } from '@/components/dashboard/RiskAlertPanel';
import { ProfitabilityPanel } from '@/components/dashboard/ProfitabilityPanel';
import { AdvisorySection } from '@/components/dashboard/AdvisorySection';
import { WeatherForecastChart } from '@/components/dashboard/WeatherForecastChart';
import { SoilHealthMeter } from '@/components/dashboard/SoilHealthMeter';
import { CropComparisonTable } from '@/components/dashboard/CropComparisonTable';
import { ShareRecommendation } from '@/components/dashboard/ShareRecommendation';
import { SoilAdvisoryCard } from '@/components/dashboard/SoilAdvisoryCard';
import MandiPriceSection from '@/components/dashboard/MandiPriceSection';
import AgentPanel from '@/components/dashboard/AgentPanel';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { getSeason } from '@/lib/utils/formatters';
import type { SoilParams } from '@/types/soil';
import type { RecommendationResult } from '@/types/recommendation';
import type { CropPrediction } from '@/types/crop';

// ─── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_SOIL: SoilParams = {
  N: 90,
  P: 42,
  K: 43,
  ph: 6.5,
  source: 'manual',
};

const TABS = [
  { id: 'overview', label: 'Overview', icon: '🌾', desc: 'Crops & Risk' },
  { id: 'compare', label: 'Compare', icon: '📊', desc: 'Side-by-side' },
  { id: 'earnings', label: 'Earnings', icon: '💰', desc: 'Profitability' },
  { id: 'soil', label: 'Soil', icon: '🧪', desc: 'Soil Analysis' },
  { id: 'weather', label: 'Weather', icon: '🌤️', desc: 'Forecast' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const QUICK_SOIL_PRESETS = [
  { label: 'Sandy', icon: '🏜️', values: { N: 40, P: 20, K: 30, ph: 6.0 } },
  { label: 'Loamy', icon: '🌱', values: { N: 90, P: 42, K: 43, ph: 6.5 } },
  { label: 'Clay', icon: '🏔️', values: { N: 120, P: 60, K: 80, ph: 7.0 } },
  { label: 'Alluvial', icon: '💧', values: { N: 100, P: 55, K: 60, ph: 7.2 } },
];

const STEPS = [
  { id: 1, label: 'Location', icon: '📍', desc: 'Auto-detected' },
  { id: 2, label: 'Soil', icon: '🌱', desc: 'Enter or auto-fetch' },
  { id: 3, label: 'Analyze', icon: '🤖', desc: 'AI processing' },
  { id: 4, label: 'Results', icon: '✅', desc: 'View insights' },
];

// ─── Sub-components ──────────────────────────────────────────────────────────

function StepIndicator({
  currentStep,
  hasResult,
}: {
  currentStep: number;
  hasResult: boolean;
}) {
  return (
    <div className="flex items-center justify-between w-full max-w-lg mx-auto">
      {STEPS.map((step, i) => {
        const isComplete = currentStep > step.id || (step.id === 4 && hasResult);
        const isActive = currentStep === step.id;
        const isLast = i === STEPS.length - 1;

        return (
          <div key={step.id} className="flex items-center flex-1">
            {/* Step circle */}
            <div className="flex flex-col items-center gap-1 flex-shrink-0">
              <div
                className={`
                  w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold
                  transition-all duration-300
                  ${isComplete
                    ? 'bg-green-600 text-white shadow-md shadow-green-200'
                    : isActive
                    ? 'bg-white border-2 border-green-600 text-green-700 shadow-md'
                    : 'bg-gray-100 text-gray-400 border-2 border-gray-200'
                  }
                `}
              >
                {isComplete ? '✓' : step.icon}
              </div>
              <div className="text-center hidden sm:block">
                <p
                  className={`text-xs font-semibold leading-none ${
                    isActive || isComplete
                      ? 'text-green-700'
                      : 'text-gray-400'
                  }`}
                >
                  {step.label}
                </p>
              </div>
            </div>

            {/* Connector line */}
            {!isLast && (
              <div className="flex-1 mx-1.5">
                <div className="h-0.5 w-full bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full transition-all duration-700"
                    style={{ width: currentStep > step.id ? '100%' : '0%' }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function QuickStatCard({
  icon,
  label,
  value,
  sub,
  color = 'green',
}: {
  icon: string;
  label: string;
  value: string;
  sub?: string;
  color?: 'green' | 'blue' | 'orange' | 'purple';
}) {
  const colorMap = {
    green: 'bg-green-50 border-green-100 text-green-800',
    blue: 'bg-blue-50 border-blue-100 text-blue-800',
    orange: 'bg-orange-50 border-orange-100 text-orange-800',
    purple: 'bg-purple-50 border-purple-100 text-purple-800',
  };

  return (
    <div
      className={`rounded-2xl border p-4 flex items-center gap-3 ${colorMap[color]}`}
    >
      <span className="text-3xl">{icon}</span>
      <div>
        <p className="text-xs font-medium opacity-70">{label}</p>
        <p className="text-lg font-extrabold leading-tight">{value}</p>
        {sub && <p className="text-xs opacity-60 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function LoadingScreen() {
  const [step, setStep] = useState(0);

  const steps = [
    { icon: '🌤️', label: 'Fetching weather data...' },
    { icon: '🌱', label: 'Analyzing soil parameters...' },
    { icon: '🤖', label: 'Running AI model...' },
    { icon: '💰', label: 'Calculating profitability...' },
    { icon: '✅', label: 'Preparing your report...' },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 900);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-6 rounded-2xl border border-gray-100 bg-white py-16 px-8">
      {/* Animated crop icon */}
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 rounded-full bg-green-100 animate-ping opacity-30" />
        <div className="relative w-20 h-20 rounded-full bg-green-50 flex items-center justify-center">
          <span className="text-4xl animate-bounce">{steps[step].icon}</span>
        </div>
      </div>

      <div className="text-center space-y-2">
        <p className="text-lg font-bold text-gray-900">
          🤖 AI Analyzing Your Farm
        </p>
        <p className="text-sm text-green-600 font-medium transition-all duration-300">
          {steps[step].label}
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-64 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all duration-900"
          style={{ width: `${((step + 1) / steps.length) * 100}%` }}
        />
      </div>

      {/* Mini step pills */}
      <div className="flex gap-2 flex-wrap justify-center">
        {steps.map((s, i) => (
          <span
            key={i}
            className={`text-xs px-2 py-1 rounded-full font-medium transition-all duration-300 ${
              i <= step
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-400'
            }`}
          >
            {i < step ? '✓' : s.icon} {s.label.replace('...', '')}
          </span>
        ))}
      </div>
    </div>
  );
}

function ResultsHeader({
  result,
  onRefresh,
  onNewAnalysis,
  refreshing,
}: {
  result: RecommendationResult;
  onRefresh: () => void;
  onNewAnalysis: () => void;
  refreshing: boolean;
}) {
  const topCrop = result.topCrops[0];
  const bestProfit = Array.isArray(result.profitability)
    ? result.profitability[0]
    : result.profitability;

  return (
    <div className="rounded-2xl bg-gradient-to-r from-green-700 via-green-600 to-emerald-600 p-6 text-white shadow-lg">
      {/* Top row */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">✅</span>
            <h2 className="text-xl font-extrabold">Analysis Complete</h2>
          </div>
          <p className="text-green-200 text-sm">
            📍 {result.location.city}, {result.location.state} ·{' '}
            🗓️ {result.season} ·{' '}
            ⏱️ {new Date(result.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
          >
            {refreshing ? (
              <Spinner size="sm" />
            ) : (
              '🔄'
            )}
            Refresh
          </button>
          <button
            onClick={onNewAnalysis}
            className="flex items-center gap-1.5 bg-white text-green-800 hover:bg-green-50 px-3 py-1.5 rounded-xl text-sm font-medium transition-all"
          >
            ✏️ New Analysis
          </button>
        </div>
      </div>

      {/* Quick stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            icon: topCrop?.emoji || '🌾',
            label: 'Top Recommended',
            value: topCrop?.name || '—',
            sub: `${Math.round((topCrop?.confidence || 0) * 100)}% confidence`,
          },
          {
            icon: '📊',
            label: 'Expected Yield',
            value: `${topCrop?.yieldPerAcre?.toFixed(1) || '—'} t/acre`,
            sub: 'best crop',
          },
          {
            icon: '💰',
            label: 'Est. Earnings',
            value: bestProfit?.expectedRevenue
              ? `₹${(bestProfit.expectedRevenue / 1000).toFixed(0)}K`
              : '—',
            sub: 'per acre',
          },
          {
            icon: '⚠️',
            label: 'Risk Level',
            value: result.riskLevel?.toUpperCase() || 'LOW',
            sub: `${result.riskAlerts?.length || 0} alert(s)`,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white/15 backdrop-blur-sm rounded-xl p-3 text-center"
          >
            <div className="text-2xl mb-1">{stat.icon}</div>
            <p className="text-xs text-green-200 leading-none mb-0.5">{stat.label}</p>
            <p className="text-sm font-extrabold leading-tight">{stat.value}</p>
            {stat.sub && (
              <p className="text-xs text-green-300 mt-0.5">{stat.sub}</p>
            )}
          </div>
        ))}
      </div>

      {/* Saved indicator */}
      {result.recommendationId && (
        <div className="mt-4 pt-4 border-t border-white/20 flex items-center gap-2 text-xs text-green-200">
          <span>💾</span>
          <span>Saved to history · ID: {result.recommendationId.slice(0, 12)}...</span>
        </div>
      )}
    </div>
  );
}

function TabNav({
  activeTab,
  setActiveTab,
  hasResult,
}: {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  hasResult: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const activeEl = scrollRef.current?.querySelector('[data-active="true"]');
    activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [activeTab]);

  return (
    <div className="relative">
      <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto scrollbar-hide px-2 pb-1"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              data-active={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`
                flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl
                text-sm font-semibold transition-all duration-200
                ${isActive
                  ? 'bg-green-600 text-white shadow-md shadow-green-200 scale-105'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-green-300 hover:text-green-700 hover:bg-green-50'
                }
              `}
            >
              <span>{tab.icon}</span>
              <span className="hidden xs:inline">{tab.label}</span>
              <span className="hidden sm:inline text-xs opacity-70">
                {tab.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WeatherSnapshotPanel({
  snapshot,
}: {
  snapshot: RecommendationResult['weatherSnapshot'];
}) {
  const stats = [
    { label: 'Temperature', value: `${snapshot.temperature}°C`, icon: '🌡️' },
    { label: 'Humidity', value: `${snapshot.humidity}%`, icon: '💧' },
    { label: 'Rainfall', value: `${snapshot.rainfall}mm`, icon: '🌧️' },
    { label: 'Wind Speed', value: `${snapshot.windSpeed} km/h`, icon: '💨' },
    { label: 'Feels Like', value: `${snapshot.feelsLike}°C`, icon: '🌡️' },
    { label: 'Pressure', value: `${snapshot.pressure} hPa`, icon: '🔵' },
  ];

  return (
    <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-100">
      <h3 className="font-bold text-blue-900 mb-4 flex items-center gap-2 text-base">
        <span>🌤️</span> Weather at Analysis Time
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-white/70 backdrop-blur-sm rounded-xl p-3 text-center"
          >
            <span className="text-xl">{s.icon}</span>
            <p className="text-xs text-blue-500 mt-1 leading-none">{s.label}</p>
            <p className="text-sm font-extrabold text-blue-900 mt-0.5">{s.value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SoilSnapshotPanel({ soil }: { soil: SoilParams }) {
  const params = [
    { label: 'Nitrogen (N)', value: `${soil.N} mg/kg`, icon: '🟢', status: soil.N >= 60 && soil.N <= 120 ? 'ideal' : 'check' },
    { label: 'Phosphorus (P)', value: `${soil.P} mg/kg`, icon: '🟡', status: soil.P >= 30 && soil.P <= 70 ? 'ideal' : 'check' },
    { label: 'Potassium (K)', value: `${soil.K} mg/kg`, icon: '🔵', status: soil.K >= 30 && soil.K <= 80 ? 'ideal' : 'check' },
    { label: 'Soil pH', value: soil.ph.toFixed(1), icon: '⚗️', status: soil.ph >= 6.0 && soil.ph <= 7.5 ? 'ideal' : 'check' },
    { label: 'Data Source', value: soil.source, icon: '📡', status: null },
  ];

  return (
    <Card className="bg-gradient-to-br from-amber-50 to-orange-50 border-amber-100">
      <h3 className="font-bold text-amber-900 mb-4 flex items-center gap-2 text-base">
        <span>🌱</span> Soil Parameters Used
      </h3>
      <div className="space-y-2.5">
        {params.map((p) => (
          <div
            key={p.label}
            className="flex items-center justify-between bg-white/70 rounded-xl px-4 py-2.5"
          >
            <div className="flex items-center gap-2">
              <span>{p.icon}</span>
              <span className="text-sm text-amber-800 font-medium">{p.label}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-amber-900 capitalize">
                {p.value}
              </span>
              {p.status === 'ideal' && (
                <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium">
                  ✓ Ideal
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CropInsightBanner({ crops }: { crops: CropPrediction[] }) {
  const top = crops[0];
  if (!top) return null;

  const insights = [
    top.waterRequirement === 'low'
      ? '💧 Low water requirement — great for dry season'
      : top.waterRequirement === 'high'
      ? '💦 Ensure adequate irrigation for best yield'
      : '🚿 Moderate irrigation needed',
    `📅 Sow in ${top.season?.join(' or ')} season`,
    `🌡️ This crop matches current weather conditions`,
  ];

  return (
    <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-green-50 border border-green-100 p-4">
      <div className="flex items-center gap-3 mb-3">
        <span className="text-4xl">{top.emoji}</span>
        <div>
          <p className="font-extrabold text-green-900 text-lg">{top.name}</p>
          <p className="text-xs text-green-600">
            {Math.round(top.confidence * 100)}% AI confidence · Best match for your conditions
          </p>
        </div>
        <span className="ml-auto bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full">
          ⭐ TOP PICK
        </span>
      </div>
      <div className="grid sm:grid-cols-3 gap-2">
        {insights.map((insight) => (
          <div
            key={insight}
            className="bg-white/80 rounded-xl px-3 py-2 text-xs text-green-800 font-medium"
          >
            {insight}
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="text-center py-12 space-y-4">
      <div className="text-7xl animate-bounce-gentle">🌱</div>
      <div>
        <h3 className="text-xl font-bold text-gray-800 mb-1">
          Ready to discover your best crops?
        </h3>
        <p className="text-gray-500 text-sm max-w-sm mx-auto">
          Enter your soil parameters or auto-fetch them, then click
          &quot;Get AI Recommendation&quot; to see personalized crop suggestions.
        </p>
      </div>
      <Button variant="primary" size="lg" onClick={onGetStarted}>
        🚀 Get Started
      </Button>
    </div>
  );
}

function InfoRow({
  label,
  value,
  capitalize,
  small,
}: {
  label: string;
  value: string | number | undefined;
  capitalize?: boolean;
  small?: boolean;
}) {
  return (
    <div className="flex justify-between items-start gap-2">
      <span className="text-gray-500 flex-shrink-0">{label}:</span>
      <span
        className={`font-semibold text-gray-800 text-right ${
          capitalize ? 'capitalize' : ''
        } ${small ? 'text-xs' : ''}`}
      >
        {value ?? '—'}
      </span>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();
  const { user, idToken } = useAuth();
  const { location, loading: locationLoading } = useLocation();
  const { weather, loading: weatherLoading } = useWeather(
    location?.lat ?? null,
    location?.lon ?? null
  );

  // Form state
  const [soilParams, setSoilParams] = useState<SoilParams>(DEFAULT_SOIL);
  const [season, setSeason] = useState(getSeason());
  const [editableLocation, setEditableLocation] = useState<LocationData | null>(null);

  // Sync location from hook to editable state
  useEffect(() => {
    if (location && !editableLocation) {
      setEditableLocation(location);
    }
  }, [location, editableLocation]);

  // UI state
  const [result, setResult] = useState<RecommendationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [autoFetching, setAutoFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [showPresets, setShowPresets] = useState(false);
  const [historyCount, setHistoryCount] = useState<number | null>(null);

  // Refs
  const resultRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  // Derived state
  const topCrop = useMemo(() => result?.topCrops?.[0], [result]);
  const profitabilityArray = useMemo(
    () =>
      Array.isArray(result?.profitability)
        ? result!.profitability
        : result?.profitability
        ? [result.profitability]
        : [],
    [result]
  );
  const recommendedCrops = useMemo(
    () => result?.topCrops?.map((crop) => crop.name) || [],
    [result]
  );

  // Current step for progress indicator
  const currentStep = useMemo(() => {
    if (result) return 4;
    if (loading) return 3;
    if (soilParams.source !== 'manual' || soilParams.N !== DEFAULT_SOIL.N) return 2;
    if (location) return 2;
    return 1;
  }, [result, loading, soilParams, location]);

  // Fetch history count for badge
  useEffect(() => {
    if (!idToken) return;
    fetch('/api/history?limit=1', {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.total !== undefined) setHistoryCount(d.total);
      })
      .catch(() => {});
  }, [idToken, result]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleAutoFetchSoil = useCallback(async () => {
    if (!location) {
      setError('Location not detected yet. Please wait a moment.');
      return;
    }
    setAutoFetching(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/soil?lat=${location.lat}&lon=${location.lon}`
      );
      if (!res.ok) throw new Error('Soil fetch failed');
      const data = await res.json();
      // Support both { soil: {...} } and flat { N, P, K, ph }
      const soilData = data.soil || data;
      if (soilData?.N !== undefined) {
        setSoilParams({ ...soilData, source: 'api' });
        setShowPresets(false);
      } else {
        throw new Error('Invalid soil data');
      }
    } catch {
      setError(
        'Could not auto-fetch soil data. Please enter manually or choose a preset.'
      );
    } finally {
      setAutoFetching(false);
    }
  }, [location]);

  const handleApplyPreset = useCallback(
    (preset: (typeof QUICK_SOIL_PRESETS)[number]) => {
      setSoilParams({
        ...preset.values,
        source: 'manual',
      });
      setShowPresets(false);
    },
    []
  );

  const submitRecommendation = useCallback(
    async (isRefresh = false) => {
      if (!location) {
        setError(
          'Location not detected yet. Please wait a moment and try again.'
        );
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (idToken) headers.Authorization = `Bearer ${idToken}`;

        const res = await fetch('/api/ai-recommend', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            lat: editableLocation?.lat,
            lon: editableLocation?.lon,
            city: editableLocation?.city,
            state: editableLocation?.state,
            season,
            soil: `N:${soilParams.N}, P:${soilParams.P}, K:${soilParams.K}, pH:${soilParams.ph}`,
            weather: weather ? `${weather.current.temperature}°C, ${weather.current.humidity}% humidity` : 'Unknown',
          }),
        });

        if (!res.ok) {
          throw new Error(`Server error: ${res.status}`);
        }

        const data: RecommendationResult = await res.json();

        if (!data.success) {
          setError(data.error || 'Recommendation failed. Please try again.');
          return;
        }

        setResult(data);
        setActiveTab('overview');

        // Scroll to results smoothly
        setTimeout(() => {
          resultRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 200);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unknown error occurred';
        if (msg.includes('fetch') || msg.includes('network')) {
          setError('Network error. Please check your internet connection.');
        } else {
          setError(`Something went wrong: ${msg}. Please try again.`);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [location, soilParams, season, idToken]
  );

  const handleGetRecommendation = useCallback(
    () => submitRecommendation(false),
    [submitRecommendation]
  );

  const handleRefresh = useCallback(
    () => submitRecommendation(true),
    [submitRecommendation]
  );

  const handleNewAnalysis = useCallback(() => {
    setResult(null);
    setSoilParams(DEFAULT_SOIL);
    setActiveTab('overview');
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  }, []);

  const handleScrollToForm = useCallback(() => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">

      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-extrabold text-gray-900 md:text-3xl">
              🌾 AI Crop Dashboard
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 bg-green-100 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
              LIVE
            </span>
          </div>
          <p className="text-sm text-gray-500">
            Real-time AI recommendations · Soil + Weather + Market analysis
          </p>
        </div>

        {/* Right header actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* History quick link with badge */}
          <button
            onClick={() => router.push('/history')}
            className="relative flex items-center gap-2 bg-white border border-gray-200 hover:border-green-400 hover:text-green-700 text-gray-600 px-3 py-2 rounded-xl text-sm font-medium transition-all"
          >
            📋 History
            {historyCount !== null && historyCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-green-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                {historyCount > 9 ? '9+' : historyCount}
              </span>
            )}
          </button>

          {/* Analytics link */}
          <button
            onClick={() => router.push('/analytics')}
            className="flex items-center gap-2 bg-white border border-gray-200 hover:border-green-400 hover:text-green-700 text-gray-600 px-3 py-2 rounded-xl text-sm font-medium transition-all"
          >
            📊 Analytics
          </button>

          {/* Auth prompt */}
          {!user ? (
            <button
              onClick={() => router.push('/login')}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-sm"
            >
              🔐 Sign In
            </button>
          ) : (
            <button
              onClick={() => router.push('/profile')}
              className="flex items-center gap-2 bg-white border border-gray-200 hover:border-green-400 px-3 py-2 rounded-xl text-sm font-medium text-gray-600 hover:text-green-700 transition-all"
            >
              <div className="w-6 h-6 rounded-full bg-green-600 text-white flex items-center justify-center text-xs font-bold">
                {(user.displayName || user.email || 'F')[0].toUpperCase()}
              </div>
              <span className="hidden sm:inline">
                {user.displayName?.split(' ')[0] || 'Profile'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* ── Progress Steps ───────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <StepIndicator currentStep={currentStep} hasResult={!!result} />
      </div>

      {/* ── Sign-in nudge (only once, dismissible) ───────────────────────── */}
      {!user && !result && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-yellow-200 bg-yellow-50 px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-yellow-800">
            <span className="text-lg">💡</span>
            <span>
              <strong>Sign in</strong> to save recommendations, view history & get personalized insights
            </span>
          </div>
          <button
            onClick={() => router.push('/login')}
            className="flex-shrink-0 text-xs font-bold text-yellow-700 underline hover:no-underline"
          >
            Sign in →
          </button>
        </div>
      )}

      {/* ── Location + Weather Strip ─────────────────────────────────────── */}
      <LocationWeatherCard
        location={location || undefined}
        weather={weather || undefined}
        locationLoading={locationLoading}
        weatherLoading={weatherLoading}
      />

      {/* ── Error Banner ─────────────────────────────────────────────────── */}
      {error && (
        <Alert type="error" title="Something went wrong">
          <div className="flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              onClick={() => setError(null)}
              className="text-xs text-red-500 hover:text-red-700 font-medium underline flex-shrink-0"
            >
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {/* ── Input Section ────────────────────────────────────────────────── */}
      <div ref={formRef} className="grid gap-6 lg:grid-cols-3">
        {/* Soil Form */}
        <div className="lg:col-span-2 space-y-4">
          {/* Soil Presets Quick Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Quick Presets:
            </span>
            {QUICK_SOIL_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handleApplyPreset(preset)}
                className={`
                  flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold
                  transition-all border
                  ${soilParams.N === preset.values.N &&
                    soilParams.P === preset.values.P &&
                    soilParams.K === preset.values.K
                    ? 'bg-green-600 text-white border-green-600 shadow-sm'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-green-400 hover:text-green-700'
                  }
                `}
              >
                <span>{preset.icon}</span>
                <span>{preset.label}</span>
              </button>
            ))}
          </div>

          <SoilInputForm
            soilParams={soilParams}
            location={editableLocation}
            onLocationChange={(partial) => 
              setEditableLocation((curr) => curr ? { ...curr, ...partial } : { ...partial } as LocationData)
            }
            onChange={(partial) =>
              setSoilParams((curr) => ({ ...curr, ...partial }))
            }
            onAutoFetch={handleAutoFetchSoil}
            onSubmit={handleGetRecommendation}
            loading={loading}
            autoFetching={autoFetching}
            season={season}
            onSeasonChange={setSeason}
          />
        </div>

        {/* Soil Health Meter */}
        <div className="lg:col-span-1">
          <SoilHealthMeter soil={soilParams} />
        </div>
      </div>

      {/* ── Loading Screen ────────────────────────────────────────────────── */}
      {loading && <LoadingScreen />}

      {/* ── Empty State (no result yet, not loading) ─────────────────────── */}
      {!result && !loading && (
        <EmptyState onGetStarted={handleScrollToForm} />
      )}

      {/* ── Results Section ───────────────────────────────────────────────── */}
      {result && !loading && (
        <div ref={resultRef} className="space-y-5 animate-fade-in">

          {/* Results header card */}
          <ResultsHeader
            result={result}
            onRefresh={handleRefresh}
            onNewAnalysis={handleNewAnalysis}
            refreshing={refreshing}
          />

          {/* Top crop insight banner */}
          {topCrop && <CropInsightBanner crops={result.topCrops} />}

          {/* Quick stats row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <QuickStatCard
              icon="🌾"
              label="Top Crop"
              value={topCrop?.name || '—'}
              sub={`${Math.round((topCrop?.confidence || 0) * 100)}% match`}
              color="green"
            />
            <QuickStatCard
              icon="📊"
              label="Yield Estimate"
              value={`${topCrop?.yieldPerAcre?.toFixed(1) || '—'} t`}
              sub="per acre"
              color="blue"
            />
            <QuickStatCard
              icon="💰"
              label="Max Earnings"
              value={
                profitabilityArray[0]?.expectedRevenue
                  ? `₹${Math.round(profitabilityArray[0].expectedRevenue / 1000)}K`
                  : '—'
              }
              sub="estimated"
              color="orange"
            />
            <QuickStatCard
              icon="⚠️"
              label="Risk Level"
              value={result.riskLevel?.toUpperCase() || 'LOW'}
              sub={`${result.riskAlerts?.length || 0} alert(s)`}
              color="purple"
            />
          </div>

          {/* Tab Navigation */}
          <TabNav
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            hasResult={!!result}
          />

          {/* ── Tab: Overview ─────────────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Crop Cards */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                    <span>🌱</span> Top 3 AI-Recommended Crops
                  </h3>
                  <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                    Season: {result.season}
                  </span>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  {result.topCrops.map((crop, i) => (
                    <CropRecommendationCard
                      key={crop.name}
                      crop={crop}
                      rank={i + 1}
                      estimatedEarnings={
                        profitabilityArray[i]?.expectedRevenue || 0
                      }
                      pricePerTon={profitabilityArray[i]?.estimatedCost || 0}
                    />
                  ))}
                </div>
              </section>

              {/* Risk + Advisory side by side */}
              <div className="grid gap-6 md:grid-cols-2">
                <RiskAlertPanel
                  riskLevel={result.riskLevel}
                  alerts={result.riskAlerts}
                />
                <AdvisorySection advisory={result.advisories} />
              </div>

              {/* Share */}
              <ShareRecommendation result={result} />
            </div>
          )}

          {/* ── Tab: Compare ──────────────────────────────────────────────── */}
          {activeTab === 'compare' && (
            <div className="space-y-6">
              <CropComparisonTable
                crops={result.topCrops}
                profitability={profitabilityArray}
              />

              {/* Individual crop deep-dives */}
              <div>
                <h3 className="text-base font-bold text-gray-800 mb-4">
                  🔍 Crop Deep-Dive
                </h3>
                <div className="grid gap-4 md:grid-cols-3">
                  {result.topCrops.map((crop, i) => (
                    <div
                      key={crop.name}
                      className={`rounded-2xl p-4 border ${
                        i === 0
                          ? 'bg-green-50 border-green-200'
                          : 'bg-white border-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-3xl">{crop.emoji}</span>
                        <div>
                          <p className="font-bold text-gray-900">{crop.name}</p>
                          <p className="text-xs text-gray-400">
                            #{i + 1} Recommendation
                          </p>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        <InfoRow
                          label="AI Confidence"
                          value={`${Math.round(crop.confidence * 100)}%`}
                        />
                        <InfoRow
                          label="Yield/Acre"
                          value={`${crop.yieldPerAcre?.toFixed(1)} t`}
                        />
                        <InfoRow
                          label="Water Need"
                          value={crop.waterRequirement}
                          capitalize
                        />
                        <InfoRow
                          label="Best Season"
                          value={crop.season?.join(', ')}
                        />
                        <InfoRow
                          label="Description"
                          value={crop.description}
                          small
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Tab: Earnings ─────────────────────────────────────────────── */}
          {activeTab === 'earnings' && (
            <div className="space-y-6">
              <ProfitabilityPanel profitability={profitabilityArray} />

              {/* Earnings breakdown per crop */}
              {profitabilityArray.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-gray-800 mb-4">
                    💹 Earnings Breakdown
                  </h3>
                  <div className="space-y-4">
                    {profitabilityArray.map((prof, i) => {
                      const crop = result.topCrops[i];
                      const maxEarnings = Math.max(
                        ...profitabilityArray.map((p) => p.estimatedCost || 0)
                      );
                      const pct =
                        maxEarnings > 0
                          ? ((prof.estimatedCost || 0) / maxEarnings) * 100
                          : 0;

                      return (
                        <div
                          key={prof.estimatedCost}
                          className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl">
                                {crop?.emoji || '🌾'}
                              </span>
                              <div>
                                <p className="font-bold text-gray-900">
                                  {crop?.name}
                                </p>
                                <p className="text-xs text-gray-400">
                                  Estimated earning potential
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-extrabold text-green-700">
                                ₹
                                {(prof.expectedRevenue || 0)?.toLocaleString(
                                  'en-IN'
                                )}
                              </p>
                              <p className="text-xs text-gray-400">per acre</p>
                            </div>
                          </div>
                          {/* Visual bar */}
                          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-1000 ${
                                i === 0
                                  ? 'bg-gradient-to-r from-green-400 to-green-600'
                                  : i === 1
                                  ? 'bg-gradient-to-r from-blue-400 to-blue-600'
                                  : 'bg-gradient-to-r from-orange-400 to-orange-600'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Market Price note */}
              <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 text-xs text-gray-500 text-center">
                💡 Earnings calculated using current mandi prices. Actual earnings may vary based on quality, quantity, and local market conditions.
              </div>
            </div>
          )}

          {/* ── Tab: Soil ─────────────────────────────────────────────────── */}
          {activeTab === 'soil' && (
            <div className="space-y-6">
              <SoilHealthMeter soil={result.soilParams} />
              <SoilSnapshotPanel soil={result.soilParams} />
              <SoilAdvisoryCard
                soil={result.soilParams}
                topCrop={topCrop?.name}
              />
            </div>
          )}

          {/* ── Tab: Weather ─────────────────────────────────────────────── */}
          {activeTab === 'weather' && (
            <div className="space-y-6">
              <WeatherSnapshotPanel snapshot={result.weatherSnapshot} />
              {weather && weather.forecast.length > 0 && (
                <WeatherForecastChart forecast={weather.forecast} />
              )}
              {/* Risk panel in weather tab too */}
              <RiskAlertPanel
                riskLevel={result.riskLevel}
                alerts={result.riskAlerts}
              />
            </div>
          )}

          {/* ── Cross-tab Navigation hint ─────────────────────────────────── */}
          <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide py-1">
            <span className="text-xs text-gray-400 flex-shrink-0">
              Also view:
            </span>
            {TABS.filter((t) => t.id !== activeTab).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex-shrink-0 text-xs bg-gray-100 hover:bg-green-50 hover:text-green-700 text-gray-600 px-3 py-1.5 rounded-full font-medium transition-all"
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* ── Footer row ───────────────────────────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-4 text-xs text-gray-400">
            <div className="space-y-0.5">
              <p>
                📍 {result.location.city}, {result.location.state} ·{' '}
                🗓️ {result.season}
              </p>
              <p>
                ⏱️{' '}
                {new Date(result.timestamp).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {result.recommendationId &&
                  ` · 💾 ID: ${result.recommendationId.slice(0, 10)}...`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                {refreshing ? '...' : '🔄'} Refresh
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleNewAnalysis}
              >
                ✏️ New
              </Button>
              {user && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/history')}
                >
                  📋 History
                </Button>
              )}
            </div>
          </div>

          <MandiPriceSection
            state={result.location.state || location?.state || 'Maharashtra'}
            recommendedCrops={recommendedCrops}
          />
        </div>
      )}

      {/* ── Agentic AI Section ── */}
      <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
        <AgentPanel />
      </div>
    </div>
  );
}
