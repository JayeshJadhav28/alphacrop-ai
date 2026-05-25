// ─── Agent Status ─────────────────────────────────────────────────────────────
export type AgentStatus =
  | "idle"
  | "running"
  | "success"
  | "failed"
  | "skipped";

// ─── Individual Agent Log ─────────────────────────────────────────────────────
export interface AgentLog {
  agentName: string;
  status: AgentStatus;
  message: string;
  data?: unknown;
  error?: string;
  durationMs?: number;
  timestamp: number;
}

// ─── Agent Step (shown in UI) ─────────────────────────────────────────────────
export interface AgentStep {
  id: string;
  name: string;
  description: string;
  icon: string;
  status: AgentStatus;
  result?: string;
  durationMs?: number;
}

// ─── Soil Parameters ─────────────────────────────────────────────────────────
export interface SoilParams {
  N: number;        // Nitrogen (mg/kg)
  P: number;        // Phosphorus (mg/kg)
  K: number;        // Potassium (mg/kg)
  ph: number;       // pH
  moisture?: number;
  texture?: string;
  source: "manual" | "auto" | "soilgrids";
}

// ─── Weather Snapshot ────────────────────────────────────────────────────────
export interface WeatherSnapshot {
  temperature: number;
  humidity: number;
  rainfall: number;
  windSpeed: number;
  condition: string;
  uvIndex: number;
  pressure: number;
  forecast7day: DayForecastSummary[];
}

export interface DayForecastSummary {
  date: string;
  maxTemp: number;
  minTemp: number;
  rainfall: number;
  condition: string;
  rainChance: number;
}

// ─── Mandi Price ─────────────────────────────────────────────────────────────
export interface MandiPriceData {
  commodity: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  market: string;
  state: string;
  date: string;
}

// ─── Crop Prediction ─────────────────────────────────────────────────────────
export interface CropPrediction {
  name: string;
  confidence: number;        // 0-1
  yieldPerAcre: number;      // tons
  season: string;
  waterRequirement: string;
  growthDays: number;
  profitability: {
    estimatedYield: number;
    marketPrice: number;
    grossRevenue: number;
    estimatedCost: number;
    netProfit: number;
    roi: number;             // percentage
  };
}

// ─── Risk Alert ───────────────────────────────────────────────────────────────
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface RiskAlert {
  type: string;
  level: RiskLevel;
  message: string;
  recommendation: string;
  icon: string;
}

// ─── Advisory ─────────────────────────────────────────────────────────────────
export interface Advisory {
  category: "irrigation" | "fertilizer" | "pest" | "market" | "timing";
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  icon: string;
}

// ─── Feature Vector (ML Input) ────────────────────────────────────────────────
export interface FeatureVector {
  N: number;
  P: number;
  K: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
}

// ─── Agent Context ────────────────────────────────────────────────────────────
// Shared memory passed between agents
export interface AgentContext {
  // Input
  lat: number;
  lon: number;
  state: string;
  season: string;
  soilParams?: SoilParams;
  farmSizeAcres?: number;

  // Populated by agents
  weather?: WeatherSnapshot;
  soil?: SoilParams;
  mandiPrices?: MandiPriceData[];
  featureVector?: FeatureVector;
  predictions?: CropPrediction[];
  riskAlerts?: RiskAlert[];
  advisories?: Advisory[];

  // Agent logs
  logs: AgentLog[];
  steps: AgentStep[];
}

// ─── Final Recommendation ────────────────────────────────────────────────────
export interface AgentRecommendation {
  success: boolean;
  recommendationId: string;
  generatedAt: string;
  location: {
    lat: number;
    lon: number;
    state: string;
    season: string;
  };
  topCrops: CropPrediction[];
  riskAlerts: RiskAlert[];
  advisories: Advisory[];
  weatherSnapshot: WeatherSnapshot;
  soilParams: SoilParams;
  mandiPrices: MandiPriceData[];
  agentLogs: AgentLog[];
  steps: AgentStep[];
  totalDurationMs: number;
  error?: string;
}

// ─── API Request ──────────────────────────────────────────────────────────────
export interface AgentRequest {
  lat: number;
  lon: number;
  state: string;
  season: "Kharif" | "Rabi" | "Zaid";
  soilParams?: SoilParams;
  farmSizeAcres?: number;
}
