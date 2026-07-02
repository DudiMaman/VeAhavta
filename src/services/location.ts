/**
 * Location service — curated city list + GPS auto-detection (expo-location).
 */
import * as Location from 'expo-location';
import type { CityLocation } from '../stores/userStore';

/** Curated cities; keys map to i18n cities.* for localized display */
export const CITIES: CityLocation[] = [
  { key: 'jerusalem', name: 'ירושלים', latitude: 31.7683, longitude: 35.2137, timezone: 'Asia/Jerusalem', candleOffset: 40 },
  { key: 'telaviv', name: 'תל אביב', latitude: 32.0853, longitude: 34.7818, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'haifa', name: 'חיפה', latitude: 32.794, longitude: 34.9896, timezone: 'Asia/Jerusalem', candleOffset: 30 },
  { key: 'beersheva', name: 'באר שבע', latitude: 31.2518, longitude: 34.7913, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'netanya', name: 'נתניה', latitude: 32.3215, longitude: 34.8532, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'ashdod', name: 'אשדוד', latitude: 31.8014, longitude: 34.6435, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'bneibrak', name: 'בני ברק', latitude: 32.0807, longitude: 34.8338, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'petachtikva', name: 'פתח תקווה', latitude: 32.0871, longitude: 34.8878, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'rishon', name: 'ראשון לציון', latitude: 31.9635, longitude: 34.8047, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'eilat', name: 'אילת', latitude: 29.5577, longitude: 34.9519, timezone: 'Asia/Jerusalem', candleOffset: 18 },
  { key: 'newyork', name: 'ניו יורק', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York', candleOffset: 18 },
  { key: 'losangeles', name: 'לוס אנג׳לס', latitude: 34.0522, longitude: -118.2437, timezone: 'America/Los_Angeles', candleOffset: 18 },
  { key: 'london', name: 'לונדון', latitude: 51.5074, longitude: -0.1278, timezone: 'Europe/London', candleOffset: 18 },
  { key: 'paris', name: 'פריז', latitude: 48.8566, longitude: 2.3522, timezone: 'Europe/Paris', candleOffset: 18 },
  { key: 'moscow', name: 'מוסקבה', latitude: 55.7558, longitude: 37.6173, timezone: 'Europe/Moscow', candleOffset: 18 },
  { key: 'buenosaires', name: 'בואנוס איירס', latitude: -34.6037, longitude: -58.3816, timezone: 'America/Argentina/Buenos_Aires', candleOffset: 18 },
];

export interface DetectResult {
  status: 'granted' | 'denied' | 'error';
  city: CityLocation | null;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Nearest curated city to given coordinates */
export function nearestCity(latitude: number, longitude: number): CityLocation {
  let best = CITIES[0];
  let bestDist = Infinity;
  for (const c of CITIES) {
    const d = haversineKm(latitude, longitude, c.latitude, c.longitude);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

/** Ask for permission, read GPS, snap to nearest curated city */
export async function detectCity(): Promise<DetectResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { status: 'denied', city: null };
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { status: 'granted', city: nearestCity(pos.coords.latitude, pos.coords.longitude) };
  } catch {
    return { status: 'error', city: null };
  }
}
