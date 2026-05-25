import * as admin from 'firebase-admin';

const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID?.trim();
const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim();
const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();

let firebaseAdminConfigured = admin.apps.length > 0;

if (!firebaseAdminConfigured && projectId && clientEmail && privateKey) {
  try {
    const credential = admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    });

    admin.initializeApp({ credential, storageBucket });
    firebaseAdminConfigured = true;
  } catch {
    firebaseAdminConfigured = false;
  }
}

const missingAdminProxy = new Proxy({} as admin.auth.Auth, {
  get() {
    return () => {
      throw new Error('Firebase Admin is not configured');
    };
  },
}) as admin.auth.Auth;

export const db = firebaseAdminConfigured && admin.apps.length ? admin.firestore() : (missingAdminProxy as unknown as admin.firestore.Firestore);
export const auth = firebaseAdminConfigured && admin.apps.length ? admin.auth() : missingAdminProxy;
export const storage = firebaseAdminConfigured && admin.apps.length ? admin.storage() : (missingAdminProxy as unknown as admin.storage.Storage);
export const adminDb = db;
export const adminAuth = auth;
export { firebaseAdminConfigured };
export default admin;