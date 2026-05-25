import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.storageBucket &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId
);

// Prevent duplicate initialization in development (hot reload)
const app: FirebaseApp | undefined = firebaseConfigured
  ? getApps().length === 0
    ? initializeApp(firebaseConfig as Required<typeof firebaseConfig>)
    : getApp()
  : undefined;

const missingClientProxy = new Proxy({} as Auth, {
  get() {
    return () => {
      throw new Error('Firebase client is not configured');
    };
  },
}) as Auth;

export { firebaseConfigured };
export const auth: Auth = app ? getAuth(app) : missingClientProxy;
export const db: Firestore = app ? getFirestore(app) : (missingClientProxy as unknown as Firestore);
export const storage: FirebaseStorage = app ? getStorage(app) : (missingClientProxy as unknown as FirebaseStorage);
export default app;
