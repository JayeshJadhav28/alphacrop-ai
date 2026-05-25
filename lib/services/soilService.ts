import type { SoilParams } from '@/types/soil';

export async function fetchSoilData(lat: number, lon: number): Promise<SoilParams> {
  const res = await fetch(`/api/soil?lat=${lat}&lon=${lon}`);
  if (!res.ok) throw new Error('Failed to fetch soil data');
  return res.json();
}

// Server-side: called from API routes
export async function fetchSoilFromISRIC(lat: number, lon: number): Promise<SoilParams> {
  const properties = 'phh2o,nitrogen,phosphorus,potassium';
  const depth = '0-20cm';
  
  const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${lon}&lat=${lat}&property=${properties}&depth=${depth}&value=mean`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`SoilGrids API error: ${response.status}`);
  }

  const data = await response.json();
  
  // Parse SoilGrids response structure
  const extractValue = (propName: string): number => {
    const prop = data.properties?.layers?.find(
      (l: { name: string }) => l.name === propName
    );
    const meanValue = prop?.depths?.[0]?.values?.mean;
    return meanValue ?? 0;
  };

  // SoilGrids units: pH × 10, N in cg/kg (convert to mg/kg approx)
  const phRaw = extractValue('phh2o');
  const nRaw = extractValue('nitrogen');
  
  return {
    N: Math.round(nRaw / 10) || 80,      // rough conversion
    P: Math.round(extractValue('phosphorus') / 10) || 40,
    K: Math.round(extractValue('potassium') / 10) || 40,
    ph: phRaw ? phRaw / 10 : 6.5,         // SoilGrids stores pH × 10
    texture: 'loamy',
    source: 'api',
  };
}

// Static fallback values by region
export function getDefaultSoilParams(): SoilParams {
  return { N: 80, P: 40, K: 40, ph: 6.5, source: 'manual' };
}
