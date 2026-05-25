import {
  AgentContext,
  AgentLog,
  CropPrediction,
  FeatureVector,
} from "@/types/agent";

interface CropProfile {
  name: string;
  N: [number, number];
  P: [number, number];
  K: [number, number];
  temp: [number, number];
  humidity: [number, number];
  ph: [number, number];
  rainfall: [number, number];
  seasons: string[];
  yieldPerAcre: number;
  growthDays: number;
  waterRequirement: string;
}

const CROP_PROFILES: CropProfile[] = [
  { name: "Rice",      N:[80,120],  P:[30,60],  K:[40,80],   temp:[22,35], humidity:[60,90], ph:[5.5,7.0], rainfall:[150,300], seasons:["Kharif"],           yieldPerAcre:4.0,  growthDays:120, waterRequirement:"High (1200-2000mm/season)" },
  { name: "Wheat",     N:[100,150], P:[40,70],  K:[30,60],   temp:[10,25], humidity:[40,70], ph:[6.0,7.5], rainfall:[30,100],  seasons:["Rabi"],             yieldPerAcre:3.8,  growthDays:110, waterRequirement:"Moderate (450-650mm/season)" },
  { name: "Maize",     N:[70,110],  P:[25,55],  K:[35,75],   temp:[18,32], humidity:[50,80], ph:[5.5,7.0], rainfall:[50,150],  seasons:["Kharif","Zaid"],    yieldPerAcre:3.5,  growthDays:90,  waterRequirement:"Moderate (500-800mm/season)" },
  { name: "Cotton",    N:[85,130],  P:[35,65],  K:[40,90],   temp:[25,40], humidity:[40,65], ph:[5.8,8.0], rainfall:[60,120],  seasons:["Kharif"],           yieldPerAcre:2.0,  growthDays:160, waterRequirement:"Moderate (700-1300mm/season)" },
  { name: "Soybean",   N:[20,50],   P:[30,60],  K:[35,70],   temp:[20,35], humidity:[55,80], ph:[6.0,7.0], rainfall:[50,120],  seasons:["Kharif"],           yieldPerAcre:1.8,  growthDays:100, waterRequirement:"Moderate (450-700mm/season)" },
  { name: "Chickpea",  N:[20,40],   P:[40,70],  K:[20,50],   temp:[10,25], humidity:[30,60], ph:[6.0,7.5], rainfall:[20,60],   seasons:["Rabi"],             yieldPerAcre:1.2,  growthDays:100, waterRequirement:"Low (300-400mm/season)" },
  { name: "Mustard",   N:[60,100],  P:[30,60],  K:[25,55],   temp:[10,25], humidity:[35,65], ph:[6.0,7.5], rainfall:[25,80],   seasons:["Rabi"],             yieldPerAcre:1.0,  growthDays:90,  waterRequirement:"Low (250-400mm/season)" },
  { name: "Sugarcane", N:[100,150], P:[50,80],  K:[100,150], temp:[25,38], humidity:[60,85], ph:[6.0,7.5], rainfall:[150,250], seasons:["Kharif","Rabi"],    yieldPerAcre:30,   growthDays:300, waterRequirement:"Very High (1500-2500mm/season)" },
  { name: "Groundnut", N:[20,40],   P:[40,70],  K:[30,60],   temp:[25,35], humidity:[50,75], ph:[5.5,7.0], rainfall:[50,120],  seasons:["Kharif","Zaid"],    yieldPerAcre:1.5,  growthDays:120, waterRequirement:"Moderate (500-700mm/season)" },
  { name: "Lentil",    N:[20,40],   P:[30,60],  K:[20,45],   temp:[10,25], humidity:[35,60], ph:[6.0,8.0], rainfall:[20,60],   seasons:["Rabi"],             yieldPerAcre:0.9,  growthDays:95,  waterRequirement:"Low (250-350mm/season)" },
  { name: "Turmeric",  N:[80,120],  P:[40,70],  K:[80,130],  temp:[20,35], humidity:[65,90], ph:[5.5,7.0], rainfall:[150,250], seasons:["Kharif"],           yieldPerAcre:8.0,  growthDays:270, waterRequirement:"High (1000-2000mm/season)" },
  { name: "Onion",     N:[60,100],  P:[35,65],  K:[50,90],   temp:[13,28], humidity:[50,75], ph:[6.0,7.5], rainfall:[30,80],   seasons:["Rabi","Kharif"],    yieldPerAcre:12,   growthDays:130, waterRequirement:"Moderate (350-550mm/season)" },
];

const DEFAULT_PRICES: Record<string, number> = {
  Rice:2100, Wheat:2200, Maize:1650, Cotton:6200, Soybean:4100,
  Chickpea:5100, Mustard:5500, Sugarcane:350, Groundnut:5800,
  Lentil:6200, Turmeric:8500, Onion:1800,
};

const CULTIVATION_COST: Record<string, number> = {
  Rice:25000, Wheat:18000, Maize:15000, Cotton:30000, Soybean:12000,
  Chickpea:10000, Mustard:8000, Sugarcane:40000, Groundnut:18000,
  Lentil:9000, Turmeric:35000, Onion:22000,
};

export async function runMLAgent(ctx: AgentContext): Promise<AgentContext> {
  const startTime = Date.now();
  const log: AgentLog = {
    agentName: "MLAgent",
    status: "running",
    message: "Running crop prediction model...",
    timestamp: startTime,
  };

  updateStep(ctx, "ml", "running", "Running AI prediction...");

  try {
    if (!ctx.weather || !ctx.soil) {
      throw new Error("Missing weather or soil data for ML prediction");
    }

    const features: FeatureVector = {
      N: ctx.soil.N, P: ctx.soil.P, K: ctx.soil.K,
      temperature: ctx.weather.temperature,
      humidity: ctx.weather.humidity,
      ph: ctx.soil.ph,
      rainfall: ctx.weather.rainfall,
    };

    ctx.featureVector = features;

    const configuredMlUrl = process.env.ML_SERVICE_URL?.trim();
    const mlUrl =
      !configuredMlUrl ||
      configuredMlUrl.includes("your-ml-service") ||
      configuredMlUrl.includes("example")
        ? "http://127.0.0.1:8000"
        : configuredMlUrl;

    let predictions: CropPrediction[];
    try {
      predictions = await callMLService(mlUrl, features, ctx);
    } catch {
      predictions = runRuleBasedPrediction(features, ctx);
    }

    ctx.predictions = predictions;

    const duration = Date.now() - startTime;
    const top = predictions[0];
    log.status = "success";
    log.message = `Top crop: ${top?.name} (${Math.round((top?.confidence ?? 0) * 100)}% confidence)`;
    log.durationMs = duration;
    updateStep(ctx, "ml", "success", `#1 ${top?.name} · ${Math.round((top?.confidence ?? 0) * 100)}% match`, duration);

  } catch (err) {
    const duration = Date.now() - startTime;
    log.status = "failed";
    log.error = String(err);
    log.durationMs = duration;
    updateStep(ctx, "ml", "failed", "Prediction failed", duration);
  }

  ctx.logs.push(log);
  return ctx;
}

async function callMLService(mlUrl: string, features: FeatureVector, ctx: AgentContext): Promise<CropPrediction[]> {
  const res = await fetch(`${mlUrl}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(features),
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) throw new Error(`ML service error: ${res.status}`);

  const data = await res.json() as {
    predictions?: Array<{ crop: string; confidence: number }>;
    crop?: string;
  };

  if (data.predictions && Array.isArray(data.predictions)) {
    return data.predictions.slice(0, 3).map((p) => {
      const profile = CROP_PROFILES.find((c) => c.name.toLowerCase() === p.crop.toLowerCase()) ?? CROP_PROFILES[0];
      return buildCropPrediction(profile, p.confidence, ctx);
    });
  }

  // FastAPI /predict returns a single crop label
  if (data.crop) {
    const topProfile = CROP_PROFILES.find((c) => c.name.toLowerCase() === data.crop!.toLowerCase());
    if (topProfile) {
      const ruleResults = runRuleBasedPrediction(features, ctx);
      ruleResults[0] = buildCropPrediction(topProfile, 0.88, ctx);
      return ruleResults;
    }
  }

  throw new Error("Unexpected ML service response format");
}

function runRuleBasedPrediction(features: FeatureVector, ctx: AgentContext): CropPrediction[] {
  const seasonCrops = CROP_PROFILES.filter(
    (c) => c.seasons.includes(ctx.season) || c.seasons.includes("Kharif")
  );
  const scored = seasonCrops
    .map((crop) => ({ crop, score: scoreCrop(crop, features) }))
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map(({ crop, score }) => buildCropPrediction(crop, score, ctx));
}

function scoreCrop(crop: CropProfile, f: FeatureVector): number {
  const inRange = (val: number, [min, max]: [number, number]) => {
    if (val >= min && val <= max) return 1;
    const center = (min + max) / 2;
    const range = (max - min) / 2 + 10;
    return Math.max(0, 1 - Math.abs(val - center) / range);
  };
  let score = 0, total = 0;
  score += inRange(f.N, crop.N) * 2;               total += 2;
  score += inRange(f.P, crop.P) * 1.5;             total += 1.5;
  score += inRange(f.K, crop.K) * 1.5;             total += 1.5;
  score += inRange(f.temperature, crop.temp) * 3;  total += 3;
  score += inRange(f.humidity, crop.humidity) * 2; total += 2;
  score += inRange(f.ph, crop.ph) * 2.5;           total += 2.5;
  score += inRange(f.rainfall, crop.rainfall) * 2; total += 2;
  return score / total;
}

function buildCropPrediction(profile: CropProfile, confidence: number, ctx: AgentContext): CropPrediction {
  const mandiEntry = ctx.mandiPrices?.find((m) => m.commodity.toLowerCase() === profile.name.toLowerCase());
  const marketPrice = mandiEntry?.modalPrice ?? (DEFAULT_PRICES[profile.name] ?? 2000);
  const farmSize = ctx.farmSizeAcres ?? 1;
  const estimatedYield = profile.yieldPerAcre * farmSize;
  const grossRevenue = estimatedYield * 10 * marketPrice;
  const estimatedCost = (CULTIVATION_COST[profile.name] ?? 15000) * farmSize;
  const netProfit = grossRevenue - estimatedCost;
  return {
    name: profile.name,
    confidence: Math.min(0.99, Math.max(0.40, confidence)),
    yieldPerAcre: profile.yieldPerAcre,
    season: ctx.season,
    waterRequirement: profile.waterRequirement,
    growthDays: profile.growthDays,
    profitability: {
      estimatedYield,
      marketPrice,
      grossRevenue: Math.round(grossRevenue),
      estimatedCost: Math.round(estimatedCost),
      netProfit: Math.round(netProfit),
      roi: estimatedCost > 0 ? Math.round((netProfit / estimatedCost) * 100) : 0,
    },
  };
}

function updateStep(ctx: AgentContext, id: string, status: AgentContext["steps"][0]["status"], result?: string, durationMs?: number) {
  const step = ctx.steps.find((s) => s.id === id);
  if (step) {
    step.status = status;
    if (result) step.result = result;
    if (durationMs) step.durationMs = durationMs;
  }
}
