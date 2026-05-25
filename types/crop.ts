export interface CropPrediction {
  name: string;
  confidence: number;
  yieldPerAcre: number;
  emoji: string;
  description: string;
  waterRequirement: 'low' | 'medium' | 'high';
  season: string[];
}

export interface FeatureVector {
  N: number;
  P: number;
  K: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
}
