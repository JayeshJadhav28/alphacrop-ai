'use client';

import { DiseaseDetectionResult } from '@/types/disease';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface DiseaseResultCardProps {
  result: DiseaseDetectionResult;
}

export function DiseaseResultCard({ result }: DiseaseResultCardProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="p-6">
      <div className="space-y-6">
        {/* Main result */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-bold text-gray-900">
              {result.disease.replace(/_/g, ' ')}
            </h3>
            <Badge className={getSeverityColor(result.treatment.severity)}>
              {result.treatment.severity} severity
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Confidence:</span>
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full"
                style={{ width: `${result.confidence * 100}%` }}
              />
            </div>
            <span className="text-sm font-medium">
              {(result.confidence * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Top 3 predictions */}
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Alternative possibilities:
          </h4>
          <div className="space-y-1">
            {result.top_3.slice(1).map((pred, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span className="text-gray-600">
                  {pred.disease.replace(/_/g, ' ')}
                </span>
                <span className="text-gray-500">
                  {(pred.confidence * 100).toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Treatment sections */}
        <div className="border-t pt-4 space-y-4">
          {/* Organic */}
          <div>
            <h4 className="text-sm font-semibold text-green-700 mb-2">
              🌿 Organic Treatment
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              {result.treatment.organic.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Chemical */}
          <div>
            <h4 className="text-sm font-semibold text-blue-700 mb-2">
              ⚗️ Chemical Treatment
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              {result.treatment.chemical.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Prevention */}
          <div>
            <h4 className="text-sm font-semibold text-purple-700 mb-2">
              🛡️ Prevention
            </h4>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
              {result.treatment.prevention.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Card>
  );
}