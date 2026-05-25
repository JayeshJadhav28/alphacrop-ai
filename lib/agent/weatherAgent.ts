import { AgentContext, AgentLog, WeatherSnapshot, DayForecastSummary } from "@/types/agent";

export async function runWeatherAgent(ctx: AgentContext): Promise<AgentContext> {
  const startTime = Date.now();
  const log: AgentLog = {
    agentName: "WeatherAgent",
    status: "running",
    message: "Fetching real-time weather and 7-day forecast...",
    timestamp: startTime,
  };

  updateStep(ctx, "weather", "running", "Fetching weather data...");

  try {
    const apiKey = process.env.OPENWEATHER_API_KEY;

    if (!apiKey || apiKey === "your_openweather_api_key_here") {
      throw new Error("OPENWEATHER_API_KEY not set");
    }

    // ── Parallel fetch: current + forecast ──────────────────────────────────
    const [currentRes, forecastRes] = await Promise.all([
      fetch(
        `https://api.openweathermap.org/data/2.5/weather` +
        `?lat=${ctx.lat}&lon=${ctx.lon}&appid=${apiKey}&units=metric`,
        { next: { revalidate: 1800 } }
      ),
      fetch(
        `https://api.openweathermap.org/data/2.5/forecast` +
        `?lat=${ctx.lat}&lon=${ctx.lon}&appid=${apiKey}&units=metric`,
        { next: { revalidate: 1800 } }
      ),
    ]);

    if (!currentRes.ok || !forecastRes.ok) {
      throw new Error(`OpenWeatherMap API error`);
    }

    const [currentData, forecastData] = await Promise.all([
      currentRes.json(),
      forecastRes.json(),
    ]);

    // ── Process 7-day forecast ───────────────────────────────────────────────
    const forecast7day = process7DayForecast(forecastData.list ?? []);

    // ── Build weather snapshot ───────────────────────────────────────────────
    const totalRainfall7d = forecast7day.reduce(
      (sum: number, d: DayForecastSummary) => sum + d.rainfall, 0
    );

    const weather: WeatherSnapshot = {
      temperature: Math.round(currentData.main?.temp ?? 25),
      humidity: currentData.main?.humidity ?? 60,
      rainfall: totalRainfall7d,
      windSpeed: Math.round((currentData.wind?.speed ?? 0) * 3.6), // m/s → km/h
      condition: currentData.weather?.[0]?.description ?? "clear sky",
      uvIndex: calculateUV(currentData),
      pressure: currentData.main?.pressure ?? 1013,
      forecast7day,
    };

    ctx.weather = weather;

    const duration = Date.now() - startTime;
    log.status = "success";
    log.message = `Weather fetched: ${weather.temperature}°C, ${weather.condition}`;
    log.data = { temperature: weather.temperature, condition: weather.condition };
    log.durationMs = duration;

    updateStep(
      ctx, "weather", "success",
      `${weather.temperature}°C · ${weather.condition} · 7-day rain: ${totalRainfall7d.toFixed(1)}mm`,
      duration
    );

  } catch (err) {
    // ── Fallback to realistic demo data ─────────────────────────────────────
    console.warn("WeatherAgent fallback:", err);

    ctx.weather = generateFallbackWeather(ctx.season);

    const duration = Date.now() - startTime;
    log.status = "success"; // Don't block pipeline
    log.message = "Using estimated weather data (API unavailable)";
    log.durationMs = duration;

    updateStep(
      ctx, "weather", "success",
      `Estimated: ${ctx.weather.temperature}°C (fallback)`,
      duration
    );
  }

  ctx.logs.push(log);
  return ctx;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function process7DayForecast(list: RawForecastItem[]): DayForecastSummary[] {
  const byDay: Record<string, RawForecastItem[]> = {};

  list.forEach((item) => {
    const date = new Date(item.dt * 1000).toISOString().split("T")[0];
    (byDay[date] ??= []).push(item);
  });

  return Object.entries(byDay)
    .slice(0, 7)
    .map(([date, items]) => ({
      date,
      maxTemp: Math.round(Math.max(...items.map((i) => i.main.temp))),
      minTemp: Math.round(Math.min(...items.map((i) => i.main.temp))),
      rainfall: items.reduce((s, i) => s + (i.rain?.["3h"] ?? 0), 0),
      condition: items[0].weather[0].description,
      rainChance: Math.round(
        Math.max(...items.map((i) => (i.pop ?? 0) * 100))
      ),
    }));
}

function calculateUV(data: RawWeatherCurrent): number {
  const hour = new Date().getHours();
  if (hour < 6 || hour > 18) return 0;
  const clouds = data.clouds?.all ?? 0;
  let uv = hour >= 10 && hour <= 16 ? 8 : 5;
  if (clouds > 80) uv = Math.max(1, uv - 4);
  else if (clouds > 50) uv = Math.max(2, uv - 2);
  return Math.round(uv);
}

function generateFallbackWeather(season: string): WeatherSnapshot {
  const seasonDefaults: Record<string, Partial<WeatherSnapshot>> = {
    Kharif: { temperature: 30, humidity: 75, rainfall: 120, condition: "moderate rain" },
    Rabi: { temperature: 18, humidity: 55, rainfall: 15, condition: "clear sky" },
    Zaid: { temperature: 35, humidity: 40, rainfall: 5, condition: "sunny" },
  };

  const defaults = seasonDefaults[season] ?? seasonDefaults.Kharif;

  return {
    temperature: defaults.temperature ?? 28,
    humidity: defaults.humidity ?? 65,
    rainfall: defaults.rainfall ?? 50,
    windSpeed: 12,
    condition: defaults.condition ?? "partly cloudy",
    uvIndex: 6,
    pressure: 1012,
    forecast7day: Array.from({ length: 7 }, (_, i) => ({
      date: new Date(Date.now() + i * 86400000).toISOString().split("T")[0],
      maxTemp: (defaults.temperature ?? 28) + 3,
      minTemp: (defaults.temperature ?? 28) - 5,
      rainfall: (defaults.rainfall ?? 50) / 7,
      condition: defaults.condition ?? "partly cloudy",
      rainChance: defaults.humidity ?? 65,
    })),
  };
}

// ─── Raw API Types ────────────────────────────────────────────────────────────
interface RawWeatherCurrent {
  main?: { temp?: number; humidity?: number; pressure?: number };
  weather?: Array<{ description?: string }>;
  wind?: { speed?: number };
  clouds?: { all?: number };
  sys?: { sunrise?: number; sunset?: number };
  dt?: number;
}

interface RawForecastItem {
  dt: number;
  main: { temp: number; humidity: number };
  weather: Array<{ description: string }>;
  wind: { speed: number };
  rain?: { "3h"?: number };
  pop?: number;
}

// ─── Step Updater ─────────────────────────────────────────────────────────────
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
