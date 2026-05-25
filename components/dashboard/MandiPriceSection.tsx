"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Spinner } from '@/components/ui/Spinner';
import {
  fetchMandiPrices,
  formatIndianPrice,
  getPriceTrend,
  getUniqueCommodities,
} from '@/lib/services/marketService';
import type { MandiApiResponse, MandiPrice } from '@/types/market';

interface MandiPriceSectionProps {
  state?: string;
  recommendedCrops?: string[];
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

const PRICE_TREND_CONFIG = {
  high: {
    color: 'text-green-600 dark:text-green-400',
    bg: 'bg-green-50 dark:bg-green-900/20',
    border: 'border-green-200 dark:border-green-800',
    label: '↑ High',
  },
  medium: {
    color: 'text-yellow-600 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-900/20',
    border: 'border-yellow-200 dark:border-yellow-800',
    label: '→ Mid',
  },
  low: {
    color: 'text-red-600 dark:text-red-400',
    bg: 'bg-red-50 dark:bg-red-900/20',
    border: 'border-red-200 dark:border-red-800',
    label: '↓ Low',
  },
} as const;

export default function MandiPriceSection({
  state = 'Maharashtra',
  recommendedCrops = [],
}: MandiPriceSectionProps) {
  const [mandiData, setMandiData] = useState<MandiApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedState, setSelectedState] = useState(state);
  const [selectedCommodity, setSelectedCommodity] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [activeTab, setActiveTab] = useState<'all' | 'recommended'>('all');

  useEffect(() => {
    setSelectedState(state);
  }, [state]);

  const loadMandiPrices = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchMandiPrices({
        state: selectedState,
        commodity: selectedCommodity || undefined,
        limit: 100,
      });
      setMandiData(data);
    } catch (fetchError) {
      console.error(fetchError);
      setError('Unable to fetch mandi prices. Showing fallback data.');
    } finally {
      setLoading(false);
    }
  }, [selectedCommodity, selectedState]);

  useEffect(() => {
    loadMandiPrices();
  }, [loadMandiPrices]);

  const allRecords = mandiData?.records || [];
  const commodities = useMemo(() => getUniqueCommodities(allRecords), [allRecords]);

  const displayRecords =
    activeTab === 'recommended' && recommendedCrops.length > 0
      ? allRecords.filter((record) =>
          recommendedCrops.some(
            (crop) =>
              record.commodity.toLowerCase().includes(crop.toLowerCase()) ||
              crop.toLowerCase().includes(record.commodity.toLowerCase())
          )
        )
      : allRecords;

  return (
    <section id="mandi-prices" className="w-full space-y-4 scroll-mt-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
            🏪 Mandi Prices
            {mandiData?.isFallback && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-normal text-amber-600 dark:border-amber-800 dark:bg-amber-900/20">
                Offline Mode
              </span>
            )}
          </h2>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            Live crop prices from India&apos;s Agmarknet data
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('cards')}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              viewMode === 'cards'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
          >
            ⊞ Cards
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              viewMode === 'table'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
            }`}
          >
            ☰ Table
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
              State / मंडी क्षेत्र
            </label>
            <select
              value={selectedState}
              onChange={(event) => setSelectedState(event.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-transparent focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {INDIAN_STATES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
              Commodity / फसल
            </label>
            <select
              value={selectedCommodity}
              onChange={(event) => setSelectedCommodity(event.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 focus:border-transparent focus:ring-2 focus:ring-green-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="">All Commodities</option>
              {commodities.map((commodity) => (
                <option key={commodity} value={commodity}>
                  {commodity}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={loadMandiPrices}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:bg-green-400 sm:w-auto"
            >
              {loading ? (
                <>
                  <Spinner size="sm" /> Loading...
                </>
              ) : (
                '🔄 Refresh'
              )}
            </button>
          </div>
        </div>

        {recommendedCrops.length > 0 && (
          <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
            <button
              onClick={() => setActiveTab('all')}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                activeTab === 'all'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              All Crops
            </button>
            <button
              onClick={() => setActiveTab('recommended')}
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm transition-colors ${
                activeTab === 'recommended'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              ⭐ Recommended Crops
              <span className="rounded-full bg-white/20 px-1.5 text-xs">
                {recommendedCrops.length}
              </span>
            </button>
          </div>
        )}
      </div>

      {error && <Alert variant="warning">{error}</Alert>}

      {!loading && allRecords.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Total Records" value={mandiData?.total?.toLocaleString('en-IN') || '—'} icon="📊" />
          <StatCard label="Markets" value={new Set(allRecords.map((record) => record.market)).size.toString()} icon="🏪" />
          <StatCard label="Commodities" value={commodities.length.toString()} icon="🌾" />
          <StatCard label="Showing" value={displayRecords.length.toString()} icon="👁️" />
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="mb-3 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />
              <div className="mb-4 h-3 w-1/2 rounded bg-gray-100 dark:bg-gray-600" />
              <div className="flex justify-between">
                <div className="h-6 w-1/3 rounded bg-gray-200 dark:bg-gray-700" />
                <div className="h-6 w-1/4 rounded bg-gray-200 dark:bg-gray-700" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && displayRecords.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white py-12 text-center dark:border-gray-700 dark:bg-gray-800">
          <span className="text-5xl">🌾</span>
          <p className="mt-3 font-medium text-gray-500 dark:text-gray-400">
            No mandi records found
          </p>
          <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">
            Try selecting a different state or commodity
          </p>
        </div>
      )}

      {!loading && displayRecords.length > 0 && viewMode === 'cards' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayRecords.map((record, index) => (
            <MandiPriceCard key={`${record.market}-${record.commodity}-${index}`} record={record} />
          ))}
        </div>
      )}

      {!loading && displayRecords.length > 0 && viewMode === 'table' && (
        <MandiPriceTable records={displayRecords} />
      )}

      <p className="text-center text-xs text-gray-400 dark:text-gray-500">
        📡 Data source: data.gov.in (Agmarknet) · Updated daily · Prices in ₹/Quintal
      </p>
    </section>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3 text-center dark:border-gray-700 dark:bg-gray-800">
      <span className="text-2xl">{icon}</span>
      <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{value}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  );
}

function MandiPriceCard({ record }: { record: MandiPrice }) {
  const trend = getPriceTrend(record.minPrice, record.maxPrice, record.modalPrice);
  const config = PRICE_TREND_CONFIG[trend];

  return (
    <div className={`rounded-xl border ${config.border} bg-white p-4 transition-shadow hover:shadow-md dark:bg-gray-800`}>
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white">{record.commodity}</h3>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {record.variety} · {record.grade}
          </p>
        </div>
        <span className={`rounded-full px-2 py-1 text-xs font-medium ${config.bg} ${config.color}`}>
          {config.label}
        </span>
      </div>

      <div className="mb-3">
        <p className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
          🏪 <span className="font-medium">{record.market}</span>
        </p>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          📍 {record.district}, {record.state}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
        <PriceItem label="Min" value={formatIndianPrice(record.minPrice)} color="text-red-600 dark:text-red-400" />
        <PriceItem label="Modal" value={formatIndianPrice(record.modalPrice)} color={`${config.color} font-bold`} highlight />
        <PriceItem label="Max" value={formatIndianPrice(record.maxPrice)} color="text-green-600 dark:text-green-400" />
      </div>

      <div className="mt-3">
        <div className="h-1.5 w-full rounded-full bg-gray-100 dark:bg-gray-700">
          <div
            className="h-1.5 rounded-full bg-green-500"
            style={{
              width:
                record.maxPrice > record.minPrice
                  ? `${((record.modalPrice - record.minPrice) / (record.maxPrice - record.minPrice)) * 100}%`
                  : '50%',
            }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-gray-400">
          <span>Min</span>
          <span className="font-medium text-green-600">Modal</span>
          <span>Max</span>
        </div>
      </div>

      {record.arrivalDate && (
        <p className="mt-2 text-[10px] text-gray-400 dark:text-gray-500">
          📅 Arrival: {record.arrivalDate}
        </p>
      )}
    </div>
  );
}

function PriceItem({
  label,
  value,
  color,
  highlight = false,
}: {
  label: string;
  value: string;
  color: string;
  highlight?: boolean;
}) {
  return (
    <div className={`text-center ${highlight ? 'scale-105' : ''}`}>
      <p className="text-[10px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
        {label}
      </p>
      <p className={`mt-0.5 text-sm font-medium ${color}`}>{value}</p>
    </div>
  );
}

function MandiPriceTable({ records }: { records: MandiPrice[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-900">
              {['Commodity', 'Market', 'District', 'Min (₹)', 'Modal (₹)', 'Max (₹)', 'Date'].map((header) => (
                <th
                  key={header}
                  className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {records.map((record, index) => {
              const trend = getPriceTrend(record.minPrice, record.maxPrice, record.modalPrice);
              const config = PRICE_TREND_CONFIG[trend];

              return (
                <tr key={`${record.market}-${record.commodity}-${index}`} className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3">
                    <span className="font-medium text-gray-900 dark:text-white">{record.commodity}</span>
                    <span className="block text-xs text-gray-400">{record.variety}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{record.market}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">{record.district}</td>
                  <td className="px-4 py-3 font-medium text-red-600 dark:text-red-400">{formatIndianPrice(record.minPrice)}</td>
                  <td className={`px-4 py-3 font-bold ${config.color}`}>{formatIndianPrice(record.modalPrice)}</td>
                  <td className="px-4 py-3 font-medium text-green-600 dark:text-green-400">{formatIndianPrice(record.maxPrice)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-400 dark:text-gray-500">{record.arrivalDate}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}