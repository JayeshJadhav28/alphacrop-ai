"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { PageShell } from "@/components/layout/PageShell";

export default function RecommendPage() {
  const router = useRouter();
  const { user, idToken } = useAuth();

  const [form, setForm] = useState({
    location: "",
    soil: "",
    weather: "",
    season: "",
    previousCrop: "",
  });

  const [recommendation, setRecommendation] = useState<any | null>(null);
  const [recommendationId, setRecommendationId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topCrop = recommendation?.topCrops?.[0];
  const bestProfit = recommendation?.profitability?.[0];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
  };

  const getRecommendation = async () => {
    if (!form.location || !form.soil || !form.weather || !form.season) {
      setError("Please fill all required fields marked with *");
      return;
    }

    setLoading(true);
    setRecommendation(null);
    setError("");
    setRecommendationId("");

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }

      const [city, state] = form.location.split(',').map((part) => part.trim());
      const payload = {
        lat: null,
        lon: null,
        city: city || form.location,
        state: state || "",
        season: form.season,
        soil: form.soil,
        weather: form.weather,
        previousCrop: form.previousCrop,
      };

      const res = await fetch("/api/ai-recommend", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Failed to get AI recommendation");
      } else {
        setRecommendationId(data.recommendationId || "");
        setRecommendation(data);
      }
    } catch (err: any) {
      setError("Network error. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      eyebrow="Decision Support"
      title="AlphaCrop AI"
      description="Instant expert agricultural advice powered by Llama 3, with a layout that matches the rest of the app."
    >
      <div className="grid gap-8 lg:grid-cols-5">
        <Card className="sticky top-24 h-fit border-emerald-100 lg:col-span-2">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span>📝</span> Farm Profile
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Location *</label>
              <input 
                name="location" 
                placeholder="e.g. Pune, Maharashtra" 
                onChange={handleChange} 
                className="w-full border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
              />
            </div>
            
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Soil Type *</label>
              <input 
                name="soil" 
                placeholder="e.g. Black Cotton Soil" 
                onChange={handleChange} 
                className="w-full border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Weather *</label>
                <input 
                  name="weather" 
                  placeholder="e.g. Sunny, 32°C" 
                  onChange={handleChange} 
                  className="w-full border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Season *</label>
                <select 
                  name="season" 
                  onChange={handleChange as any} 
                  className="w-full border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all appearance-none bg-white"
                >
                  <option value="">Select...</option>
                  <option value="Kharif">Kharif</option>
                  <option value="Rabi">Rabi</option>
                  <option value="Zaid">Zaid</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Previous Crop</label>
              <input 
                name="previousCrop" 
                placeholder="e.g. Wheat" 
                onChange={handleChange} 
                className="w-full border border-gray-200 p-2.5 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition-all" 
              />
            </div>

            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-medium border border-red-100 animate-shake">
                ⚠️ {error}
              </div>
            )}

            <Button
              onClick={getRecommendation}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white py-6 rounded-xl font-bold shadow-lg shadow-orange-100 transition-all active:scale-95"
              disabled={loading}
            >
              {loading ? <Spinner size="sm" /> : '🚀 Get AI Advice'}
            </Button>
          </div>
        </Card>

        <Card className="flex min-h-[400px] flex-col border-emerald-100 lg:col-span-3">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <span>✨</span> AI Analysis
          </h2>

          {!recommendation && !loading && (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40">
              <span className="text-6xl mb-4">🤖</span>
              <p className="text-sm font-medium">Ready to analyze your farm details</p>
              <p className="text-xs">Fill the form and hit the button to start</p>
            </div>
          )}

          {loading && (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <div className="relative mb-4">
                <Spinner size="lg" />
                <span className="absolute inset-0 flex items-center justify-center text-xl">⚡</span>
              </div>
              <p className="text-orange-600 font-bold animate-pulse">AlphaCrop AI is processing...</p>
              <p className="text-xs text-gray-400 mt-1">Analyzing soil, weather and season patterns</p>
            </div>
          )}

          {recommendation && (
            <div className="flex-1 animate-fade-in border-l-4 border-orange-500 pl-6 py-2">
              <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                {recommendationId ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-green-700 font-medium border border-green-100">
                    💾 Saved to history · ID: {recommendationId.slice(0, 10)}...
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full bg-yellow-50 px-3 py-1 text-yellow-700 font-medium border border-yellow-100">
                    🛈 Sign in to save this recommendation to your history.
                  </span>
                )}
                {user && recommendationId && (
                  <button
                    onClick={() => router.push('/history')}
                    className="text-xs text-green-700 hover:text-green-900 underline"
                  >
                    View history
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-3xl bg-white border border-gray-100 p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-3">Top recommendation</p>
                  <p className="text-2xl font-extrabold text-gray-900 mb-2">{topCrop?.name || 'AI Recommendation'}</p>
                  <p className="text-sm text-gray-500 mb-3">{topCrop?.description || 'Based on your farm profile, soil and weather.'}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                    <span className="rounded-full bg-green-50 px-3 py-1">Confidence: {topCrop ? `${Math.round(topCrop.confidence * 100)}%` : '—'}</span>
                    <span className="rounded-full bg-blue-50 px-3 py-1">Season: {recommendation.season || '—'}</span>
                    <span className="rounded-full bg-amber-50 px-3 py-1">Location: {recommendation.location?.city || 'Unknown'}</span>
                  </div>
                </div>

                <div className="rounded-3xl bg-white border border-gray-100 p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-3">Performance</p>
                  <div className="space-y-3 text-sm text-gray-700">
                    <p>Risk level: <strong>{recommendation.riskLevel?.toUpperCase() || 'LOW'}</strong></p>
                    <p>Alerts: <strong>{recommendation.riskAlerts?.length ?? 0}</strong></p>
                    <p>Revenue: <strong>{bestProfit?.expectedRevenue ? `₹${bestProfit.expectedRevenue.toLocaleString('en-IN')}` : '—'}</strong></p>
                    <p>Cost: <strong>{bestProfit?.estimatedCost ? `₹${bestProfit.estimatedCost.toLocaleString('en-IN')}` : '—'}</strong></p>
                  </div>
                </div>
              </div>

              {recommendation.topCrops?.length > 0 && (
                <div className="mt-6 rounded-3xl bg-white border border-gray-100 p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-3">All recommended crops</p>
                  <div className="flex flex-wrap gap-2">
                    {recommendation.topCrops.map((crop: any, index: number) => (
                      <span key={`${crop.name}-${index}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                        {crop.emoji || '🌾'} {crop.name} · {Math.round((crop.confidence ?? 0) * 100)}%
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {recommendation.advisories?.length > 0 && (
                <div className="mt-6 rounded-3xl bg-white border border-gray-100 p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-[0.2em] text-gray-400 mb-3">Advisories</p>
                  <div className="space-y-2 text-sm text-gray-700">
                    {recommendation.advisories.map((advisory: any, index: number) => (
                      <div key={`${advisory.category}-${index}`} className="rounded-2xl bg-slate-50 p-3">
                        <p className="font-semibold text-slate-900 capitalize">{advisory.category}</p>
                        <p className="text-slate-600">{advisory.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-8 pt-6 border-t border-gray-100 text-xs text-gray-400 space-y-2 sm:flex sm:items-center sm:justify-between sm:space-y-0">
                <p>⚡ Powered by AlphaCrop AI • Mistral 7B</p>
                <p>📅 {new Date(recommendation.timestamp || Date.now()).toLocaleDateString()}</p>
              </div>
            </div>
          )}
        </Card>
      </div>
    </PageShell>
  );
}
