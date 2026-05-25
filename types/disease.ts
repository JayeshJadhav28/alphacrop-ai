export interface DiseaseDetectionResult {
  disease: string;
  confidence: number;
  top_3: Array<{
    disease: string;
    confidence: number;
  }>;
  treatment: {
    severity: 'low' | 'medium' | 'high' | 'unknown';
    organic: string[];
    chemical: string[];
    prevention: string[];
  };
}

export interface DiseaseHistoryItem {
  id: string;
  userId: string;
  timestamp: Date;
  imageUrl: string;
  result: DiseaseDetectionResult;
  crop?: string;
  location?: {
    lat: number;
    lon: number;
    city: string;
  };
}