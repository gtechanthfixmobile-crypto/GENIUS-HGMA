/**
 * Reads and parses the FIREBASE_CONFIG environment variable from Cloudflare.
 * Supports either a JSON string containing config + apiKey/keys, or a plain string.
 */
export function parseFirebaseConfig(env) {
  const raw = env && typeof env.FIREBASE_CONFIG === "string"
    ? env.FIREBASE_CONFIG.trim()
    : "";

  if (!raw) {
    return {
      raw: "",
      config: {},
      apiKey: "",
      databaseURL: "https://geniushgma-default-rtdb.firebaseio.com"
    };
  }

  try {
    const parsed = JSON.parse(raw);
    const configObj = parsed && typeof parsed === "object" ? parsed : {};
    const apiKey =
      configObj.apiKey ||
      configObj.API_KEY ||
      configObj.api_key ||
      "";
    const databaseURL =
      configObj.databaseURL ||
      configObj.databaseUrl ||
      "https://geniushgma-default-rtdb.firebaseio.com";

    return {
      raw,
      config: configObj,
      apiKey,
      databaseURL
    };
  } catch {
    return {
      raw,
      config: { value: raw },
      apiKey: raw,
      databaseURL: "https://geniushgma-default-rtdb.firebaseio.com"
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

/**
 * Cloudflare Pages Function handler.
 * Note: Because Cloudflare runs on the edge runtime rather than full Node.js,
 * firebase-admin / local serviceAccountKey.json is not used here.
 */
export async function onRequest(context) {
  const { env } = context;
  const parsed = parseFirebaseConfig(env);

  if (!parsed.raw) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "FIREBASE_CONFIG is not set in Cloudflare environment variables."
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" }
      }
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      databaseURL: parsed.databaseURL,
      hasApiKey: Boolean(parsed.apiKey),
      apiKey: parsed.apiKey,
      keysLoaded: Object.keys(parsed.config)
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }
  );
}
