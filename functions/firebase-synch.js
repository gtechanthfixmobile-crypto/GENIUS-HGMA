/**
 * Reads and parses the FIREBASE_CONFIG environment variable from Cloudflare.
 * Supports:
 *  - A JSON string containing Firebase config fields (or nested under `.config` / `.firebaseConfig`)
 *  - A plain API key / config string fallback
 */
export function parseFirebaseConfig(env) {
  const defaultDbUrl = "https://geniushgma-default-rtdb.firebaseio.com";
  const raw = env && typeof env.FIREBASE_CONFIG === "string"
    ? env.FIREBASE_CONFIG.trim()
    : "";

  if (!raw) {
    return {
      raw: "",
      config: {},
      apiKey: "",
      databaseURL: defaultDbUrl
    };
  }

  try {
    const parsed = JSON.parse(raw);
    const root = parsed && typeof parsed === "object" ? parsed : {};
    const nested =
      (root.firebaseConfig && typeof root.firebaseConfig === "object" && root.firebaseConfig) ||
      (root.config && typeof root.config === "object" && root.config) ||
      root;

    const configObj = {
      ...nested,
      apiKey:
        nested.apiKey ||
        nested.API_KEY ||
        nested.api_key ||
        root.apiKey ||
        root.API_KEY ||
        "",
      databaseURL:
        nested.databaseURL ||
        nested.databaseUrl ||
        root.databaseURL ||
        root.databaseUrl ||
        defaultDbUrl
    };

    return {
      raw,
      config: configObj,
      apiKey: String(configObj.apiKey || ""),
      databaseURL: String(configObj.databaseURL || defaultDbUrl)
    };
  } catch {
    return {
      raw,
      config: { value: raw, apiKey: raw, databaseURL: defaultDbUrl },
      apiKey: raw,
      databaseURL: defaultDbUrl
    };
  }
}

/**
 * Fetches a specific key or field from FIREBASE_CONFIG.
 */
export function getFirebaseKey(env, keyName = "apiKey") {
  const { config, apiKey } = parseFirebaseConfig(env);
  if (keyName === "apiKey" && apiKey) {
    return apiKey;
  }
  return config[keyName] ?? "";
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    }
  });
}

/**
 * Cloudflare Pages Function handler.
 * Runs on Cloudflare's edge runtime (no firebase-admin or serviceAccountKey.json).
 */
export async function onRequest(context) {
  const { request, env } = context;

  if (request && request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    });
  }

  if (request && request.method !== "GET") {
    return jsonResponse(
      { ok: false, error: "Method not allowed. Use GET." },
      405
    );
  }

  const parsed = parseFirebaseConfig(env);

  if (!parsed.raw) {
    return jsonResponse(
      {
        ok: false,
        error: "FIREBASE_CONFIG is not set in Cloudflare environment variables."
      },
      500
    );
  }

  return jsonResponse(
    {
      ok: true,
      databaseURL: parsed.databaseURL,
      hasApiKey: Boolean(parsed.apiKey),
      apiKey: parsed.apiKey,
      config: parsed.config,
      keysLoaded: Object.keys(parsed.config)
    },
    200
  );
}
 