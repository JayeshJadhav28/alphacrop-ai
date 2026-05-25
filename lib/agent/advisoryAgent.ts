import {
  AgentContext,
  AgentLog,
  RiskAlert,
  Advisory,
  RiskLevel,
} from "@/types/agent";

export async function runAdvisoryAgent(
  ctx: AgentContext
): Promise<AgentContext> {
  const startTime = Date.now();
  const log: AgentLog = {
    agentName: "AdvisoryAgent",
    status: "running",
    message: "Generating risk analysis and advisories...",
    timestamp: startTime,
  };

  updateStep(ctx, "advisory", "running", "Analyzing risks...");

  try {
    const risks = analyzeRisks(ctx);
    const advisories = generateAdvisories(ctx);

    ctx.riskAlerts = risks;
    ctx.advisories = advisories;

    const duration = Date.now() - startTime;
    const highRisks = risks.filter(
      (r) => r.level === "high" || r.level === "critical"
    ).length;

    log.status = "success";
    log.message = `${risks.length} risks found (${highRisks} high), ${advisories.length} advisories generated`;
    log.durationMs = duration;

    updateStep(
      ctx, "advisory", "success",
      `${risks.length} risks · ${advisories.length} advisories`,
      duration
    );

  } catch (err) {
    const duration = Date.now() - startTime;
    log.status = "failed";
    log.error = String(err);
    log.durationMs = duration;
    updateStep(ctx, "advisory", "failed", "Advisory generation failed", duration);
  }

  ctx.logs.push(log);
  return ctx;
}

function analyzeRisks(ctx: AgentContext): RiskAlert[] {
  const risks: RiskAlert[] = [];
  const w = ctx.weather;
  const s = ctx.soil;
  const forecast = w?.forecast7day ?? [];

  if (!w || !s) return risks;

  const totalRain = forecast.reduce((sum, d) => sum + d.rainfall, 0);
  if (totalRain < 20 && w.temperature > 33) {
    risks.push({
      type: "Drought",
      level: totalRain < 5 ? "critical" : "high",
      message: `Only ${totalRain.toFixed(1)}mm rainfall expected in 7 days with ${w.temperature}°C temperature.`,
      recommendation: "Activate drip irrigation immediately. Prioritize moisture-retention crops.",
      icon: "🌵",
    });
  }

  const max3dayRain = forecast.slice(0, 3).reduce((s, d) => s + d.rainfall, 0);
  if (max3dayRain > 150) {
    risks.push({
      type: "Flood Risk",
      level: max3dayRain > 250 ? "critical" : "high",
      message: `${max3dayRain.toFixed(0)}mm expected in next 3 days. Risk of waterlogging.`,
      recommendation: "Ensure field drainage. Avoid sowing. Delay harvesting if possible.",
      icon: "🌊",
    });
  }

  if (w.temperature > 38) {
    risks.push({
      type: "Heat Stress",
      level: w.temperature > 42 ? "critical" : "high",
      message: `Temperature ${w.temperature}°C exceeds safe crop limit.`,
      recommendation: "Use shade nets. Irrigate in early morning or late evening.",
      icon: "🌡️",
    });
  }

  if (w.humidity > 85 && w.temperature > 25) {
    risks.push({
      type: "Fungal Disease Risk",
      level: "medium",
      message: `High humidity (${w.humidity}%) + warm temperature creates disease-friendly conditions.`,
      recommendation: "Apply preventive fungicide. Improve air circulation between plants.",
      icon: "🦠",
    });
  }

  if (w.windSpeed > 50) {
    risks.push({
      type: "High Wind",
      level: w.windSpeed > 80 ? "high" : "medium",
      message: `Wind speed ${w.windSpeed} km/h. Risk of lodging for tall crops.`,
      recommendation: "Install windbreaks. Stake tall crops. Delay spraying activities.",
      icon: "💨",
    });
  }

  if (s.ph < 5.5) {
    risks.push({
      type: "Soil Acidity",
      level: s.ph < 4.5 ? "high" : "medium",
      message: `Soil pH ${s.ph} is too acidic for most crops.`,
      recommendation: "Apply agricultural lime (2-4 tonnes/hectare) to raise pH.",
      icon: "⚗️",
    });
  }

  if (s.ph > 8.0) {
    risks.push({
      type: "Soil Alkalinity",
      level: s.ph > 8.5 ? "high" : "medium",
      message: `Soil pH ${s.ph} is too alkaline. Nutrient lockout possible.`,
      recommendation: "Apply gypsum or sulfur. Use acidic fertilizers.",
      icon: "⚗️",
    });
  }

  if (s.N < 50) {
    risks.push({
      type: "Nitrogen Deficiency",
      level: s.N < 30 ? "high" : "medium",
      message: `Nitrogen level (${s.N} mg/kg) is critically low.`,
      recommendation: "Apply Urea (100-120 kg/acre) in split doses.",
      icon: "🌿",
    });
  }

  if (s.P < 20) {
    risks.push({
      type: "Phosphorus Deficiency",
      level: "medium",
      message: `Phosphorus (${s.P} mg/kg) is low. Root development will be poor.`,
      recommendation: "Apply DAP (50-60 kg/acre) before sowing.",
      icon: "🌱",
    });
  }

  if (ctx.mandiPrices && ctx.predictions) {
    const topCrop = ctx.predictions[0]?.name;
    const mandiEntry = ctx.mandiPrices.find(
      (m) => m.commodity.toLowerCase() === topCrop?.toLowerCase()
    );
    if (mandiEntry && mandiEntry.maxPrice - mandiEntry.minPrice > mandiEntry.modalPrice * 0.4) {
      risks.push({
        type: "Price Volatility",
        level: "medium",
        message: `${topCrop} prices vary ₹${mandiEntry.minPrice}–₹${mandiEntry.maxPrice}/quintal (high spread).`,
        recommendation: "Consider futures contracts or cooperative selling to lock in prices.",
        icon: "📉",
      });
    }
  }

  const order: Record<RiskLevel, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  return risks.sort((a, b) => order[a.level] - order[b.level]);
}

function generateAdvisories(ctx: AgentContext): Advisory[] {
  const advisories: Advisory[] = [];
  const w = ctx.weather;
  const s = ctx.soil;
  const topCrop = ctx.predictions?.[0];

  if (!w || !s) return advisories;

  const totalRain = w.forecast7day.reduce((sum, d) => sum + d.rainfall, 0);
  if (totalRain < 50) {
    advisories.push({
      category: "irrigation",
      title: "Irrigation Required",
      description: topCrop?.waterRequirement?.includes("High")
        ? `${topCrop.name} needs intensive irrigation. Install drip system. Water every 2-3 days. Expected deficit: ${(50 - totalRain).toFixed(0)}mm this week.`
        : `Schedule irrigation every 4-5 days. Use sprinkler for uniform coverage. Current rainfall forecast: ${totalRain.toFixed(1)}mm.`,
      priority: totalRain < 20 ? "high" : "medium",
      icon: "💧",
    });
  } else {
    advisories.push({
      category: "irrigation",
      title: "Good Rainfall Expected",
      description: `${totalRain.toFixed(0)}mm expected this week. Ensure proper drainage to prevent waterlogging. Reduce irrigation frequency.`,
      priority: "low",
      icon: "🌧️",
    });
  }

  const fertTips: string[] = [];
  if (s.N < 80) fertTips.push(`Apply Urea (${Math.round((80 - s.N) * 0.5)} kg/acre)`);
  if (s.P < 35) fertTips.push(`Apply DAP (${Math.round((35 - s.P) * 0.8)} kg/acre)`);
  if (s.K < 150) fertTips.push(`Apply MOP (${Math.round((150 - s.K) * 0.3)} kg/acre)`);

  advisories.push(fertTips.length > 0 ? {
    category: "fertilizer",
    title: "Fertilizer Application Needed",
    description: fertTips.join(". ") + ". Apply in morning after irrigation.",
    priority: "high",
    icon: "🌿",
  } : {
    category: "fertilizer",
    title: "Soil Nutrition Balanced",
    description: "NPK levels are adequate. Apply micronutrients (Zinc Sulphate 25 kg/ha) for optimal yield.",
    priority: "low",
    icon: "✅",
  });

  if (w.humidity > 80 || (w.temperature > 28 && w.humidity > 65)) {
    advisories.push({
      category: "pest",
      title: "Pest & Disease Watch",
      description: `Weather conditions (${w.temperature}°C, ${w.humidity}% RH) favor pest outbreak. Monitor for ${topCrop ? getPestList(topCrop.name) : "common pests"}. Use IPM strategies: pheromone traps, neem spray.`,
      priority: "medium",
      icon: "🐛",
    });
  }

  if (topCrop) {
    advisories.push({
      category: "timing",
      title: `Best Sowing Window for ${topCrop.name}`,
      description: `Ideal sowing: ${getSeasonStart(ctx.season)}. Expected harvest in ${topCrop.growthDays} days. ${getSowingTip(w.temperature)}`,
      priority: "medium",
      icon: "📅",
    });
  }

  if (ctx.mandiPrices && ctx.predictions) {
    const topCropName = ctx.predictions[0]?.name;
    const mandiEntry = ctx.mandiPrices.find(
      (m) => m.commodity.toLowerCase() === topCropName?.toLowerCase()
    );
    if (mandiEntry) {
      advisories.push({
        category: "market",
        title: `${topCropName} Market Insight`,
        description: `Current modal price: ₹${mandiEntry.modalPrice}/quintal in ${mandiEntry.market}. Range: ₹${mandiEntry.minPrice}–₹${mandiEntry.maxPrice}. ${mandiEntry.modalPrice > 2000 ? "Prices are favorable. Consider selling soon." : "Prices are moderate. Storage for 2-4 weeks may yield better returns."}`,
        priority: mandiEntry.modalPrice > 3000 ? "high" : "medium",
        icon: "💰",
      });
    }
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  return advisories.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}

const PEST_MAP: Record<string, string> = {
  Rice: "stem borer, brown planthopper, blast disease",
  Wheat: "rust, aphids, powdery mildew",
  Maize: "fall armyworm, stalk borer",
  Cotton: "bollworm, whitefly, aphids",
  Soybean: "pod borer, girdle beetle",
  Chickpea: "pod borer, wilt disease",
  Mustard: "aphids, white rust, Alternaria blight",
  Default: "aphids, whitefly, leaf spot",
};

function getPestList(crop: string): string {
  return PEST_MAP[crop] ?? PEST_MAP.Default;
}

const SEASON_START: Record<string, string> = {
  Kharif: "June–July (with monsoon onset)",
  Rabi: "October–November (after Kharif harvest)",
  Zaid: "February–March (summer crop)",
};

function getSeasonStart(season: string): string {
  return SEASON_START[season] ?? "as per local conditions";
}

function getSowingTip(temp: number): string {
  if (temp > 35) return "Current heat may delay germination. Sow in cooler evening hours and mulch seedbeds.";
  if (temp < 15) return "Temperature is cool. Ensure adequate soil warmth before sowing.";
  return "Current temperature is ideal for germination. Ensure soil moisture at 40-60%.";
}

function updateStep(
  ctx: AgentContext,
  id: string,
  status: AgentContext["steps"][0]["status"],
  result?: string,
  durationMs?: number
) {
  const step = ctx.steps.find((s) => s.id === id);
  if (step) {
    step.status = status;
    if (result) step.result = result;
    if (durationMs) step.durationMs = durationMs;
  }
}
