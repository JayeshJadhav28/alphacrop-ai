import { NextResponse } from "next/server";
import { adminDb, adminAuth } from "@/lib/firebase/admin";
import admin from "@/lib/firebase/admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Extract fields, providing defaults for optional ones
    const lat = body.lat;
    const lon = body.lon;
    const city = body.city || "Unknown";
    const state = body.state || "";
    const soilRaw = body.soil || "Unknown";  // e.g. "N:90, P:42, K:43, pH:6.5"
    const weather = body.weather || "Unknown";
    const season = body.season || "Unknown";
    const previousCrop = body.previousCrop || "Unknown";
    let userId = body.userId;

    // Parse soil string "N:90, P:42, K:43, pH:6.5" into numbers
    const parseSoilString = (s: string) => {
      const extract = (key: string) => {
        const m = s.match(new RegExp(`${key}:\\s*([\\d.]+)`, 'i'));
        return m ? parseFloat(m[1]) : 0;
      };
      return {
        N: extract('N'),
        P: extract('P'),
        K: extract('K'),
        ph: extract('ph') || extract('pH'),
      };
    };
    const soilNums = parseSoilString(soilRaw);
    const soil = soilRaw;

    // Get userId from Authorization header if not in body
    const authHeader = req.headers.get("Authorization");
    if (!userId && authHeader?.startsWith("Bearer ")) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.split("Bearer ")[1]);
        userId = decoded.uid;
      } catch (e) {
        console.warn("[AI-RECOMMEND] Auth token verification failed:", e);
      }
    }

    const prompt = `You are an agriculture expert AI.

Farmer details:
Location: ${city}, ${state} (${lat}, ${lon})
Soil Type: ${soil}
Weather: ${weather}
Season: ${season}
Previous Crop: ${previousCrop || "N/A"}

Give best crop recommendations in JSON format. 
The JSON should have:
{
  "topCrops": [
    { "name": "Crop Name", "confidence": 0.95, "yieldPerAcre": 4.2, "emoji": "🌾", "description": "Reason...", "waterRequirement": "medium", "season": ["Kharif"] }
  ],
  "riskLevel": "low",
  "riskAlerts": [
    { "type": "drought", "severity": "warning", "message": "..." }
  ],
  "profitability": [
    { "crop": "Crop Name", "expectedRevenue": 80000, "estimatedCost": 30000 }
  ],
  "advisories": [
    { "category": "planting", "message": "...", "priority": "medium" }
  ]
}
Return ONLY the JSON.`;

    const provider = process.env.LLM_PROVIDER || "groq";
    let result = "";

    console.log(`[AI-RECOMMEND] Using provider: ${provider} for location: ${city}`);

    if (provider === "ollama") {
      const baseUrl = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
      const model = process.env.OLLAMA_MODEL || "mistral";

      const response = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: model,
          messages: [{ role: "user", content: prompt }],
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      result = data?.message?.content || "No response from Ollama";

    } else {
      const apiKey = process.env.GROQ_API_KEY;
      const model = process.env.GROQ_MODEL || "llama3-70b-8192";

      if (!apiKey) {
        return NextResponse.json(
          { error: "GROQ API key not configured on server" },
          { status: 500 }
        );
      }

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: model,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Groq API error (${response.status}): ${errorText}`);
      }

      const data = await response.json();
      result = data?.choices?.[0]?.message?.content || "No response from Groq";
    }

    // Parse JSON from LLM result
    let parsedResult: any = {};
    try {
      // Find the first { and last } to handle potential text around JSON
      const start = result.indexOf('{');
      const end = result.lastIndexOf('}');
      if (start !== -1 && end !== -1) {
        parsedResult = JSON.parse(result.substring(start, end + 1));
      } else {
        parsedResult = JSON.parse(result);
      }
    } catch (e) {
      console.warn("[AI-RECOMMEND] LLM result is not valid JSON, using as raw text:", e);
      parsedResult = {
        topCrops: [{ name: "AI Recommendation", description: result, confidence: 1.0, yieldPerAcre: 0 }],
        riskLevel: "low",
        riskAlerts: [],
        profitability: [],
        advisories: []
      };
    }

    const fullResult = {
      success: true,
      topCrops: parsedResult.topCrops || [],
      riskLevel: parsedResult.riskLevel || "low",
      riskAlerts: parsedResult.riskAlerts || [],
      profitability: parsedResult.profitability || [],
      advisories: parsedResult.advisories || [],
      weatherSnapshot: {
        temperature: 0, humidity: 0, rainfall: 0, windSpeed: 0, // Fallbacks
        description: weather,
        icon: "01d", feelsLike: 0, pressure: 1013
      },
      soilParams: {
        N: soilNums.N,
        P: soilNums.P,
        K: soilNums.K,
        ph: soilNums.ph,
        source: "ai" as const,
        texture: soil
      },
      forecast: [],
      season,
      location: { lat, lon, city, state, country: "IN", source: "gps" },
      timestamp: new Date().toISOString(),
    };

    // Save to Firestore only for authenticated users.
    let recommendationId = "";
    if (userId) {
      try {
        const docRef = await adminDb.collection("recommendations").add({
          userId,
          ...fullResult,
          // Override timestamp with server timestamp for correct ordering
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          rawLLMResponse: result,
          provider,
          source: "ai-recommend"
        });
        recommendationId = docRef.id;
        console.log(`[AI-RECOMMEND] Saved to Firestore with ID: ${recommendationId}`);
      } catch (fsErr) {
        console.error("[AI-RECOMMEND] Firestore save error:", fsErr);
      }
    }

    return NextResponse.json({ ...fullResult, recommendationId });

  } catch (err: any) {
    console.error("[AI-RECOMMEND] Server error:", err);
    return NextResponse.json(
      { error: "Server error: " + (err?.message || String(err)) },
      { status: 500 }
    );
  }
}


