"use client";

import { useState } from "react";
import type {
  AgentRecommendation, AgentStep, CropPrediction,
  RiskAlert, Advisory,
} from "@/types/agent";

// ─── Types ────────────────────────────────────────────────────────────────────
interface FormData {
  lat: string; lon: string; state: string;
  season: "Kharif" | "Rabi" | "Zaid";
  farmSize: string; manualSoil: boolean;
  N: string; P: string; K: string; ph: string;
}

const STATES = [
  "Maharashtra","Punjab","Uttar Pradesh","Gujarat","Karnataka",
  "Tamil Nadu","West Bengal","Madhya Pradesh","Rajasthan","Andhra Pradesh",
];

const CROP_EMOJI: Record<string, string> = {
  Rice:"🌾",Wheat:"🌾",Maize:"🌽",Cotton:"🌿",Soybean:"🫘",
  Chickpea:"🫘",Mustard:"🌻",Sugarcane:"🎋",Groundnut:"🥜",
  Lentil:"🫘",Turmeric:"🟡",Onion:"🧅",
};

function getIdleSteps(): AgentStep[] {
  return [
    { id:"weather", name:"Weather Agent",    description:"Fetching weather data",   icon:"🌤️", status:"idle" },
    { id:"soil",    name:"Soil Agent",       description:"Analyzing soil",          icon:"🌱", status:"idle" },
    { id:"mandi",   name:"Market Agent",     description:"Fetching mandi prices",   icon:"🏪", status:"idle" },
    { id:"ml",      name:"ML Agent",         description:"AI prediction",           icon:"🤖", status:"idle" },
    { id:"advisory",name:"Advisory Agent",   description:"Generating advice",       icon:"📋", status:"idle" },
  ];
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AgentPanel() {
  const [loading, setLoading]   = useState(false);
  const [result, setResult]     = useState<AgentRecommendation | null>(null);
  const [error, setError]       = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"crops"|"risks"|"advisory"|"logs">("crops");
  const [form, setForm] = useState<FormData>({
    lat:"17.686", lon:"74.002", state:"Maharashtra", season:"Kharif",
    farmSize:"1", manualSoil:false, N:"90", P:"42", K:"180", ph:"7.2",
  });

  const set = (k: keyof FormData, v: string | boolean) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null); setResult(null);
    try {
      const body: Record<string, unknown> = {
        lat: parseFloat(form.lat), lon: parseFloat(form.lon),
        state: form.state, season: form.season,
        farmSizeAcres: parseFloat(form.farmSize),
      };
      if (form.manualSoil) {
        body.soilParams = { N:+form.N, P:+form.P, K:+form.K, ph:+form.ph, source:"manual" };
      }
      const res  = await fetch("/api/agent", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body) });
      const data: AgentRecommendation = await res.json();
      setResult(data);
      if (data.topCrops.length > 0) setActiveTab("crops");
    } catch { setError("Failed to run AI agent. Please try again."); }
    finally  { setLoading(false); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center justify-center gap-2">
          🤖 Agentic AI Crop Advisor
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          AI agents analyze weather + soil + mandi data to recommend the best crops
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 space-y-4">
        <h3 className="font-semibold text-gray-800 dark:text-white">📍 Farm Details</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="Latitude"  value={form.lat}   onChange={v=>set("lat",v)}   placeholder="17.686" />
          <Field label="Longitude" value={form.lon}   onChange={v=>set("lon",v)}   placeholder="74.002" />
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">State</label>
            <select value={form.state} onChange={e=>set("state",e.target.value)}
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white">
              {STATES.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Season</label>
            <select value={form.season} onChange={e=>set("season",e.target.value as "Kharif"|"Rabi"|"Zaid")}
              className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white">
              <option value="Kharif">Kharif (Jun–Oct)</option>
              <option value="Rabi">Rabi (Oct–Mar)</option>
              <option value="Zaid">Zaid (Mar–Jun)</option>
            </select>
          </div>
        </div>
        <Field label="Farm Size (acres)" value={form.farmSize} onChange={v=>set("farmSize",v)} placeholder="1" type="number" className="max-w-xs" />
        <div className="flex items-center gap-2">
          <input type="checkbox" id="manualSoil" checked={form.manualSoil} onChange={e=>set("manualSoil",e.target.checked)} className="rounded" />
          <label htmlFor="manualSoil" className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
            Enter soil data manually (otherwise auto-detected)
          </label>
        </div>
        {form.manualSoil && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pl-6 border-l-2 border-green-200 dark:border-green-800">
            <Field label="Nitrogen (N)"   value={form.N}  onChange={v=>set("N",v)}  placeholder="90" />
            <Field label="Phosphorus (P)" value={form.P}  onChange={v=>set("P",v)}  placeholder="42" />
            <Field label="Potassium (K)"  value={form.K}  onChange={v=>set("K",v)}  placeholder="180" />
            <Field label="pH"             value={form.ph} onChange={v=>set("ph",v)} placeholder="7.2" />
          </div>
        )}
        <button type="submit" disabled={loading}
          className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2">
          {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Running AI Agents...</> : <>🤖 Get AI Recommendation</>}
        </button>
      </form>

      {/* Pipeline Tracker */}
      {(loading || result) && (
        <PipelineTracker steps={result?.steps ?? getIdleSteps()} loading={loading} totalMs={result?.totalDurationMs} />
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-center gap-2 text-red-700 dark:text-red-400">
          <span>⚠️</span><span className="text-sm">{error}</span>
        </div>
      )}

      {/* Results */}
      {result?.success && (
        <>
          <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
            {(["crops","risks","advisory","logs"] as const).map(tab=>(
              <button key={tab} onClick={()=>setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize whitespace-nowrap border-b-2 transition-colors ${activeTab===tab?"border-green-500 text-green-600 dark:text-green-400":"border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"}`}>
                {tab==="crops"    && `🌾 Crops (${result.topCrops.length})`}
                {tab==="risks"    && `⚠️ Risks (${result.riskAlerts.length})`}
                {tab==="advisory" && `📋 Advisory (${result.advisories.length})`}
                {tab==="logs"     && `🔍 Agent Logs`}
              </button>
            ))}
          </div>
          {activeTab==="crops"    && <CropResults    crops={result.topCrops} />}
          {activeTab==="risks"    && <RiskResults    risks={result.riskAlerts} />}
          {activeTab==="advisory" && <AdvisoryResults advisories={result.advisories} />}
          {activeTab==="logs"     && <AgentLogs      result={result} />}
        </>
      )}
    </div>
  );
}

// ─── Pipeline Tracker ─────────────────────────────────────────────────────────
function PipelineTracker({ steps, loading, totalMs }: { steps: AgentStep[]; loading: boolean; totalMs?: number }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-800 dark:text-white">Agent Pipeline</h3>
        {totalMs && <span className="text-xs text-gray-400">Completed in {(totalMs/1000).toFixed(1)}s</span>}
      </div>
      <div className="space-y-3">
        {steps.map((step, i) => (
          <div key={step.id} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <StepIcon step={step} />
              {i < steps.length-1 && (
                <div className={`w-0.5 h-8 mt-1 ${step.status==="success"?"bg-green-300 dark:bg-green-700":"bg-gray-200 dark:bg-gray-700"}`} />
              )}
            </div>
            <div className="flex-1 pb-4">
              <div className="flex items-center gap-2">
                <span className="text-lg">{step.icon}</span>
                <span className="text-sm font-medium text-gray-800 dark:text-white">{step.name}</span>
                {step.durationMs && <span className="text-xs text-gray-400 ml-auto">{step.durationMs}ms</span>}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 ml-7">
                {step.status==="idle"    && step.description}
                {step.status==="running" && <span className="text-blue-500 animate-pulse">{step.result ?? "Processing..."}</span>}
                {(step.status==="success"||step.status==="failed") && step.result}
              </p>
            </div>
          </div>
        ))}
      </div>
      {loading && <div className="mt-3 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden"><div className="h-full bg-green-500 rounded-full animate-pulse w-2/3" /></div>}
    </div>
  );
}

function StepIcon({ step }: { step: AgentStep }) {
  const base = "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0";
  if (step.status==="idle")    return <div className={`${base} bg-gray-100 dark:bg-gray-700 text-gray-400`}>○</div>;
  if (step.status==="running") return <div className={`${base} bg-blue-100 dark:bg-blue-900`}><div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"/></div>;
  if (step.status==="success") return <div className={`${base} bg-green-100 dark:bg-green-900 text-green-600`}>✓</div>;
  if (step.status==="failed")  return <div className={`${base} bg-red-100 dark:bg-red-900 text-red-600`}>✗</div>;
  return null;
}

// ─── Crop Results ─────────────────────────────────────────────────────────────
function CropResults({ crops }: { crops: CropPrediction[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {crops.map((crop, i) => (
        <div key={crop.name} className={`rounded-2xl border p-5 relative overflow-hidden ${i===0?"border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20":"border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"}`}>
          {i===0 && <div className="absolute top-3 right-3 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">BEST MATCH</div>}
          <div className="mb-4">
            <span className="text-3xl">{CROP_EMOJI[crop.name]??"🌱"}</span>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-1">{crop.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full">
                <div className="h-full bg-green-500 rounded-full" style={{width:`${crop.confidence*100}%`}} />
              </div>
              <span className="text-sm font-medium text-green-600 dark:text-green-400">{Math.round(crop.confidence*100)}%</span>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <StatRow icon="🌾" label="Yield"        value={`${crop.yieldPerAcre} t/acre`} />
            <StatRow icon="📅" label="Duration"     value={`${crop.growthDays} days`} />
            <StatRow icon="💧" label="Water"        value={crop.waterRequirement.split(" ")[0]} />
            <StatRow icon="🏪" label="Market Price" value={`₹${crop.profitability.marketPrice}/q`} />
          </div>
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs font-medium text-gray-500 mb-2">Profitability (per acre)</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-2 text-center">
                <p className="text-xs text-gray-500">Revenue</p>
                <p className="font-bold text-green-600 dark:text-green-400 text-sm">₹{(crop.profitability.grossRevenue/1000).toFixed(0)}K</p>
              </div>
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-2 text-center">
                <p className="text-xs text-gray-500">Net Profit</p>
                <p className={`font-bold text-sm ${crop.profitability.netProfit>0?"text-blue-600":"text-red-600"}`}>₹{(crop.profitability.netProfit/1000).toFixed(0)}K</p>
              </div>
              <div className="col-span-2 bg-gray-50 dark:bg-gray-900/30 rounded-lg p-2 text-center">
                <p className="text-xs text-gray-500">ROI</p>
                <p className={`font-bold text-sm ${crop.profitability.roi>0?"text-emerald-600":"text-red-600"}`}>{crop.profitability.roi>0?"+":""}{crop.profitability.roi}%</p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Risk Results ─────────────────────────────────────────────────────────────
function RiskResults({ risks }: { risks: RiskAlert[] }) {
  if (!risks.length) return (
    <div className="text-center py-8 text-gray-500">
      <span className="text-4xl">✅</span>
      <p className="mt-2 font-medium">No significant risks detected</p>
    </div>
  );
  const cfg = {
    critical:"bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700 text-red-700 dark:text-red-400",
    high:"bg-orange-50 dark:bg-orange-900/20 border-orange-300 text-orange-700",
    medium:"bg-yellow-50 dark:bg-yellow-900/20 border-yellow-300 text-yellow-700",
    low:"bg-blue-50 dark:bg-blue-900/20 border-blue-300 text-blue-700",
  };
  return (
    <div className="space-y-3">
      {risks.map((risk, i) => (
        <div key={i} className={`border rounded-xl p-4 ${cfg[risk.level]}`}>
          <div className="flex items-start gap-3">
            <span className="text-2xl">{risk.icon}</span>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold">{risk.type}</h4>
                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${cfg[risk.level]}`}>{risk.level}</span>
              </div>
              <p className="text-sm mt-1 opacity-90">{risk.message}</p>
              <p className="text-xs font-medium mt-2">💡 {risk.recommendation}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Advisory Results ─────────────────────────────────────────────────────────
function AdvisoryResults({ advisories }: { advisories: Advisory[] }) {
  const cfg: Record<string,{color:string;bg:string}> = {
    irrigation:{color:"text-blue-600 dark:text-blue-400",   bg:"bg-blue-50 dark:bg-blue-900/20"},
    fertilizer:{color:"text-green-600 dark:text-green-400", bg:"bg-green-50 dark:bg-green-900/20"},
    pest:      {color:"text-orange-600 dark:text-orange-400",bg:"bg-orange-50 dark:bg-orange-900/20"},
    market:    {color:"text-purple-600 dark:text-purple-400",bg:"bg-purple-50 dark:bg-purple-900/20"},
    timing:    {color:"text-teal-600 dark:text-teal-400",   bg:"bg-teal-50 dark:bg-teal-900/20"},
  };
  return (
    <div className="space-y-3">
      {advisories.map((adv, i) => {
        const c = cfg[adv.category];
        return (
          <div key={i} className="rounded-xl p-4 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-xl ${c.bg} flex items-center justify-center text-lg flex-shrink-0`}>{adv.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className={`font-semibold text-sm ${c.color}`}>{adv.title}</h4>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${c.bg} ${c.color}`}>{adv.priority}</span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{adv.description}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Agent Logs ───────────────────────────────────────────────────────────────
function AgentLogs({ result }: { result: AgentRecommendation }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-50 dark:bg-gray-900 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-gray-800 dark:text-white">{(result.totalDurationMs/1000).toFixed(1)}s</p>
          <p className="text-xs text-gray-500">Total Time</p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-green-700 dark:text-green-400">{result.agentLogs.filter(l=>l.status==="success").length}</p>
          <p className="text-xs text-gray-500">Successful</p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{result.agentLogs.filter(l=>l.status==="failed").length}</p>
          <p className="text-xs text-gray-500">Failed</p>
        </div>
      </div>
      <div className="font-mono text-xs space-y-1 bg-gray-900 rounded-xl p-4 max-h-64 overflow-y-auto">
        {result.agentLogs.map((log, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className={log.status==="success"?"text-green-400":log.status==="failed"?"text-red-400":"text-yellow-400"}>
              [{log.status.toUpperCase().padEnd(7)}]
            </span>
            <span className="text-blue-300">[{log.agentName}]</span>
            <span className="text-gray-300">{log.message}</span>
            {log.durationMs && <span className="text-gray-500 ml-auto">{log.durationMs}ms</span>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-3">
          <p className="font-semibold text-blue-700 dark:text-blue-300">🌤️ Weather</p>
          <p className="text-gray-600 dark:text-gray-400 text-xs mt-1">
            {result.weatherSnapshot.temperature}°C · {result.weatherSnapshot.humidity}% RH · {result.weatherSnapshot.rainfall.toFixed(0)}mm rain
          </p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3">
          <p className="font-semibold text-green-700 dark:text-green-300">🌱 Soil</p>
          <p className="text-gray-600 dark:text-gray-400 text-xs mt-1">
            N:{result.soilParams.N} P:{result.soilParams.P} K:{result.soilParams.K} pH:{result.soilParams.ph}
          </p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-xl p-3">
          <p className="font-semibold text-purple-700 dark:text-purple-300">🏪 Mandi</p>
          <p className="text-gray-600 dark:text-gray-400 text-xs mt-1">
            {result.mandiPrices.length} commodities · {result.location.state}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function Field({ label, value, onChange, placeholder, type="text", className="" }:
  { label:string; value:string; onChange:(v:string)=>void; placeholder:string; type?:string; className?:string }) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
      <input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all" />
    </div>
  );
}

function StatRow({ icon, label, value }: { icon:string; label:string; value:string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1"><span>{icon}</span><span className="text-xs">{label}</span></span>
      <span className="text-sm font-medium text-gray-800 dark:text-white">{value}</span>
    </div>
  );
}
