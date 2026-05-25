import { AgentContext, AgentRequest, AgentRecommendation } from "@/types/agent";
import { runWeatherAgent } from "./weatherAgent";
import { runSoilAgent } from "./soilAgent";
import { runMandiAgent } from "./mandiAgent";
import { runMLAgent } from "./mlAgent";
import { runAdvisoryAgent } from "./advisoryAgent";
import { randomUUID } from "crypto";

// ─── Agent Step Definitions ───────────────────────────────────────────────────
function createInitialSteps(): AgentContext["steps"] {
  return [
    {
      id: "weather",
      name: "Weather Agent",
      description: "Fetching real-time weather + 7-day forecast",
      icon: "🌤️",
      status: "idle",
    },
    {
      id: "soil",
      name: "Soil Agent",
      description: "Analyzing soil nutrients and pH",
      icon: "🌱",
      status: "idle",
    },
    {
      id: "mandi",
      name: "Market Agent",
      description: "Fetching live mandi crop prices",
      icon: "🏪",
      status: "idle",
    },
    {
      id: "ml",
      name: "ML Prediction Agent",
      description: "Running AI crop prediction model",
      icon: "🤖",
      status: "idle",
    },
    {
      id: "advisory",
      name: "Advisory Agent",
      description: "Generating risk analysis & recommendations",
      icon: "📋",
      status: "idle",
    },
  ];
}

// ─── Main Orchestrator ────────────────────────────────────────────────────────
export async function runAgentPipeline(
  request: AgentRequest
): Promise<AgentRecommendation> {
  const startTime = Date.now();

  // ── Initialize shared context ─────────────────────────────────────────────
  const baseCtx: AgentContext = {
    lat: request.lat,
    lon: request.lon,
    state: request.state,
    season: request.season,
    soilParams: request.soilParams,
    farmSizeAcres: request.farmSizeAcres ?? 1,
    logs: [],
    steps: createInitialSteps(),
  };

  // ── Phase 1: Parallel data collection ─────────────────────────────────────
  console.log("[Orchestrator] Phase 1: Parallel data collection");

  const [weatherCtx, soilCtx, mandiCtx] = await Promise.all([
    runWeatherAgent({ ...baseCtx, logs: [], steps: createInitialSteps() }),
    runSoilAgent({ ...baseCtx, logs: [], steps: createInitialSteps() }),
    runMandiAgent({ ...baseCtx, logs: [], steps: createInitialSteps() }),
  ]);

  // Merge results into main context
  let ctx: AgentContext = {
    ...baseCtx,
    weather: weatherCtx.weather,
    soil: soilCtx.soil,
    mandiPrices: mandiCtx.mandiPrices,
    logs: [...weatherCtx.logs, ...soilCtx.logs, ...mandiCtx.logs],
  };

  // Merge steps — take the most updated status per step ID
  ctx.steps = baseCtx.steps.map((step) => {
    const sources = [weatherCtx, soilCtx, mandiCtx];
    for (const src of sources) {
      const found = src.steps.find((s) => s.id === step.id && s.status !== "idle");
      if (found) return found;
    }
    return step;
  });

  // ── Phase 2: ML Prediction (requires weather + soil) ─────────────────────
  console.log("[Orchestrator] Phase 2: ML prediction");
  ctx = await runMLAgent(ctx);

  // ── Phase 3: Advisory (requires all data) ────────────────────────────────
  console.log("[Orchestrator] Phase 3: Advisory generation");
  ctx = await runAdvisoryAgent(ctx);

  const totalDuration = Date.now() - startTime;

  // ── Build final recommendation ────────────────────────────────────────────
  const recommendation: AgentRecommendation = {
    success: (ctx.predictions?.length ?? 0) > 0,
    recommendationId: randomUUID(),
    generatedAt: new Date().toISOString(),
    location: {
      lat: ctx.lat,
      lon: ctx.lon,
      state: ctx.state,
      season: ctx.season,
    },
    topCrops: ctx.predictions ?? [],
    riskAlerts: ctx.riskAlerts ?? [],
    advisories: ctx.advisories ?? [],
    weatherSnapshot: ctx.weather!,
    soilParams: ctx.soil!,
    mandiPrices: ctx.mandiPrices ?? [],
    agentLogs: ctx.logs,
    steps: ctx.steps,
    totalDurationMs: totalDuration,
  };

  console.log(
    `[Orchestrator] Complete in ${totalDuration}ms. Top crop: ${recommendation.topCrops[0]?.name}`
  );

  return recommendation;
}
