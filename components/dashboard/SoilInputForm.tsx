import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import type { SoilParams } from '@/types/soil';
import type { LocationData } from '@/types/recommendation';

export interface SoilInputFormProps {
  soil?: SoilParams;
  soilParams?: SoilParams;
  location?: LocationData | null;
  onChange?: (soil: Partial<SoilParams>) => void;
  onLocationChange?: (loc: Partial<LocationData>) => void;
  onAutoFetch?: () => void;
  onSubmit?: () => void;
  isLoading?: boolean;
  loading?: boolean;
  autoFetching?: boolean;
  season?: string;
  onSeasonChange?: (season: string) => void;
}

export function SoilInputForm({ 
  soil, 
  soilParams, 
  location, 
  onChange, 
  onLocationChange,
  onAutoFetch, 
  onSubmit, 
  isLoading, 
  loading, 
  autoFetching, 
  season, 
  onSeasonChange 
}: SoilInputFormProps) {
  const activeSoil = soilParams ?? soil;
  const handleInputChange = (field: keyof SoilParams, value: string) => {
    onChange?.({ [field]: parseFloat(value) } as Partial<SoilParams>);
  };

  const handleLocationChange = (field: keyof LocationData, value: string) => {
    if (field === 'lat' || field === 'lon') {
      onLocationChange?.({ [field]: parseFloat(value) });
    } else {
      onLocationChange?.({ [field]: value });
    }
  };

  const fields: Array<{
    key: keyof SoilParams;
    label: string;
    unit: string;
    min: number;
    max: number;
    icon: string;
  }> = [
    { key: 'N', label: 'Nitrogen (N)', unit: 'mg/kg', min: 0, max: 300, icon: '🪨' },
    { key: 'P', label: 'Phosphorus (P)', unit: 'mg/kg', min: 0, max: 100, icon: '🔌' },
    { key: 'K', label: 'Potassium (K)', unit: 'mg/kg', min: 0, max: 300, icon: '⚡' },
    { key: 'ph', label: 'Soil pH', unit: 'pH', min: 4, max: 8.5, icon: '⚗️' },
  ];

  const busy = isLoading || loading || autoFetching;

  return (
    <Card variant="elevated">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-emerald-900 mb-1">Farm Details</h3>
        <p className="text-sm text-slate-600">Location and Soil Parameters</p>
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.();
        }}
      >
        {/* Location Section */}
        <div className="space-y-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
          <label className="flex items-center gap-2 mb-1">
            <span className="text-xl">📍</span>
            <span className="text-sm font-bold text-slate-700">Location</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Latitude</span>
              <input
                type="number"
                step="0.0001"
                value={location?.lat ?? ''}
                onChange={e => handleLocationChange('lat', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                placeholder="0.0000"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">Longitude</span>
              <input
                type="number"
                step="0.0001"
                value={location?.lon ?? ''}
                onChange={e => handleLocationChange('lon', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                placeholder="0.0000"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">City</span>
              <input
                type="text"
                value={location?.city ?? ''}
                onChange={e => handleLocationChange('city', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                placeholder="City Name"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase font-bold text-slate-500 mb-1 ml-1">State</span>
              <input
                type="text"
                value={location?.state ?? ''}
                onChange={e => handleLocationChange('state', e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                placeholder="State Name"
              />
            </div>
          </div>
        </div>

        {season && onSeasonChange && (
          <div className="flex flex-wrap gap-2 py-1">
            {['Kharif', 'Rabi', 'Zaid'].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onSeasonChange(item)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-smooth ${season === item ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {fields.map(field => (
            <div key={field.key} className="flex flex-col">
              <label className="flex items-center gap-2 mb-1.5">
                <span className="text-xl">{field.icon}</span>
                <span className="text-sm font-semibold text-slate-700">
                  {field.label}
                </span>
                <span className="text-xs text-slate-500">({field.unit})</span>
              </label>
              <input
                type="number"
                min={field.min}
                max={field.max}
                step="0.1"
                value={activeSoil?.[field.key] || ''}
                onChange={e => handleInputChange(field.key, e.target.value)}
                disabled={busy}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 placeholder-slate-400 transition-smooth focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-slate-100 disabled:text-slate-500"
                placeholder={`Enter ${field.key} value`}
              />
            </div>
          ))}
        </div>

        {activeSoil?.source && (
          <div className="text-xs text-slate-500 text-right mt-1">
            Soil Data Source: <span className="font-semibold text-slate-700">{activeSoil.source}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-3 border-t border-slate-100">
          {onAutoFetch && (
            <Button type="button" variant="outline" size="sm" onClick={onAutoFetch} isLoading={autoFetching}>
              🛰️ Auto Fetch Soil
            </Button>
          )}
          {onSubmit && (
            <Button type="submit" variant="primary" size="sm" isLoading={loading}>
              🤖 Get Recommendation
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
}

