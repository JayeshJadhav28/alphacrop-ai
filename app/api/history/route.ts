import { NextRequest, NextResponse } from 'next/server';
import { adminDb, adminAuth, firebaseAdminConfigured } from '@/lib/firebase/admin';

export async function GET(request: NextRequest) {
  try {
    if (!firebaseAdminConfigured) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY in .env.local.' },
        { status: 500 }
      );
    }
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decoded = await adminAuth.verifyIdToken(token);
    const userId = decoded.uid;

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 50);

    const snapshot = await adminDb
      .collection('recommendations')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    // Also get total count for dashboard badge
    const countSnapshot = await adminDb
      .collection('recommendations')
      .where('userId', '==', userId)
      .count()
      .get();
    const total = countSnapshot.data().count;

    const history = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        // Normalize timestamp: Firestore Timestamp or ISO string
        timestamp:
          data.timestamp?.toDate?.()?.toISOString?.() ||
          (typeof data.timestamp === 'string' ? data.timestamp : new Date().toISOString()),
      };
    });

    return NextResponse.json({ success: true, history, total });
  } catch (error) {
    console.error('History fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch history' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!firebaseAdminConfigured) {
      return NextResponse.json(
        { error: 'Firebase Admin SDK is not configured. Set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY in .env.local.' },
        { status: 500 }
      );
    }
    const authHeader = request.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decoded = await adminAuth.verifyIdToken(token);
    const userId = decoded.uid;

    const { searchParams } = new URL(request.url);
    const recId = searchParams.get('id');
    if (!recId) return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 });

    const docRef = adminDb.collection('recommendations').doc(recId);
    const doc = await docRef.get();
    if (!doc.exists) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (doc.data()?.userId !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    await docRef.delete();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}