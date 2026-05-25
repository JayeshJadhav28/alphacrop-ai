"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Spinner } from '@/components/ui/Spinner';
import type { CitySearchResult } from '@/types/weather';
import { searchWeatherCities } from '@/lib/services/weatherService';

interface WeatherSearchProps {
  onSelectCity: (result: CitySearchResult) => void;
  onSelectCoords: (lat: number, lon: number) => void;
}

const DEFAULT_CITIES: CitySearchResult[] = [
  { name: 'Mumbai', country: 'India', state: 'Maharashtra', lat: 19.076, lon: 72.877, displayName: 'Mumbai, Maharashtra, India' },
  { name: 'Pune', country: 'India', state: 'Maharashtra', lat: 18.52, lon: 73.856, displayName: 'Pune, Maharashtra, India' },
  { name: 'Satara', country: 'India', state: 'Maharashtra', lat: 17.686, lon: 74.002, displayName: 'Satara, Maharashtra, India' },
  { name: 'Delhi', country: 'India', state: 'Delhi', lat: 28.704, lon: 77.102, displayName: 'Delhi, Delhi, India' },
  { name: 'Bengaluru', country: 'India', state: 'Karnataka', lat: 12.972, lon: 77.594, displayName: 'Bengaluru, Karnataka, India' },
];

export default function WeatherSearch({ onSelectCity, onSelectCoords }: WeatherSearchProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<CitySearchResult[]>(DEFAULT_CITIES);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<CitySearchResult[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('alphacrop_weather_recent');
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const saveRecent = useCallback((city: CitySearchResult) => {
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.name !== city.name);
      const updated = [city, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('alphacrop_weather_recent', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const handleSearch = useCallback(async (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value.trim()) {
      setSuggestions(DEFAULT_CITIES);
      setShowSuggestions(true);
      return;
    }
    if (value.length < 2) {
      setShowSuggestions(false);
      return;
    }

    setSearchLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await searchWeatherCities(value);
        setSuggestions(results.length > 0 ? results : DEFAULT_CITIES);
        setShowSuggestions(true);
      } catch {
        setSuggestions(DEFAULT_CITIES);
      } finally {
        setSearchLoading(false);
      }
    }, 300);
  }, []);

  const handleSelect = useCallback((city: CitySearchResult) => {
    setQuery('');
    setShowSuggestions(false);
    saveRecent(city);
    onSelectCity(city);
  }, [onSelectCity, saveRecent]);

  const handleGPS = useCallback(async () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onSelectCoords(position.coords.latitude, position.coords.longitude);
        setLocationLoading(false);
      },
      () => {
        alert('Unable to retrieve your location. Please search manually.');
        setLocationLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  }, [onSelectCoords]);

  return (
    <div ref={containerRef} className="relative mx-auto w-full max-w-xl">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            placeholder="Search city..."
            onChange={(event) => {
              setQuery(event.target.value);
              void handleSearch(event.target.value);
            }}
            onFocus={() => {
              setSuggestions(query ? suggestions : DEFAULT_CITIES);
              setShowSuggestions(true);
            }}
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-4 pr-10 text-sm text-gray-900 placeholder-gray-400 transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          {searchLoading && <div className="absolute right-3 top-1/2 -translate-y-1/2"><Spinner size="sm" /></div>}
        </div>

        <button
          onClick={handleGPS}
          disabled={locationLoading}
          className="flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-blue-400"
        >
          {locationLoading ? <Spinner size="sm" /> : <span>📍</span>}
          <span className="hidden sm:inline">My Location</span>
        </button>
      </div>

      {showSuggestions && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800">
          {!query && recentSearches.length > 0 && (
            <>
              <div className="bg-gray-50 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:bg-gray-900">Recent Searches</div>
              {recentSearches.map((city) => (
                <SuggestionItem key={`${city.name}-${city.lat}`} city={city} onSelect={handleSelect} />
              ))}
              <div className="border-t border-gray-100 dark:border-gray-700" />
            </>
          )}
          <div className="bg-gray-50 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:bg-gray-900">
            {query ? 'Search Results' : 'Popular Cities'}
          </div>
          {suggestions.length === 0 ? (
            <div className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400">No cities found for "{query}"</div>
          ) : (
            suggestions.slice(0, 6).map((city) => (
              <SuggestionItem key={`${city.name}-${city.lat}`} city={city} onSelect={handleSelect} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

function SuggestionItem({ city, onSelect }: { city: CitySearchResult; onSelect: (city: CitySearchResult) => void; }) {
  return (
    <button onClick={() => onSelect(city)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50">
      <span className="text-blue-500">📍</span>
      <div>
        <span className="text-sm font-medium text-gray-900 dark:text-white">{city.name}</span>
        <span className="ml-1 text-xs text-gray-500 dark:text-gray-400">{[city.state, city.country].filter(Boolean).join(', ')}</span>
      </div>
    </button>
  );
}