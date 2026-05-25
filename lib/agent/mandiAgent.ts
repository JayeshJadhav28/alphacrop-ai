import { AgentContext, AgentLog, MandiPriceData } from "@/types/agent";

export async function runMandiAgent(ctx: AgentContext): Promise<AgentContext> {
  const startTime = Date.now();
  const log: AgentLog = {
    agentName: "MandiAgent",
    status: "running",
    message: `Fetching mandi prices for ${ctx.state}...`,
    timestamp: startTime,
  };

  updateStep(ctx, "mandi", "running", `Fetching prices for ${ctx.state}...`);

  try {
    const apiKey = process.env.MARKET_API_KEY;

    if (!apiKey || apiKey === "your_data_gov_in_api_key") throw new Error("MARKET_API_KEY not set");

    const RESOURCE_ID = process.env.MARKET_RESOURCE_ID ?? "9ef84268-d588-465a-a308-a864a43d0070";
    const url =
      `https://api.data.gov.in/resource/${RESOURCE_ID}` +
      `?api-key=${apiKey}&format=json&limit=100` +
      `&filters[State]=${encodeURIComponent(ctx.state)}`;

    const res = await fetch(url, { next: { revalidate: 3600 } }); // 1h cache

    if (!res.ok) throw new Error(`data.gov.in API error: ${res.status}`);

    const data = await res.json();
    const records = (data.records ?? []) as RawMandiRecord[];

    // ── Normalize and deduplicate ────────────────────────────────────────────
    const prices: MandiPriceData[] = records
      .filter((r) => r.Commodity || r.commodity)
      .map((r) => ({
        commodity: (r.Commodity ?? r.commodity ?? "").trim(),
        modalPrice: parseFloat(r.Modal_Price ?? r.modal_price ?? "0"),
        minPrice: parseFloat(r.Min_Price ?? r.min_price ?? "0"),
        maxPrice: parseFloat(r.Max_Price ?? r.max_price ?? "0"),
        market: (r.Market ?? r.market ?? "Unknown").trim(),
        state: (r.State ?? r.state ?? ctx.state).trim(),
        date: r.Arrival_Date ?? r.arrival_date ?? new Date().toLocaleDateString("en-IN"),
      }))
      .filter((r) => r.modalPrice > 0);

    const avgByComm = averageByComm(prices);
    ctx.mandiPrices = avgByComm;

    const duration = Date.now() - startTime;
    log.status = "success";
    log.message = `Fetched ${avgByComm.length} commodity prices from ${ctx.state} mandis`;
    log.data = { count: avgByComm.length };
    log.durationMs = duration;

    updateStep(
      ctx, "mandi", "success",
      `${avgByComm.length} commodities · ${ctx.state}`,
      duration
    );

  } catch (err) {
    console.warn("MandiAgent fallback:", err);

    ctx.mandiPrices = getStaticPrices(ctx.state);

    const duration = Date.now() - startTime;
    log.status = "success";
    log.message = "Using static price data (API unavailable)";
    log.durationMs = duration;

    updateStep(
      ctx, "mandi", "success",
      `Static prices · ${ctx.state} (fallback)`,
      duration
    );
  }

  ctx.logs.push(log);
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function averageByComm(prices: MandiPriceData[]): MandiPriceData[] {
  const map: Record<string, MandiPriceData[]> = {};
  prices.forEach((p) => {
    (map[p.commodity.toLowerCase()] ??= []).push(p);
  });

  return Object.entries(map).map(([, group]) => ({
    commodity: group[0].commodity,
    modalPrice: Math.round(
      group.reduce((s, g) => s + g.modalPrice, 0) / group.length
    ),
    minPrice: Math.round(
      group.reduce((s, g) => s + g.minPrice, 0) / group.length
    ),
    maxPrice: Math.round(
      group.reduce((s, g) => s + g.maxPrice, 0) / group.length
    ),
    market: group[0].market,
    state: group[0].state,
    date: group[0].date,
  }));
}

// Static price fallback (₹/quintal) - common Indian crops
function getStaticPrices(state: string): MandiPriceData[] {
  const today = new Date().toLocaleDateString("en-IN");
  const prices = [
    { commodity: "Rice",      modalPrice: 2100, minPrice: 1900, maxPrice: 2400 },
    { commodity: "Wheat",     modalPrice: 2200, minPrice: 2000, maxPrice: 2500 },
    { commodity: "Maize",     modalPrice: 1650, minPrice: 1450, maxPrice: 1900 },
    { commodity: "Cotton",    modalPrice: 6200, minPrice: 5800, maxPrice: 6800 },
    { commodity: "Soybean",   modalPrice: 4100, minPrice: 3800, maxPrice: 4500 },
    { commodity: "Sugarcane", modalPrice: 350,  minPrice: 300,  maxPrice: 400  },
    { commodity: "Onion",     modalPrice: 1800, minPrice: 1200, maxPrice: 2500 },
    { commodity: "Tomato",    modalPrice: 2500, minPrice: 1500, maxPrice: 4000 },
    { commodity: "Potato",    modalPrice: 1200, minPrice: 900,  maxPrice: 1600 },
    { commodity: "Chickpea",  modalPrice: 5100, minPrice: 4800, maxPrice: 5600 },
    { commodity: "Lentil",    modalPrice: 6200, minPrice: 5800, maxPrice: 6800 },
    { commodity: "Mustard",   modalPrice: 5500, minPrice: 5100, maxPrice: 6000 },
    { commodity: "Groundnut", modalPrice: 5800, minPrice: 5400, maxPrice: 6400 },
    { commodity: "Turmeric",  modalPrice: 8500, minPrice: 7800, maxPrice: 9500 },
  ];

  return prices.map((p) => ({
    ...p,
    market: `${state} Avg`,
    state,
    date: today,
  }));
}

// ─── Raw API Type ─────────────────────────────────────────────────────────────
interface RawMandiRecord {
  Commodity?: string;
  commodity?: string;
  Modal_Price?: string;
  modal_price?: string;
  Min_Price?: string;
  min_price?: string;
  Max_Price?: string;
  max_price?: string;
  Market?: string;
  market?: string;
  State?: string;
  state?: string;
  Arrival_Date?: string;
  arrival_date?: string;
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
