'use client';

import { useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { ImageUploader } from '@/components/disease/ImageUploader';
import { DiseaseResultCard } from '@/components/disease/DiseaseResultCard';
import { Alert } from '@/components/ui/Alert';
import { Card } from '@/components/ui/Card';
import { PageShell } from '@/components/layout/PageShell';
import { DiseaseDetectionResult } from '@/types/disease';

export default function DiseasePage() {
  const { user } = useAuth();
  const [result, setResult] = useState<DiseaseDetectionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDetect = async (file: File) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', file);

      const token = user ? await user.getIdToken() : null;

      const response = await fetch('/api/disease', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Detection failed');
      }

      const data = await response.json();
      setResult(data);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      eyebrow="Plant Health"
      title="Plant Disease Detection"
      description="Upload a photo of an affected plant leaf to identify the disease and get treatment guidance."
    >
      <div className="space-y-6">
        {error && <Alert variant="error">{error}</Alert>}

        <Card variant="default" padding="lg" className="border-emerald-100">
          <ImageUploader onDetect={handleDetect} loading={loading} />
        </Card>

        {result && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900">Detection Results</h2>
            <DiseaseResultCard result={result} />
          </div>
        )}
      </div>
    </PageShell>
  );
}