import {
  doc,
  collection,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { db } from './config';
import type { RecommendationResult } from '@/types/recommendation';
import type { WeatherData } from '@/types/weather';
import type { SoilCacheEntry } from '@/types/soil';

// ─── Recommendation CRUD ───────────────────────────────────────────────────

export async function saveRecommendation(
  userId: string,
  data: Omit<RecommendationResult, 'success' | 'recommendationId'>
): Promise<string> {
  const docRef = await addDoc(collection(db, 'recommendations'), {
    userId,
    ...data,
    timestamp: serverTimestamp(),
  });
  return docRef.id;
}

export async function getRecommendationHistory(
  userId: string,
  limitCount = 10
): Promise<Array<RecommendationResult & { id: string }>> {
  const q = query(
    collection(db, 'recommendations'),
    where('userId', '==', userId),
    orderBy('timestamp', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...(docSnap.data() as Omit<RecommendationResult, 'success' | 'recommendationId'>),
    success: true,
    recommendationId: docSnap.id,
  }));
}

export async function getRecommendationById(
  recId: string
): Promise<(RecommendationResult & { id: string }) | null> {
  const docRef = doc(db, 'recommendations', recId);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return null;
  return {
    id: docSnap.id,
    ...(docSnap.data() as Omit<RecommendationResult, 'success' | 'recommendationId'>),
    success: true,
    recommendationId: docSnap.id,
  };
}

// ─── Weather Cache ─────────────────────────────────────────────────────────

const WEATHER_TTL_MINUTES = 30;

export async function checkWeatherCache(
  lat: number,
  lon: number
): Promise<WeatherData | null> {
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
  const cacheRef = doc(db, 'weatherCache', cacheKey);
  const cacheSnap = await getDoc(cacheRef);

  if (!cacheSnap.exists()) return null;

  const data = cacheSnap.data();
  const fetchedAt = (data.fetchedAt as Timestamp).toDate();
  const ageMinutes = (Date.now() - fetchedAt.getTime()) / 60000;

  if (ageMinutes > WEATHER_TTL_MINUTES) return null;

  return {
    current: data.current,
    forecast: data.forecast,
    fetchedAt: fetchedAt.toISOString(),
    source: 'cache',
  };
}

export async function setWeatherCache(
  lat: number,
  lon: number,
  data: Omit<WeatherData, 'fetchedAt' | 'source'>
): Promise<void> {
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
  const cacheRef = doc(db, 'weatherCache', cacheKey);
  await setDoc(cacheRef, {
    lat,
    lon,
    fetchedAt: serverTimestamp(),
    ttlMinutes: WEATHER_TTL_MINUTES,
    ...data,
  });
}

// ─── Soil Cache ─────────────────────────────────────────────────────────────

const SOIL_TTL_HOURS = 24;

export async function checkSoilCache(
  lat: number,
  lon: number
): Promise<SoilCacheEntry | null> {
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
  const cacheRef = doc(db, 'soilCache', cacheKey);
  const cacheSnap = await getDoc(cacheRef);

  if (!cacheSnap.exists()) return null;

  const data = cacheSnap.data();
  const fetchedAt = (data.fetchedAt as Timestamp).toDate();
  const ageHours = (Date.now() - fetchedAt.getTime()) / 3600000;

  if (ageHours > SOIL_TTL_HOURS) return null;

  return data as SoilCacheEntry;
}

export async function setSoilCache(
  lat: number,
  lon: number,
  data: Omit<SoilCacheEntry, 'lat' | 'lon' | 'fetchedAt'>
): Promise<void> {
  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
  const cacheRef = doc(db, 'soilCache', cacheKey);
  await setDoc(cacheRef, {
    lat,
    lon,
    fetchedAt: serverTimestamp(),
    ...data,
  });
}

// ─── User Profile ──────────────────────────────────────────────────────────

export async function updateUserLocation(
  userId: string,
  location: { lat: number; lon: number; city: string; state: string }
): Promise<void> {
  const userRef = doc(db, 'users', userId);
  await setDoc(userRef, { defaultLocation: location }, { merge: true });
}
