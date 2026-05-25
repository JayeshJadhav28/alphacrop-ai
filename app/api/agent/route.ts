import { NextRequest, NextResponse } from "next/server";
import { runAgentPipeline } from "@/lib/agent/orchestrator";
import { AgentRequest } from "@/types/agent";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AgentRequest;

    const { lat, lon, state, season, soilParams, farmSizeAcres } = body;

    if (!lat || !lon || !state || !season) {
      return NextResponse.json(
        { success: false, error: "lat, lon, state, and season are required" },
        { status: 400 }
      );
    }

    if (!["Kharif", "Rabi", "Zaid"].includes(season)) {
      return NextResponse.json(
        { success: false, error: "season must be Kharif, Rabi, or Zaid" },
        { status: 400 }
      );
    }

    const result = await runAgentPipeline({
      lat: parseFloat(String(lat)),
      lon: parseFloat(String(lon)),
      state,
      season,
      soilParams,
      farmSizeAcres: farmSizeAcres ?? 1,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[Agent API] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Agent pipeline failed. Please try again.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Allow longer execution time for agent pipeline
export const maxDuration = 30;
