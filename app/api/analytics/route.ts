import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase/admin';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
    const userId = decoded.uid;

    const snapshot = await adminDb
      .collection('recommendations')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    const docs = snapshot.docs.map((doc) => doc.data());
    if (docs.length === 0) {
      return NextResponse.json({ success: true, analytics: null });
    }

    const cropFrequency: Record<string, number> = {};
    const seasonFrequency: Record<string, number> = {};
    let totalEarnings = 0;
    let earningsCount = 0;
    const riskCount = { low: 0, medium: 0, high: 0, critical: 0 };

    for (const doc of docs) {
      const topCrop = doc.topCrops?.[0]?.name;
      if (topCrop) cropFrequency[topCrop] = (cropFrequency[topCrop] || 0) + 1;

      if (doc.season) seasonFrequency[doc.season] = (seasonFrequency[doc.season] || 0) + 1;

      const earnings = doc.profitability?.[0]?.expectedRevenue;
      if (earnings) {
        totalEarnings += earnings;
        earningsCount++;
      }

      if (doc.riskLevel && riskCount[doc.riskLevel as keyof typeof riskCount] !== undefined) {
        riskCount[doc.riskLevel as keyof typeof riskCount]++;
      }
    }

    const topCrops = Object.entries(cropFrequency)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([crop, count]) => ({ crop, count, pct: Math.round((count / docs.length) * 100) }));

    return NextResponse.json({
      success: true,
      analytics: {
        totalRecommendations: docs.length,
        topCrops,
        seasonFrequency,
        avgEstimatedEarnings: earningsCount > 0 ? Math.round(totalEarnings / earningsCount) : 0,
        riskDistribution: riskCount,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Analytics fetch failed' }, { status: 500 });
  }
}