import type { FeatureVector, CropPrediction } from '@/types/crop';

const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
const ML_SECRET = process.env.ML_SECRET_HEADER_KEY || '';

const CROP_METADATA: Record<string, Pick<CropPrediction, 'emoji' | 'description' | 'waterRequirement' | 'season'>> = {
  rice: { emoji: '🌾', description: 'Staple cereal crop, needs high water', waterRequirement: 'high', season: ['Kharif'] },
  maize: { emoji: '🌽', description: 'Versatile cereal for food and feed', waterRequirement: 'medium', season: ['Kharif', 'Rabi'] },
  chickpea: { emoji: '🫘', description: 'Protein-rich pulse, drought tolerant', waterRequirement: 'low', season: ['Rabi'] },
  kidneybeans: { emoji: '🫘', description: 'High-protein legume', waterRequirement: 'medium', season: ['Kharif'] },
  pigeonpeas: { emoji: '🫘', description: 'Drought-resistant pulse', waterRequirement: 'low', season: ['Kharif'] },
  mothbeans: { emoji: '🫘', description: 'Drought-tolerant legume', waterRequirement: 'low', season: ['Kharif'] },
  mungbean: { emoji: '🌱', description: 'Short-duration pulse crop', waterRequirement: 'low', season: ['Kharif', 'Zaid'] },
  blackgram: { emoji: '🫘', description: 'Protein-rich black lentil', waterRequirement: 'medium', season: ['Kharif'] },
  lentil: { emoji: '🫘', description: 'Cool-season pulse crop', waterRequirement: 'low', season: ['Rabi'] },
  pomegranate: { emoji: '🍎', description: 'High-value fruit crop', waterRequirement: 'low', season: ['Annual'] },
  banana: { emoji: '🍌', description: 'Tropical fruit, high yield', waterRequirement: 'high', season: ['Annual'] },
  mango: { emoji: '🥭', description: 'King of fruits, high value', waterRequirement: 'medium', season: ['Summer'] },
  grapes: { emoji: '🍇', description: 'High-value horticultural crop', waterRequirement: 'medium', season: ['Annual'] },
  watermelon: { emoji: '🍉', description: 'Summer fruit, high water content', waterRequirement: 'medium', season: ['Zaid'] },
  muskmelon: { emoji: '🍈', description: 'Sweet summer melon', waterRequirement: 'medium', season: ['Zaid'] },
  apple: { emoji: '🍎', description: 'Cool climate fruit crop', waterRequirement: 'medium', season: ['Annual'] },
  orange: { emoji: '🍊', description: 'Citrus fruit, vitamin-rich', waterRequirement: 'medium', season: ['Annual'] },
  papaya: { emoji: '🍈', description: 'Fast-growing tropical fruit', waterRequirement: 'medium', season: ['Annual'] },
  coconut: { emoji: '🥥', description: 'Coastal versatile tree crop', waterRequirement: 'high', season: ['Annual'] },
  cotton: { emoji: '🌿', description: 'Cash crop, textile fiber', waterRequirement: 'medium', season: ['Kharif'] },
  jute: { emoji: '🌿', description: 'Natural fiber crop', waterRequirement: 'high', season: ['Kharif'] },
  coffee: { emoji: '☕', description: 'High-value beverage crop', waterRequirement: 'medium', season: ['Annual'] },
};

export async function getCropPredictions(
  features: FeatureVector
): Promise<CropPrediction[]> {
  try {
    const res = await fetch(`${ML_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Secret-Key': ML_SECRET,
      },
      body: JSON.stringify(features),
      signal: AbortSignal.timeout(10000), // 10s timeout
    });

    if (!res.ok) throw new Error(`ML service error: ${res.status}`);

    const data = await res.json();
    
    return data.predictions.slice(0, 3).map(
      (pred: { crop: string; confidence: number }) => ({
        name: capitalizeFirst(pred.crop),
        confidence: pred.confidence,
        yieldPerAcre: 0, // Will be filled by yield endpoint
        ...(CROP_METADATA[pred.crop.toLowerCase()] || {
          emoji: '🌱',
          description: 'Agricultural crop',
          waterRequirement: 'medium' as const,
          season: ['Annual'],
        }),
      })
    );
  } catch (error) {
    console.error('ML service failed, using rule-based fallback:', error);
    return getRuleBasedFallback(features);
  }
}

export async function getCropYield(
  crop: string,
  features: Partial<FeatureVector>
): Promise<number> {
  try {
    const res = await fetch(`${ML_URL}/yield`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Secret-Key': ML_SECRET,
      },
      body: JSON.stringify({ crop: crop.toLowerCase(), ...features }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) throw new Error(`ML yield service error: ${res.status}`);
    const data = await res.json();
    return data.yield_per_acre;
  } catch {
    // Return crop-specific average yields as fallback
    const yieldDefaults: Record<string, number> = {
      rice: 4.2, maize: 3.8, wheat: 3.5, cotton: 2.1, sugarcane: 40,
      chickpea: 1.5, soybean: 2.0, default: 2.5,
    };
    return yieldDefaults[crop.toLowerCase()] || yieldDefaults.default;
  }
}

function getRuleBasedFallback(features: FeatureVector): CropPrediction[] {
  // Simple rule-based crop suggestion when ML service is down
  const suggestions: Array<{ crop: string; score: number }> = [];

  if (features.rainfall > 100 && features.humidity > 70) {
    suggestions.push({ crop: 'rice', score: 0.85 });
  }
  if (features.temperature > 20 && features.temperature < 35) {
    suggestions.push({ crop: 'maize', score: 0.80 });
  }
  if (features.ph >= 6.0 && features.ph <= 7.5 && features.N > 60) {
    suggestions.push({ crop: 'wheat', score: 0.75 });
  }
  if (features.temperature > 25 && features.K > 40) {
    suggestions.push({ crop: 'cotton', score: 0.70 });
  }
  if (features.rainfall < 50) {
    suggestions.push({ crop: 'chickpea', score: 0.72 });
  }

  // Ensure at least 3 suggestions
  const fallbacks = ['maize', 'chickpea', 'wheat'];
  for (const fb of fallbacks) {
    if (suggestions.length >= 3) break;
    if (!suggestions.find((s) => s.crop === fb)) {
      suggestions.push({ crop: fb, score: 0.60 });
    }
  }

  return suggestions.slice(0, 3).map((s) => ({
    name: capitalizeFirst(s.crop),
    confidence: s.score,
    yieldPerAcre: 0,
    ...(CROP_METADATA[s.crop] || {
      emoji: '🌱',
      description: 'Agricultural crop',
      waterRequirement: 'medium' as const,
      season: ['Annual'],
    }),
  }));
}

function capitalizeFirst(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
