/**
 * weather.js
 * GENIUS HGMA Weather Intelligence & Environmental Context Engine.
 * Normalizes Open-Meteo and OpenWeatherMap responses into voice-ready insights.
 */

import { DEFAULT_TIMEOUT_MS, WEATHER_PROVIDERS, buildWeatherEndpoint } from "./providers.js";
import { resolveLocation } from "./location.js";

export const TEMP_UNITS = Object.freeze({
  CELSIUS: "metric",
  FAHRENHEIT: "imperial",
  KELVIN: "standard"
});

const WMO_WEATHER_CODES = {
  0: "clear sky",
  1: "mainly clear",
  2: "partly cloudy",
  3: "overcast",
  45: "foggy",
  48: "depositing rime fog",
  51: "light drizzle",
  53: "moderate drizzle",
  55: "dense drizzle",
  61: "slight rain",
  63: "moderate rain",
  65: "heavy rain",
  80: "rain showers",
  81: "moderate rain showers",
  82: "violent rain showers",
  95: "thunderstorm"
};

export function celsToFahr(celsius) {
  if (typeof celsius !== "number" || !Number.isFinite(celsius)) {
    throw new Error("Invalid temperature value.");
  }
  return Number(((celsius * 9) / 5 + 32).toFixed(1));
}

export function celsToKelvin(celsius) {
  if (typeof celsius !== "number" || !Number.isFinite(celsius)) {
    throw new Error("Invalid temperature value.");
  }
  return Number((celsius + 273.15).toFixed(2));
}

export function generateAiInsights(condition = "unknown", tempCelsius = 25) {
  const insights = [];

  if (tempCelsius < 10) {
    insights.push("It is quite cold outside, so advise warm layers.");
  } else if (tempCelsius > 30) {
    insights.push("It is hot outside, so remind the user to stay hydrated.");
  } else {
    insights.push("Temperatures are comfortable right now.");
  }

  const cond = String(condition || "").toLowerCase();
  if (cond.includes("rain") || cond.includes("drizzle") || cond.includes("thunder")) {
    insights.push("Expect wet conditions; indoor plans or rain protection are recommended.");
  } else if (cond.includes("clear") || cond.includes("sun")) {
    insights.push("Skies are clear with good visibility for outdoor tasks.");
  } else if (cond.includes("cloud") || cond.includes("overcast")) {
    insights.push("Skies are cloudy, which should keep direct sunlight mild.");
  } else {
    insights.push(`Current conditions are ${cond}.`);
  }

  return insights.join(" ");
}

export function formatWeatherData(raw = {}, options = {}) {
  const targetUnit = options.unit || TEMP_UNITS.CELSIUS;

  // Handle Open-Meteo format
  if (raw?.current) {
    const c = raw.current;
    const tempVal = Number(c.temperature_2m ?? 0);
    const tempC = targetUnit === TEMP_UNITS.FAHRENHEIT ? ((tempVal - 32) * 5) / 9 : tempVal;
    const condition = WMO_WEATHER_CODES[c.weather_code] || "unknown";

    return {
      rawTimestamp: Date.now(),
      locationName: options.locationName || "Current Location",
      temperature: tempVal,
      unit: targetUnit === TEMP_UNITS.FAHRENHEIT ? "°F" : "°C",
      condition,
      humidity: Number(c.relative_humidity_2m ?? 0),
      windSpeedKmh: Number(c.wind_speed_10m ?? 0),
      insights: generateAiInsights(condition, tempC)
    };
  }

  // Handle OpenWeatherMap / generic format
  const tempC = Number(raw?.main?.temp ?? raw?.temperature ?? 0);
  let temp = tempC;
  let unitLabel = "°C";

  if (targetUnit === TEMP_UNITS.FAHRENHEIT) {
    temp = celsToFahr(tempC);
    unitLabel = "°F";
  } else if (targetUnit === TEMP_UNITS.KELVIN) {
    temp = celsToKelvin(tempC);
    unitLabel = "K";
  }

  const condition = String(raw?.weather?.[0]?.description || raw?.weather?.[0]?.main || raw?.condition || "unknown").toLowerCase();

  return {
    rawTimestamp: raw?.dt ? raw.dt * 1000 : Date.now(),
    locationName: raw?.name || options.locationName || "Unknown",
    temperature: temp,
    unit: unitLabel,
    condition,
    humidity: Number(raw?.main?.humidity ?? raw?.humidity ?? 0),
    windSpeedKmh: Number(((raw?.wind?.speed || 0) * 3.6).toFixed(1)),
    insights: generateAiInsights(condition, tempC)
  };
}

export async function fetchWeatherTelemetry(options = {}) {
  const fetchFn = options.fetchFn || globalThis.fetch;
  if (typeof fetchFn !== "function") {
    return { ok: false, error: "Fetch API is unavailable in this environment.", timedOut: false };
  }

  const location = options.location || (await resolveLocation({ preferGps: options.preferGps }));
  const endpoint =
    options.endpoint ||
    buildWeatherEndpoint({
      provider: options.provider || WEATHER_PROVIDERS.OPEN_METEO,
      latitude: location.latitude,
      longitude: location.longitude,
      city: options.city || null,
      apiKey: options.apiKey || null,
      units: options.unit || TEMP_UNITS.CELSIUS
    });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs || DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetchFn(endpoint, {
      signal: controller.signal,
      headers: { Accept: "application/json", ...(options.headers || {}) }
    });

    if (!response.ok) {
      throw new Error(`Weather telemetry failed with HTTP ${response.status}.`);
    }

    const rawData = await response.json();
    return {
      ok: true,
      data: formatWeatherData(rawData, {
        unit: options.unit || TEMP_UNITS.CELSIUS,
        locationName: options.city || location.name
      }),
      timestamp: new Date().toISOString()
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return { ok: false, error: "Weather request timed out.", timedOut: true };
    }
    return { ok: false, error: err?.message || "Failed to retrieve weather telemetry.", timedOut: false };
  } finally {
    clearTimeout(timer);
  }
}
