/**
 * accuracy.js
 * GENIUS HGMA Dynamic Accuracy, Confidence & Prosody-Readiness Tracker.
 */

const DEFAULT_THRESHOLDS = {
  minConfidence: 0.72,
  degradationWindowSize: 10,
  degradationAlertRate: 0.35,
  maxLatencyMs: 4500
};

export function createAccuracyStore(initialData = null) {
  const base = initialData && typeof initialData === "object" ? initialData : {};
  return {
    schemaVersion: base.schemaVersion || "2.0.0",
    platform: base.platform || "GENIUS HGMA",
    updatedAt: new Date().toISOString(),
    thresholds: { ...DEFAULT_THRESHOLDS, ...(base.thresholds || {}) },
    voiceProfileDefaults: {
      engine: "hgma-prosody-v1",
      stripMarkdown: true,
      normalizePunctuation: true,
      emotionAwarePacing: true,
      ...(base.voiceProfileDefaults || {})
    },
    sessions: { ...(base.sessions || {}) },
    records: Array.isArray(base.records) ? [...base.records] : []
  };
}

function clamp01(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(1, num));
}

export function evaluateVoiceReadiness(text = "") {
  const clean = String(text || "").trim();
  if (!clean) {
    return { ready: false, score: 0, issues: ["empty_text"] };
  }

  const issues = [];
  let score = 1.0;

  if (/```|`|[*_~#]{2,}/.test(clean)) {
    issues.push("markdown_artifacts");
    score -= 0.25;
  }
  if (/https?:\/\/\S+/.test(clean)) {
    issues.push("raw_urls");
    score -= 0.15;
  }
  if (clean.length > 900) {
    issues.push("long_monologue");
    score -= 0.15;
  }
  if (!/[.!?…]["')\]]?$/.test(clean)) {
    issues.push("abrupt_ending");
    score -= 0.1;
  }

  score = clamp01(score);
  return {
    ready: score >= 0.7 && !issues.includes("empty_text"),
    score: Number(score.toFixed(2)),
    issues
  };
}

export function recordAccuracyEvent(store, event = {}) {
  const nowIso = new Date().toISOString();
  const sessionId = String(event.sessionId || "default_session").trim();
  const promptId = String(event.promptId || `p_${Date.now()}`).trim();
  const confidence = clamp01(event.confidence ?? 0.5);
  const latencyMs = Math.max(0, Number(event.latencyMs ?? 0) || 0);
  const errorType = event.errorType ? String(event.errorType).trim() : null;
  const feedback =
    event.feedback === "up" || event.feedback === "down" ? event.feedback : null;
  const emotion = String(event.emotion || "neutral").trim().toLowerCase();
  const voiceCheck = evaluateVoiceReadiness(event.outputText || "");

  const thresholds = { ...DEFAULT_THRESHOLDS, ...(store.thresholds || {}) };
  const passed =
    !errorType &&
    confidence >= thresholds.minConfidence &&
    feedback !== "down";

  const record = {
    id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sessionId,
    promptId,
    timestamp: nowIso,
    confidence: Number(confidence.toFixed(3)),
    latencyMs,
    errorType,
    feedback,
    emotion,
    passed,
    voiceReadiness: voiceCheck
  };

  store.records.push(record);
  store.updatedAt = nowIso;

  const prevSession = store.sessions[sessionId] || {
    sessionId,
    totalEvents: 0,
    passedEvents: 0,
    confidenceSum: 0,
    latencySum: 0,
    feedbackUp: 0,
    feedbackDown: 0,
    lastEmotion: "neutral",
    degraded: false,
    updatedAt: nowIso
  };

  const totalEvents = prevSession.totalEvents + 1;
  const passedEvents = prevSession.passedEvents + (passed ? 1 : 0);
  const confidenceSum = prevSession.confidenceSum + confidence;
  const latencySum = prevSession.latencySum + latencyMs;
  const feedbackUp = prevSession.feedbackUp + (feedback === "up" ? 1 : 0);
  const feedbackDown = prevSession.feedbackDown + (feedback === "down" ? 1 : 0);

  const degradation = detectModelDegradation(store, sessionId);

  store.sessions[sessionId] = {
    ...prevSession,
    totalEvents,
    passedEvents,
    averageConfidence: Number((confidenceSum / totalEvents).toFixed(3)),
    averageLatencyMs: Math.round(latencySum / totalEvents),
    feedbackUp,
    feedbackDown,
    lastEmotion: emotion,
    degraded: degradation.degraded,
    degradationReason: degradation.reason,
    updatedAt: nowIso
  };

  return { record, session: store.sessions[sessionId], degradation };
}

export function detectModelDegradation(store, sessionId = null) {
  const thresholds = { ...DEFAULT_THRESHOLDS, ...(store.thresholds || {}) };
  const windowSize = thresholds.degradationWindowSize;

  const pool = sessionId
    ? store.records.filter((r) => r.sessionId === sessionId)
    : store.records;

  const slice = pool.slice(-windowSize);
  if (slice.length < 3) {
    return { degraded: false, failureRate: 0, reason: null };
  }

  const failures = slice.filter((r) => !r.passed).length;
  const failureRate = failures / slice.length;
  const avgLatency =
    slice.reduce((acc, r) => acc + (r.latencyMs || 0), 0) / slice.length;

  if (failureRate >= thresholds.degradationAlertRate) {
    return {
      degraded: true,
      failureRate: Number(failureRate.toFixed(3)),
      reason: `High failure/low-confidence rate (${Math.round(failureRate * 100)}% over last ${slice.length} turns).`
    };
  }

  if (avgLatency > thresholds.maxLatencyMs * 1.5) {
    return {
      degraded: true,
      failureRate: Number(failureRate.toFixed(3)),
      reason: `Elevated latency (${Math.round(avgLatency)}ms average).`
    };
  }

  return {
    degraded: false,
    failureRate: Number(failureRate.toFixed(3)),
    reason: null
  };
}
