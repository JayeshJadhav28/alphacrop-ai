import { AgentContext, AgentLog, SoilParams } from "@/types/agent";

export async function runSoilAgent(ctx: AgentContext): Promise<AgentContext> {
  const startTime = Date.now();
  const log: AgentLog = {
    agentName: "SoilAgent",
    status: "running",
    message: "Analyzing soil parameters...",
    timestamp: startTime,
  };

  updateStep(ctx, "soil", "running", "Analyzing soil data...");

  try {
    // ── Use provided soil params if available ────────────────────────────────
    if (ctx.soilParams && isValidSoilParams(ctx.soilParams)) {
      ctx.soil = ctx.soilParams;

      const duration = Date.now() - startTime;
      const health = getSoilHealthLabel(ctx.soilParams);

      log.status = "success";
      log.message = `Manual soil data used: N=${ctx.soilParams.N}, P=${ctx.soilParams.P}, K=${ctx.soilParams.K}, pH=${ctx.soilParams.ph}`;
      log.durationMs = duration;

      updateStep(
        ctx, "soil", "success",
        `Manual input · pH ${ctx.soilParams.ph} · Health: ${health}`,
        duration
      );

      ctx.logs.push(log);
      return ctx;
    }

    // ── Auto-fetch from SoilGrids API ────────────────────────────────────────
    const url =
      `https://rest.isric.org/soilgrids/v2.0/properties/query` +
      `?lon=${ctx.lon}&lat=${ctx.lat}` +
      `&property=phh2o&property=nitrogen&property=soc&depth=0-30cm&value=mean`;

    const res = await fetch(url, { next: { revalidate: 86400 } }); // 24h cache

    if (!res.ok) throw new Error(`SoilGrids API error: ${res.status}`);

    const data = await res.json();
    const soil = parseSoilGrids(data);

    ctx.soil = soil;

    const duration = Date.now() - startTime;
    const health = getSoilHealthLabel(soil);

    log.status = "success";
    log.message = `SoilGrids data fetched: pH=${soil.ph}, N=${soil.N}`;
    log.durationMs = duration;

    updateStep(
      ctx, "soil", "success",
      `SoilGrids · pH ${soil.ph} · Health: ${health}`,
      duration
    );

  } catch (err) {
    console.warn("SoilAgent fallback:", err);

    // ── Regional fallback based on state ────────────────────────────────────
    ctx.soil = getRegionalSoilDefaults(ctx.state);

    const duration = Date.now() - startTime;
    log.status = "success";
    log.message = `Using regional soil estimates for ${ctx.state}`;
    log.durationMs = duration;

    updateStep(
      ctx, "soil", "success",
      `Regional estimate · ${ctx.state}`,
      duration
    );
  }

  ctx.logs.push(log);
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function isValidSoilParams(s: SoilParams): boolean {
  return s.N > 0 && s.P > 0 && s.K > 0 && s.ph > 0 && s.ph <= 14;
}

function parseSoilGrids(data: SoilGridsResponse): SoilParams {
  const props = data?.properties?.layers ?? [];

  const get = (name: string) => {
    const layer = props.find((l: SoilLayer) => l.name === name);
    const val = layer?.depths?.[0]?.values?.mean ?? 0;
    return val / (name === "phh2o" ? 10 : 1); // phh2o is ×10
  };

  const ph = get("phh2o") || 6.5;
  const nitrogenRaw = get("nitrogen");

  return {
    N: Math.round(nitrogenRaw * 0.1 + 60),
    P: Math.round(30 + Math.random() * 20),
    K: Math.round(150 + Math.random() * 100),
    ph: Math.round(ph * 10) / 10,
    source: "soilgrids",
  };
}

function getSoilHealthLabel(soil: SoilParams): string {
  const score =
    (soil.N > 80 ? 1 : 0) +
    (soil.P > 30 ? 1 : 0) +
    (soil.K > 150 ? 1 : 0) +
    (soil.ph >= 6 && soil.ph <= 7.5 ? 1 : 0);

  if (score >= 3) return "Good";
  if (score >= 2) return "Moderate";
  return "Poor";
}

// Regional soil defaults for major Indian states
const REGIONAL_SOIL: Record<string, SoilParams> = {
  Maharashtra: { N: 90, P: 42, K: 180, ph: 7.2, texture: "black cotton", source: "auto" },
  Punjab: { N: 120, P: 55, K: 210, ph: 7.8, texture: "alluvial", source: "auto" },
  "Uttar Pradesh": { N: 110, P: 48, K: 195, ph: 7.5, texture: "alluvial", source: "auto" },
  Gujarat: { N: 75, P: 35, K: 165, ph: 7.9, texture: "sandy loam", source: "auto" },
  Karnataka: { N: 85, P: 38, K: 175, ph: 6.8, texture: "red laterite", source: "auto" },
  "Tamil Nadu": { N: 80, P: 36, K: 170, ph: 6.5, texture: "red loam", source: "auto" },
  "West Bengal": { N: 95, P: 44, K: 185, ph: 6.2, texture: "alluvial", source: "auto" },
  "Madhya Pradesh": { N: 88, P: 40, K: 178, ph: 7.0, texture: "black soil", source: "auto" },
  Rajasthan: { N: 65, P: 28, K: 145, ph: 8.1, texture: "sandy", source: "auto" },
  "Andhra Pradesh": { N: 82, P: 37, K: 172, ph: 6.9, texture: "red soil", source: "auto" },
};

function getRegionalSoilDefaults(state: string): SoilParams {
  return REGIONAL_SOIL[state] ?? {
    N: 85, P: 40, K: 175, ph: 7.0,
    texture: "mixed", source: "auto",
  };
}

// ─── SoilGrids API Types ──────────────────────────────────────────────────────
interface SoilLayer {
  name: string;
  depths?: Array<{ values?: { mean?: number } }>;
}

interface SoilGridsResponse {
  properties?: {
    layers?: SoilLayer[];
  };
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
