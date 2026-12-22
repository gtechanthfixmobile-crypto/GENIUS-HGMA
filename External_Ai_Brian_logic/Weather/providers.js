/**
 * providers.js
 * GENIUS HGMA Weather API endpoints, timeouts, and configuration.
 * Uses Open-Meteo (free, no API key required) as the default provider,
 * with optional support for OpenWeatherMap when an API key is supplied.
 */

export const WEATHER_PROVIDERS = Object.freeze({
  OPEN_METEO: "open_meteo",
  OPEN_WEATHER: "open_weather"
});

export const DEFAULT_TIMEOUT_MS = 10000;

export const DEFAULT_LOCATION = Object.freeze({
  name: "Asaba, Delta State",
  latitude: 6.2059,
  longitude: 6.6959,
  timezone: "Africa/Lagos"
});

export function buildWeatherEndpoint({
  provider = WEATHER_PROVIDERS.OPEN_METEO,
  latitude,
  longitude,
  city = null,
  apiKey = null,
  units = "metric"
} = {}) {
  if (provider === WEATHER_PROVIDERS.OPEN_WEATHER) {
    if (!apiKey) {
      throw new Error("OpenWeatherMap requires an API key.");
    }
    const base = "https://api.openweathermap.org/data/2.5/weather";
    if (city) {
      return `${base}?q=${encodeURIComponent(city)}&units=${encodeURIComponent(units)}&appid=${encodeURIComponent(apiKey)}`;
    }
    return `${base}?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&units=${encodeURIComponent(units)}&appid=${encodeURIComponent(apiKey)}`;
  }

  // Default: Open-Meteo (no API key needed)
  const tempUnit = units === "imperial" ? "fahrenheit" : "celsius";
  return (
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${encodeURIComponent(latitude)}` +
    `&longitude=${encodeURIComponent(longitude)}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&temperature_unit=${tempUnit}` +
    `&timezone=auto`
  );
}
