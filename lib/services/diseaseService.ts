import { DiseaseDetectionResult } from '@/types/disease';

const configuredMlServiceUrl = process.env.ML_SERVICE_URL?.trim();
const ML_SERVICE_URL =
  !configuredMlServiceUrl ||
  configuredMlServiceUrl.includes('your-ml-service') ||
  configuredMlServiceUrl.includes('example')
    ? 'http://127.0.0.1:8000'
    : configuredMlServiceUrl;

export async function detectDisease(
  imageFile: File
): Promise<DiseaseDetectionResult> {
  const formData = new FormData();
  formData.append('file', imageFile);

  let response: Response;

  try {
    response = await fetch(`${ML_SERVICE_URL}/disease`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error(`Unable to reach disease service at ${ML_SERVICE_URL}`);
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || error.error || 'Disease detection failed');
  }

  return response.json();
}