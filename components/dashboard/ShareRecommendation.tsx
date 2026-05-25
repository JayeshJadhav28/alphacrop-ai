'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/lib/utils/formatters';
import type { RecommendationResult } from '@/types/recommendation';

interface Props {
  result: RecommendationResult;
}

export function ShareRecommendation({ result }: Props) {
  const [copied, setCopied] = useState(false);

  const generateShareText = () => {
    const top = result.topCrops[0];
    const profit = result.profitability[0];
    return `🌾 AlphaCrop AI Recommendation for ${result.location.city}

🏆 Best Crop: ${top.emoji} ${top.name} (${Math.round(top.confidence * 100)}% confidence)
📊 Yield: ${top.yieldPerAcre.toFixed(1)} tons/acre
💰 Est. Earnings: ${formatCurrency(profit?.expectedRevenue || 0)}/acre
🌡️ Weather: ${result.weatherSnapshot.temperature}°C, ${result.weatherSnapshot.humidity}% humidity
📅 Season: ${result.season}

Get your AI crop recommendation at AlphaCrop AI 🚀`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generateShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = generateShareText();
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(generateShareText());
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleDownloadPDF = () => {
    window.print();
  };

  return (
    <Card className="bg-gradient-to-r from-green-50 to-blue-50">
      <div className="mb-4 flex items-center gap-2">
        <span className="text-xl">📤</span>
        <h2 className="font-bold text-gray-900">Share Results</h2>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? '✅ Copied!' : '📋 Copy Report'}
        </Button>
        <Button variant="outline" size="sm" onClick={handleWhatsApp}>
          📱 Share on WhatsApp
        </Button>
        <Button variant="ghost" size="sm" onClick={handleDownloadPDF}>
          🖨️ Print / Save PDF
        </Button>
      </div>
    </Card>
  );
}