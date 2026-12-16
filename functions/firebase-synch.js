/**
 * Reads and parses the FIREBASE_CONFIG environment variable from Cloudflare.
 * Supports:
 *  - A JSON string containing Firebase config fields (or nested under `.config` / `.firebaseConfig`)
 *  - A plain API key string fallback
 */
export function parseFirebaseConfig(env) {
  const defaultDbUrl = "https://geniushgma-default-rtdb.firebaseio.com";
  const defaultAuthDomain = "geniushgma.firebaseapp.com";
  const defaultProjectId = "geniushgma";
  const defaultStorageBucket = "geniushgma.appspot.com";

  const hasEnvObj = Boolean(env && typeof env === "object");
  const rawType = hasEnvObj ? typeof env.FIREBASE_CONFIG : "undefined";
  const raw =
    hasEnvObj && typeof env.FIREBASE_CONFIG === "string"
      ? env.FIREBASE_CONFIG.trim()
      : "";

  if (!raw) {
    return {
      raw: "",
      rawType,
      config: {},
      apiKey: "",
      databaseURL: defaultDbUrl,
      parseError: `FIREBASE_CONFIG is empty or missing (received type: ${rawType}).`
    };
  }

  const looksLikeJson =
    raw.startsWith("{") ||
    raw.startsWith("[") ||
    raw.includes('"apiKey"') ||
    raw.includes("'apiKey'");

  try {
    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        raw,
        rawType,
        config: {},
        apiKey: "",
        databaseURL: defaultDbUrl,
        parseError: `FIREBASE_CONFIG parsed as ${Array.isArray(parsed) ? "an array" : typeof parsed}, expected a JSON object.`
      };
    }

    const root = parsed;
    const nested =
      (root.firebaseConfig &&
        typeof root.firebaseConfig === "object" &&
        !Array.isArray(root.firebaseConfig) &&
        root.firebaseConfig) ||
      (root.config &&
        typeof root.config === "object" &&
        !Array.isArray(root.config) &&
        root.config) ||
      root;

    const pickField = (...keys) => {
      for (const key of keys) {
        if (
          nested[key] !== undefined &&
          nested[key] !== null &&
          String(nested[key]).trim() !== ""
        ) {
          return String(nested[key]).trim();
        }
        if (
          root[key] !== undefined &&
          root[key] !== null &&
          String(root[key]).trim() !== ""
        ) {
          return String(root[key]).trim();
        }
      }
      return "";
    };

    const apiKey = pickField("apiKey", "API_KEY", "api_key", "key");
    const authDomain =
      pickField("authDomain", "auth_domain", "AUTH_DOMAIN") || defaultAuthDomain;
    const databaseURL =
      pickField("databaseURL", "databaseUrl", "database_url", "DATABASE_URL") ||
      defaultDbUrl;
    const projectId =
      pickField("projectId", "project_id", "PROJECT_ID") || defaultProjectId;
    const storageBucket =
      pickField("storageBucket", "storage_bucket", "STORAGE_BUCKET") ||
      defaultStorageBucket;
    const messagingSenderId = pickField(
      "messagingSenderId",
      "messaging_sender_id",
      "MESSAGING_SENDER_ID"
    );
    const appId = pickField("appId", "app_id", "APP_ID");
    const measurementId = pickField(
      "measurementId",
      "measurement_id",
      "MEASUREMENT_ID"
    );

    if (!apiKey) {
      return {
        raw,
        rawType,
        config: {},
        apiKey: "",
        databaseURL,
        parseError: `FIREBASE_CONFIG JSON parsed, but no non-empty apiKey was found. Keys present: [${Object.keys(nested).join(", ")}].`
      };
    }

    const configObj = {
      ...nested,
      apiKey,
      authDomain,
      databaseURL,
      projectId,
      storageBucket,
      ...(messagingSenderId ? { messagingSenderId } : {}),
      ...(appId ? { appId } : {}),
      ...(measurementId ? { measurementId } : {})
    };

    return {
      raw,
      rawType,
      config: configObj,
      apiKey,
      databaseURL,
      parseError: null
    };
  } catch (err) {
    if (looksLikeJson) {
      return {
        raw,
        rawType,
        config: {},
        apiKey: "",
        databaseURL: defaultDbUrl,
        parseError: `Invalid JSON in FIREBASE_CONFIG: ${err?.message || "parse error"} (length: ${raw.length}).`
      };
    }

    // Plain string fallback (treated as raw API key)
    return {
      raw,
      rawType,
      config: {
        apiKey: raw,
        authDomain: defaultAuthDomain,
        databaseURL: defaultDbUrl,
        projectId: defaultProjectId,
        storageBucket: defaultStorageBucket
      },
      apiKey: raw,
      databaseURL: defaultDbUrl,
      parseError: null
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

function getExpectedSecret(env) {
  if (!env || typeof env !== "object") return "";
  const candidates = [
    env.FIREBASE_synch_secret,
    env.FIREBASE_SYNC_SECRET,
    env.FIREBASE_Config_synch_secret
  ];
  for (const val of candidates) {
    if (typeof val === "string" && val.trim() !== "") {
      return val.trim();
    }
  }
  return "";
}

function extractProvidedToken(request) {
  if (!request || !request.headers) return "";

  const authHeader = request.headers.get("Authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }

  const customHeader = request.headers.get("X-Firebase-Sync-Key") || "";
  return customHeader.trim();
}

function timingSafeEqualString(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const encoder = new TextEncoder();
  const bytesA = encoder.encode(a);
  const bytesB = encoder.encode(b);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

function isAuthorizedRequest(request, env) {
  const expectedSecret = getExpectedSecret(env);
  if (!expectedSecret) {
    console.warn(
      "No sync secret environment variable is set; allowing request during setup."
    );
    return true;
  }

  const providedToken = extractProvidedToken(request);
  if (!providedToken) return false;

  return timingSafeEqualString(providedToken, expectedSecret);
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, X-Firebase-Sync-Key"
    }
  });
}

/**
 * Cloudflare Pages Function handler.
 * Runs on Cloudflare's edge runtime (no firebase-admin or serviceAccountKey.json).
 */
export async function onRequest(context) {
  const request = context?.request;
  const env = context?.env || {};

  if (request && request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers":
          "Content-Type, Authorization, X-Firebase-Sync-Key"
      }
    });
  }

  if (request && request.method !== "GET") {
    return jsonResponse(
      { ok: false, error: `Method ${request.method} not allowed. Use GET.` },
      405
    );
  }

  if (!isAuthorizedRequest(request, env)) {
    return jsonResponse(
      { ok: false, error: "Unauthorized" },
      401
    );
  }

  const parsed = parseFirebaseConfig(env);

  if (parsed.parseError) {
    return jsonResponse(
      {
        ok: false,
        error: parsed.parseError,
        rawLength: parsed.raw.length
      },
      500
    );
  }

  return jsonResponse(
    {
      ok: true,
      databaseURL: parsed.databaseURL,
      hasApiKey: Boolean(parsed.apiKey),
      config: parsed.config,
      keysLoaded: Object.keys(parsed.config)
    },
    200
  );
}
