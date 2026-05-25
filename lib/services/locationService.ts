import type { LocationData } from '@/types/recommendation';

export async function getLocationFromBrowser(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(err),
      { timeout: 8000, maximumAge: 300000, enableHighAccuracy: true }
    );
  });
}

export async function getLocationFromIP(): Promise<LocationData> {
  const response = await fetch('/api/location');
  if (!response.ok) throw new Error('IP location failed');
  return response.json();
}

export async function getFullLocation(): Promise<LocationData> {
  try {
    const { lat, lon } = await getLocationFromBrowser();
    // Reverse geocode via our API route
    const res = await fetch(`/api/location?lat=${lat}&lon=${lon}`);
    const data = await res.json();
    return { ...data, lat, lon, source: 'gps' };
  } catch {
    console.warn('GPS failed, falling back to IP geolocation');
    return getLocationFromIP();
  }
}
