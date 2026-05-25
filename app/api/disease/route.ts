import { NextRequest, NextResponse } from 'next/server';
import { detectDisease } from '@/lib/services/diseaseService';
import { auth, db, storage, firebaseAdminConfigured } from '@/lib/firebase/admin';
import { Timestamp, type QueryDocumentSnapshot } from 'firebase-admin/firestore';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    let userId = 'local-dev';

    if (firebaseAdminConfigured && authHeader?.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];

      if (token && token !== 'undefined' && token !== 'null') {
        const decodedToken = await auth.verifyIdToken(token);
        userId = decodedToken.uid;
      }
    }

    // 2. Get uploaded image
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;

    if (!imageFile) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    // 3. Call ML service
    const result = await detectDisease(imageFile);

    let imageUrl: string | null = null;
    let detectionId: string | null = null;

    if (firebaseAdminConfigured && userId !== 'local-dev') {
      try {
        // 4. Upload image to Firebase Storage
        const imageBuffer = Buffer.from(await imageFile.arrayBuffer());
        const fileName = `disease-images/${userId}/${Date.now()}_${imageFile.name}`;
        const file = storage.bucket().file(fileName);

        await file.save(imageBuffer, {
          metadata: { contentType: imageFile.type },
        });

        const signedUrl = await file.getSignedUrl({
          action: 'read',
          expires: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year
        });
        imageUrl = signedUrl[0];

        // 5. Save to Firestore
        const docRef = await db.collection('diseaseDetections').add({
          userId,
          timestamp: Timestamp.now(),
          imageUrl,
          result,
          disease: result.disease,
          confidence: result.confidence,
        });
        detectionId = docRef.id;
      } catch (storageError: any) {
        // Storage/Firestore failure should not block detection results
        console.warn('Disease image storage failed (non-fatal):', storageError?.message);
      }
    }

    // 6. Return result
    return NextResponse.json({
      success: true,
      detectionId,
      ...result,
      imageUrl,
    });

  } catch (error: any) {
    console.error('Disease detection error:', error);
    return NextResponse.json(
      { error: error.message || 'Detection failed' },
      { status: 500 }
    );
  }
}

// Get user's disease detection history
export async function GET(request: NextRequest) {
  try {
    if (!firebaseAdminConfigured) {
      return NextResponse.json({ history: [] });
    }

    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const snapshot = await db
      .collection('diseaseDetections')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(20)
      .get();

    const history = snapshot.docs.map((doc: QueryDocumentSnapshot) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: doc.data().timestamp.toDate().toISOString(),
    }));

    return NextResponse.json({ history });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}