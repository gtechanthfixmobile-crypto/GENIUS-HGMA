/**
 * remember.js
 * GENIUS HGMA Encrypted Memory, Offline Sync Queue, Session Purge & Prosody Prep.
 */

const FIREBASE_DB_URL = "https://geniushgma-default-rtdb.firebaseio.com";
const MEMORY_KEY = "hgma_encrypted_memories_v1";
const CRYPTO_KEY_STORAGE = "hgma_aes_key_jwk_v1";
const SYNC_QUEUE_KEY = "hgma_memory_sync_queue_v1";
const DEFAULT_TTL_DAYS = 14;

function sanitizeText(text = "") {
  return String(text || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/[<>]/g, "")
    .trim();
}

export function formatForProsody(text = "") {
  return sanitizeText(text)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([,;:])\s*/g, "$1 ")
    .replace(/([.!?])\s*/g, "$1 ")
    .trim();
}

function estimateTokens(text = "") {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  return Math.max(1, Math.round(words.length * 1.3));
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getOrCreateAesKey() {
  const saved = localStorage.getItem(CRYPTO_KEY_STORAGE);
  if (saved) {
    return crypto.subtle.importKey(
      "jwk",
      JSON.parse(saved),
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const jwk = await crypto.subtle.exportKey("jwk", key);
  localStorage.setItem(CRYPTO_KEY_STORAGE, JSON.stringify(jwk));
  return key;
}

async function encryptPayload(payloadObj) {
  const key = await getOrCreateAesKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(JSON.stringify(payloadObj));
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  return {
    iv: bytesToBase64(iv),
    cipher: bytesToBase64(new Uint8Array(cipherBuffer))
  };
}

async function decryptPayload(encryptedObj) {
  const key = await getOrCreateAesKey();
  const iv = base64ToBytes(encryptedObj.iv);
  const cipher = base64ToBytes(encryptedObj.cipher);
  const plainBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, cipher);
  return JSON.parse(new TextDecoder().decode(plainBuffer));
}

function readLocalRecords() {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalRecords(records) {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(records));
}

export function purgeExpiredMemories(ttlDays = DEFAULT_TTL_DAYS) {
  const cutoffMs = Date.now() - ttlDays * 24 * 60 * 60 * 1000;
  const records = readLocalRecords();
  const kept = records.filter((item) => new Date(item.timestamp).getTime() >= cutoffMs);
  writeLocalRecords(kept);
  return { removed: records.length - kept.length, remaining: kept.length };
}

function enqueueSync(item) {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY);
    const queue = raw ? JSON.parse(raw) : [];
    queue.push(item);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch (err) {
    console.warn("Could not enqueue memory sync:", err);
  }
}

export async function flushSyncQueue() {
  if (!navigator.onLine) return { synced: 0, offline: true };
  let queue = [];
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY);
    queue = raw ? JSON.parse(raw) : [];
  } catch {
    return { synced: 0, offline: false };
  }
  if (queue.length === 0) return { synced: 0, offline: false };

  const remaining = [];
  let synced = 0;

  for (const entry of queue) {
    try {
      const endpoint = `${FIREBASE_DB_URL}/memories/${encodeURIComponent(entry.userId)}.json`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry.record)
      });
      if (!res.ok) throw new Error("Sync failed");
      synced += 1;
    } catch {
      remaining.push(entry);
    }
  }

  localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length, offline: false };
}

export async function saveMemory({ userId = "anonymous", sessionId = "default", prompt = "", response = "", confidence = 0.9 }) {
  purgeExpiredMemories();

  const cleanPrompt = sanitizeText(prompt);
  const spokenResponse = formatForProsody(response);
  const timestamp = new Date().toISOString();

  const plainPayload = {
    sessionId,
    prompt: cleanPrompt,
    response: sanitizeText(response),
    spokenResponse,
    tokens: estimateTokens(`${cleanPrompt} ${spokenResponse}`),
    confidence: Math.max(0, Math.min(1, Number(confidence) || 0))
  };

  const encrypted = await encryptPayload(plainPayload);
  const record = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    sessionId,
    timestamp,
    tokens: plainPayload.tokens,
    confidence: plainPayload.confidence,
    encrypted
  };

  const records = readLocalRecords();
  records.push(record);
  writeLocalRecords(records);

  if (navigator.onLine) {
    try {
      const endpoint = `${FIREBASE_DB_URL}/memories/${encodeURIComponent(userId)}.json`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record)
      });
      if (!res.ok) enqueueSync({ userId, record });
    } catch {
      enqueueSync({ userId, record });
    }
  } else {
    enqueueSync({ userId, record });
  }

  return record;
}

export async function loadMemories({ sessionId = null, limit = 20 } = {}) {
  purgeExpiredMemories();
  const records = readLocalRecords();
  const filtered = sessionId ? records.filter((r) => r.sessionId === sessionId) : records;
  const slice = filtered.slice(-limit);

  const decrypted = [];
  for (const item of slice) {
    try {
      const payload = await decryptPayload(item.encrypted);
      decrypted.push({
        id: item.id,
        timestamp: item.timestamp,
        ...payload
      });
    } catch {
      // Skip corrupted or mismatched-key entries
    }
  }
  return decrypted;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    flushSyncQueue().catch(() => {});
  });
}
