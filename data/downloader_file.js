/**
 * download.js
 * GENIUS HGMA Entitlement-Gated Downloader, SHA-256 Verifier & Offline Cache Engine.
 */

const CACHE_NAME = "hgma_offline_packs_v1";
const MANIFEST_STORAGE_KEY = "hgma_downloaded_packs_v1";

const TIER_RANK = Object.freeze({
  free: 0,
  starter: 1,
  pro: 2,
  enterprise: 3
});

const ROLE_RANK = Object.freeze({
  guest: 0,
  user: 1,
  developer: 2,
  admin: 3
});

function normalizeTier(tier = "free") {
  const key = String(tier || "free").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(TIER_RANK, key) ? key : "free";
}

function normalizeRole(role = "user") {
  const key = String(role || "user").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ROLE_RANK, key) ? key : "user";
}

function sanitizeFilename(name = "hgma_pack.json") {
  const clean = String(name || "hgma_pack.json")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".");
  return clean || "hgma_pack.json";
}

export function canAccessPack(pack = {}, account = {}) {
  const userTier = normalizeTier(account.subscriptionTier || account.tier || "free");
  const userRole = normalizeRole(account.role || "user");
  const requiredTier = normalizeTier(pack.minTier || "free");
  const requiredRole = normalizeRole(pack.minRole || "user");

  const tierOk = TIER_RANK[userTier] >= TIER_RANK[requiredTier];
  const roleOk = ROLE_RANK[userRole] >= ROLE_RANK[requiredRole];

  if (!tierOk) {
    return {
      allowed: false,
      reason: `Subscription "${userTier}" does not include "${requiredTier}" pack (${pack.id || "pack"}).`
    };
  }
  if (!roleOk) {
    return {
      allowed: false,
      reason: `Account role "${userRole}" lacks "${requiredRole}" clearance.`
    };
  }
  return { allowed: true, reason: null };
}

export async function computeSha256Hex(bufferOrBytes) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Web Crypto API unavailable (requires HTTPS or localhost).");
  }
  const bytes =
    bufferOrBytes instanceof ArrayBuffer
      ? new Uint8Array(bufferOrBytes)
      : bufferOrBytes;
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readManifest() {
  try {
    const raw = localStorage.getItem(MANIFEST_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeManifest(manifest) {
  localStorage.setItem(MANIFEST_STORAGE_KEY, JSON.stringify(manifest));
}

export function listDownloadedPacks() {
  return Object.values(readManifest());
}

export async function hasOfflinePack(packId) {
  const manifest = readManifest();
  const entry = manifest[packId];
  if (!entry) return false;

  if ("caches" in globalThis) {
    const cache = await caches.open(CACHE_NAME);
    const match = await cache.match(entry.cacheKey);
    return Boolean(match);
  }
  return false;
}

export async function readOfflinePack(packId, { as = "json" } = {}) {
  const manifest = readManifest();
  const entry = manifest[packId];
  if (!entry || !("caches" in globalThis)) {
    throw new Error(`Offline pack "${packId}" is not cached.`);
  }

  const cache = await caches.open(CACHE_NAME);
  const response = await cache.match(entry.cacheKey);
  if (!response) {
    throw new Error(`Cache entry missing for pack "${packId}".`);
  }

  if (as === "text") return response.text();
  if (as === "blob") return response.blob();
  if (as === "buffer") return response.arrayBuffer();
  return response.json();
}

export function triggerBrowserSave(blob, filename = "hgma_pack.json") {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = sanitizeFilename(filename);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Downloads a subscription/hierarchy-gated knowledge or math pack,
 * verifies its SHA-256 hash when provided, stores it in Cache API
 * for offline AI routing, and optionally saves a file to disk.
 */
export async function downloadPack(pack, account = {}, options = {}) {
  if (!pack || !pack.id || !pack.url) {
    throw new Error("Pack requires both id and url.");
  }

  const gate = canAccessPack(pack, account);
  if (!gate.allowed) {
    return { ok: false, blocked: true, reason: gate.reason };
  }

  const saveToDisk = Boolean(options.saveToDisk);
  const forceRefresh = Boolean(options.forceRefresh);
  const cacheKey = pack.cacheKey || `/hgma-packs/${encodeURIComponent(pack.id)}`;

  if (!forceRefresh && (await hasOfflinePack(pack.id))) {
    const manifest = readManifest();
    return {
      ok: true,
      cached: true,
      packId: pack.id,
      entry: manifest[pack.id]
    };
  }

  const controller = new AbortController();
  const timeoutMs = Number(options.timeoutMs ?? 20000);
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetch(pack.url, {
      signal: controller.signal,
      headers: options.headers || {}
    });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    throw new Error(`Download failed for "${pack.id}" (HTTP ${response.status}).`);
  }

  const buffer = await response.arrayBuffer();
  const actualSha256 = await computeSha256Hex(buffer);

  if (pack.sha256 && actualSha256.toLowerCase() !== String(pack.sha256).toLowerCase()) {
    throw new Error(`Checksum mismatch for "${pack.id}". Download rejected.`);
  }

  const contentType =
    pack.mimeType || response.headers.get("content-type") || "application/json";
  const blob = new Blob([buffer], { type: contentType });

  if ("caches" in globalThis) {
    const cache = await caches.open(CACHE_NAME);
    const cacheResponse = new Response(buffer.slice(0), {
      headers: {
        "Content-Type": contentType,
        "X-HGMA-Pack-Id": pack.id,
        "X-HGMA-SHA256": actualSha256
      }
    });
    await cache.put(cacheKey, cacheResponse);
  }

  const entry = {
    id: pack.id,
    filename: sanitizeFilename(pack.filename || `${pack.id}.json`),
    cacheKey,
    sha256: actualSha256,
    sizeBytes: buffer.byteLength,
    tier: normalizeTier(account.subscriptionTier || account.tier || "free"),
    role: normalizeRole(account.role || "user"),
    downloadedAt: new Date().toISOString()
  };

  const manifest = readManifest();
  manifest[pack.id] = entry;
  writeManifest(manifest);

  if (saveToDisk) {
    triggerBrowserSave(blob, entry.filename);
  }

  if (typeof options.onProgress === "function") {
    options.onProgress({ packId: pack.id, loaded: buffer.byteLength, total: buffer.byteLength });
  }

  return { ok: true, cached: false, packId: pack.id, entry };
}

/**
 * Resolves a query pack using offline cache first when offline or preferred,
 * falling back to online download when entitled and connected.
 */
export async function resolveQueryPack(pack, account = {}, options = {}) {
  const offlineFirst = options.offlineFirst ?? !navigator.onLine;

  if (offlineFirst && (await hasOfflinePack(pack.id))) {
    const data = await readOfflinePack(pack.id, { as: options.as || "json" });
    return { source: "offline_cache", packId: pack.id, data };
  }

  if (navigator.onLine) {
    const dl = await downloadPack(pack, account, { saveToDisk: false, ...options });
    if (!dl.ok) {
      return { source: "denied", packId: pack.id, reason: dl.reason };
    }
    const data = await readOfflinePack(pack.id, { as: options.as || "json" });
    return { source: dl.cached ? "offline_cache" : "network_cached", packId: pack.id, data };
  }

  if (await hasOfflinePack(pack.id)) {
    const data = await readOfflinePack(pack.id, { as: options.as || "json" });
    return { source: "offline_fallback", packId: pack.id, data };
  }

  return {
    source: "unavailable_offline",
    packId: pack.id,
    reason: "No cached pack available and device is offline."
  };
}
 