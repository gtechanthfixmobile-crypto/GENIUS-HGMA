/**
 * core-knowledge.js
 * GENIUS HGMA Core Knowledge Base, Structured Fact Schema,
 * Metadata Tagging, and Fallback Retrieval Hierarchy.
 */

export const CORE_KNOWLEDGE_SCHEMA_VERSION = "1.0.0";

const DEFAULT_FALLBACK_ENTRY = {
  id: "fallback_global",
  domain: "general",
  priority: 0,
  tags: ["fallback", "default"],
  confidence: 0.5,
  content:
    "I do not have an exact verified entry for that topic in my local core knowledge base yet. Please share a bit more context so I can answer accurately.",
  updatedAt: "2026-12-22T00:00:00.000Z"
};

const CORE_FACTS = [
  {
    id: "identity_hgma",
    domain: "system",
    priority: 100,
    tags: ["genius hgma", "identity", "platform", "assistant", "who are you"],
    confidence: 1.0,
    content:
      "GENIUS HGMA is a modular AI, mathematics, and memory platform designed for fast, reliable, voice-ready assistance with client-side security and offline resilience.",
    updatedAt: "2026-12-22T00:00:00.000Z"
  },
  {
    id: "math_engine_overview",
    domain: "math",
    priority: 95,
    tags: ["math", "vector", "matrix", "trigonometry", "algebra", "calculus", "statistics", "modules"],
    confidence: 1.0,
    content:
      "The GENIUS HGMA Math Engine is organized into six core ES modules: vector.js, matrix.js, trigonometry.js, algebra.js, calculus.js, and statistics.js, all re-exported through index.js.",
    updatedAt: "2026-12-22T00:00:00.000Z"
  },
  {
    id: "security_privacy",
    domain: "security",
    priority: 95,
    tags: ["security", "password", "hash", "encryption", "aes-gcm", "consent", "privacy", "sha-256"],
    confidence: 1.0,
    content:
      "User onboarding hashes passwords locally using Web Crypto SHA-256 with a random salt before transmission, enforces electronic terms consent, and encrypts stored prompt histories with AES-GCM.",
    updatedAt: "2026-12-22T00:00:00.000Z"
  },
  {
    id: "voice_prosody",
    domain: "voice",
    priority: 90,
    tags: ["voice", "speech", "tts", "prosody", "tone", "diction", "audio"],
    confidence: 0.98,
    content:
      "Voice-ready outputs strip raw markdown artifacts and normalize punctuation so text-to-speech engines deliver smooth, natural pacing and expressive inflection.",
    updatedAt: "2026-12-22T00:00:00.000Z"
  },
  {
    id: "offline_sync",
    domain: "memory",
    priority: 90,
    tags: ["offline", "sync", "queue", "memory", "firebase", "purge", "storage"],
    confidence: 0.98,
    content:
      "Memory entries are stored locally with an automatic TTL purge and queued for background synchronization to Firebase Realtime Database when connectivity returns.",
    updatedAt: "2026-12-22T00:00:00.000Z"
  }
];

function sanitizeQuery(text = "") {
  return String(text || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/[<>]/g, "")
    .trim()
    .toLowerCase();
}

function tokenize(text = "") {
  return sanitizeQuery(text)
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function formatForSpeech(text = "") {
  return String(text || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Validates and normalizes a knowledge entry against the core schema.
 */
export function normalizeKnowledgeEntry(entry = {}) {
  if (!entry || typeof entry !== "object") {
    throw new Error("Knowledge entry must be an object.");
  }
  const id = String(entry.id || `kb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`).trim();
  const domain = String(entry.domain || "general").trim().toLowerCase();
  const content = String(entry.content || "").trim();
  if (!content) {
    throw new Error(`Knowledge entry "${id}" is missing content.`);
  }
  const tags = Array.isArray(entry.tags)
    ? [...new Set(entry.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))]
    : [];
  const priority = Number.isFinite(Number(entry.priority)) ? Number(entry.priority) : 50;
  const confidence = Math.max(0, Math.min(1, Number(entry.confidence ?? 0.9)));

  return {
    id,
    domain,
    priority,
    tags,
    confidence,
    content,
    updatedAt: entry.updatedAt || new Date().toISOString()
  };
}

/**
 * Creates a mutable Core Knowledge store seeded with the built-in facts.
 */
export function createCoreKnowledgeStore(customEntries = []) {
  const map = new Map();
  for (const fact of CORE_FACTS) {
    const normalized = normalizeKnowledgeEntry(fact);
    map.set(normalized.id, normalized);
  }
  for (const entry of Array.isArray(customEntries) ? customEntries : []) {
    const normalized = normalizeKnowledgeEntry(entry);
    map.set(normalized.id, normalized);
  }

  return {
    schemaVersion: CORE_KNOWLEDGE_SCHEMA_VERSION,
    entries: map,
    domainDefaults: {
      math: "math_engine_overview",
      security: "security_privacy",
      voice: "voice_prosody",
      memory: "offline_sync",
      system: "identity_hgma"
    }
  };
}

/**
 * Adds or updates a fact in the store.
 */
export function upsertKnowledgeEntry(store, entry) {
  const normalized = normalizeKnowledgeEntry(entry);
  store.entries.set(normalized.id, normalized);
  return normalized;
}

/**
 * Retrieves the best matching knowledge using a strict fallback hierarchy:
 * 1. Exact ID or exact tag match
 * 2. Weighted keyword / tag overlap match
 * 3. Domain default fallback
 * 4. Global safe fallback
 */
export function retrieveCoreKnowledge(store, query = "", options = {}) {
  const cleanQuery = sanitizeQuery(query);
  const preferredDomain = options.domain ? String(options.domain).trim().toLowerCase() : null;
  const minScore = Number(options.minScore ?? 1);
  const allEntries = [...store.entries.values()];

  if (!cleanQuery) {
    return buildResult(DEFAULT_FALLBACK_ENTRY, "global_fallback", 0);
  }

  // Tier 1: Exact ID or exact tag match
  const exactMatch = allEntries.find(
    (entry) => entry.id.toLowerCase() === cleanQuery || entry.tags.includes(cleanQuery)
  );
  if (exactMatch) {
    return buildResult(exactMatch, "exact_match", 10);
  }

  // Tier 2: Weighted keyword overlap across tags, domain, and content
  const queryTokens = tokenize(cleanQuery);
  let bestEntry = null;
  let bestScore = 0;

  for (const entry of allEntries) {
    let score = 0;
    const contentLower = entry.content.toLowerCase();

    for (const token of queryTokens) {
      if (entry.tags.some((tag) => tag.includes(token))) score += 3;
      if (entry.domain === token) score += 2;
      if (contentLower.includes(token)) score += 1;
    }

    if (preferredDomain && entry.domain === preferredDomain && score > 0) {
      score += 2;
    }

    // Break ties with priority and confidence
    const weightedScore = score + entry.priority * 0.001 + entry.confidence * 0.01;
    if (score >= minScore && weightedScore > bestScore) {
      bestScore = weightedScore;
      bestEntry = entry;
    }
  }

  if (bestEntry) {
    return buildResult(bestEntry, "keyword_tag_match", Number(bestScore.toFixed(3)));
  }

  // Tier 3: Domain default fallback
  if (preferredDomain && store.domainDefaults[preferredDomain]) {
    const defaultId = store.domainDefaults[preferredDomain];
    const domainEntry = store.entries.get(defaultId);
    if (domainEntry) {
      return buildResult(domainEntry, "domain_default_fallback", 0.5);
    }
  }

  // Tier 4: Global fallback
  return buildResult(DEFAULT_FALLBACK_ENTRY, "global_fallback", 0);
}

function buildResult(entry, matchTier, score) {
  return {
    id: entry.id,
    domain: entry.domain,
    tags: entry.tags,
    confidence: entry.confidence,
    matchTier,
    score,
    content: entry.content,
    spokenContent: formatForSpeech(entry.content),
    updatedAt: entry.updatedAt
  };
}

/**
 * Ready-to-use default instance for direct imports.
 */
export const defaultKnowledgeStore = createCoreKnowledgeStore();
 