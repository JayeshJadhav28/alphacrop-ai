import { NextRequest, NextResponse } from 'next/server';

type SoilAdvice = {
  nutrient: string;
  status: string;
  severity: 'high' | 'medium' | 'low' | 'none';
  recommendation: string;
  timing: string;
};

type AdvisoryRequest = {
  N?: number;
  P?: number;
  K?: number;
  ph?: number;
  targetCrop?: string;
};

function buildAdvice(body: AdvisoryRequest) {
  const N = body.N ?? 0;
  const P = body.P ?? 0;
  const K = body.K ?? 0;
  const ph = body.ph ?? 6.5;

  const advice: SoilAdvice[] = [];

  const addAdvice = (
    nutrient: string,
    status: string,
    severity: SoilAdvice['severity'],
    recommendation: string,
    timing: string
  ) => {
    advice.push({ nutrient, status, severity, recommendation, timing });
  };

  if (N < 60) {
    addAdvice('Nitrogen', 'low', 'high', 'Apply well-rotted farmyard manure or urea split doses to improve vegetative growth.', 'Before sowing and at early growth stage');
  } else if (N < 90) {
    addAdvice('Nitrogen', 'moderate', 'medium', 'Maintain nitrogen with a balanced top dressing after crop emergence.', 'At 20-30 days after sowing');
  } else {
    addAdvice('Nitrogen', 'adequate', 'none', 'Nitrogen is in a good range; avoid excessive application to prevent lodging.', 'Monitor during crop growth');
  }

  if (P < 30) {
    addAdvice('Phosphorus', 'low', 'high', 'Use DAP or SSP near the root zone to improve root development and flowering.', 'At planting time');
  } else if (P < 50) {
    addAdvice('Phosphorus', 'moderate', 'medium', 'Apply a small basal phosphorus dose to support root and flower formation.', 'At sowing');
  } else {
    addAdvice('Phosphorus', 'adequate', 'none', 'Phosphorus levels are healthy; continue with maintenance doses only.', 'During land preparation');
  }

  if (K < 35) {
    addAdvice('Potassium', 'low', 'high', 'Add potash-rich fertilizer to improve stress tolerance and grain filling.', 'Before flowering');
  } else if (K < 55) {
    addAdvice('Potassium', 'moderate', 'medium', 'Apply potassium in split doses for better crop resilience.', 'Early vegetative stage');
  } else {
    addAdvice('Potassium', 'adequate', 'none', 'Potassium is sufficient for most crops; keep monitoring crop response.', 'Ongoing monitoring');
  }

  if (ph < 5.8) {
    addAdvice('Soil pH', 'acidic', 'high', 'Apply lime or dolomite to reduce acidity and improve nutrient uptake.', 'Before the next crop cycle');
  } else if (ph > 7.8) {
    addAdvice('Soil pH', 'alkaline', 'medium', 'Use organic matter and acid-forming amendments to bring pH closer to neutral.', 'Before sowing');
  } else {
    addAdvice('Soil pH', 'balanced', 'none', 'Soil pH is in the ideal range for most crops.', 'Maintain current practices');
  }

  if (body.targetCrop) {
    const crop = body.targetCrop.toLowerCase();
    if (['rice', 'banana', 'sugarcane'].includes(crop)) {
      addAdvice('Crop fit', 'high water need', 'low', 'Ensure consistent irrigation and avoid moisture stress for this crop.', 'Throughout the season');
    } else if (['chickpea', 'lentil', 'mungbean'].includes(crop)) {
      addAdvice('Crop fit', 'legume support', 'low', 'Seed inoculation with Rhizobium can improve nodulation and nitrogen fixation.', 'At sowing');
    }
  }

  const lowCount = advice.filter((item) => item.severity === 'high').length;
  const medCount = advice.filter((item) => item.severity === 'medium').length;

  const overallHealth = lowCount >= 2 ? 'poor' : medCount >= 2 ? 'fair' : 'good';

  const summary =
    overallHealth === 'good'
      ? 'Your soil is in a good range with only light maintenance needed.'
      : overallHealth === 'fair'
      ? 'Your soil needs balanced amendments before the next sowing cycle.'
      : 'Your soil needs immediate corrective action for better crop performance.';

  return { advice, overallHealth, summary };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AdvisoryRequest;
    return NextResponse.json({ success: true, ...buildAdvice(body) });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to generate advisory';
    return NextResponse.json({ success: false, error: message, advice: [], overallHealth: 'fair', summary: 'Unable to generate soil advisory right now.' }, { status: 500 });
  }
}