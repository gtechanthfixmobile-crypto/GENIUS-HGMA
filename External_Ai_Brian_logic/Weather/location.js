/**
 * location.js
 * GENIUS HGMA Location Resolver with GPS, localStorage cache, and fallback.
 */

import { DEFAULT_LOCATION } from "./providers.js";

const LOCATION_CACHE_KEY = "hgma_last_location_v1";

export function saveCachedLocation(location = {}) {
  if (typeof localStorage === "undefined") return;
  try {
    const entry = {
      name: String(location.name || "Current Location").trim(),
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      updatedAt: new Date().toISOString()
    };
    if (Number.isFinite(entry.latitude) && Number.isFinite(entry.longitude)) {
      localStorage.setItem(LOCATION_CACHE_KEY, JSON.stringify(entry));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedLocation() {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOCATION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function getBrowserCoordinates(timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported in this browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = {
          name: "Current Location",
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4))
        };
        saveCachedLocation(loc);
        resolve(loc);
      },
      (err) => reject(new Error(err?.message || "Unable to retrieve GPS coordinates.")),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 300000 }
    );
  });
}

/**
 * Resolves coordinates using: GPS -> localStorage cache -> DEFAULT_LOCATION.
 */
export async function resolveLocation(options = {}) {
  const preferGps = options.preferGps !== false;
  if (preferGps) {
    try {
      return await getBrowserCoordinates(options.timeoutMs || 8000);
    } catch {
      // Fall through to cache or default
    }
  }
  return getCachedLocation() || { ...DEFAULT_LOCATION };
}
