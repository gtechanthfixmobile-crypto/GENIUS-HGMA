/**
 * language_transcription.js
 * GENIUS HGMA Transcription, Confidence Filtering, Retry Queue & Prosody Formatter.
 */

const LANGUAGE_PATTERNS = [
  { code: "ig", label: "Igbo", regex: /[ịọụṅỊỌỤṄ]/ },
  { code: "yo", label: "Yoruba", regex: /[ẹọṣẸỌṢ]/ },
  { code: "ha", label: "Hausa", regex: /[ɓɗƙƴƁƊƘƳ]/ },
  { code: "pcm", label: "Nigerian Pidgin", regex: /\b(dey|wetin|no be|abeg|wahala|una|sabi)\b/i }
];

export function detectLanguage(text = "") {
  const sample = String(text || "").trim();
  if (!sample) return { code: "unknown", label: "Unknown", confidence: 0 };

  for (const entry of LANGUAGE_PATTERNS) {
    if (entry.regex.test(sample)) {
      return { code: entry.code, label: entry.label, confidence: 0.85 };
    }
  }

  return { code: "en", label: "English", confidence: 0.9 };
}

export function filterHallucinations(segments = [], minConfidence = 0.65) {
  const list = Array.isArray(segments) ? segments : [];
  const accepted = [];
  const dropped = [];

  for (const seg of list) {
    const text = String(seg?.text || "").trim();
    const confidence = Number(seg?.confidence ?? 1);
    const isRepeatedLoop = /\b(\w+)(\s+\1){3,}\b/i.test(text);

    if (!text || confidence < minConfidence || isRepeatedLoop) {
      dropped.push({ ...seg, reason: isRepeatedLoop ? "repetition_loop" : "low_confidence" });
    } else {
      accepted.push({ ...seg, text });
    }
  }

  return {
    transcript: accepted.map((s) => s.text).join(" ").trim(),
    accepted,
    dropped
  };
}

export function inferEmotionAndTone(text = "") {
  const t = String(text || "").trim();
  if (!t) return { emotion: "neutral", pitchHint: "mid", pace: "steady" };
  if (/\?$/.test(t)) return { emotion: "curious", pitchHint: "rising", pace: "measured" };
  if (/!+$/.test(t) || /\b(urgent|warning|alert|critical)\b/i.test(t)) {
    return { emotion: "emphatic", pitchHint: "high-to-mid", pace: "brisk" };
  }
  if (/\b(sorry|unfortunately|failed|error)\b/i.test(t)) {
    return { emotion: "empathetic", pitchHint: "low-to-mid", pace: "slower" };
  }
  return { emotion: "conversational", pitchHint: "varied", pace: "natural" };
}

/**
 * Formats AI output or translated queries for smooth, human-like diction
 * without stripping meaning or leaving markdown symbols for TTS to read aloud.
 */
export function formatForVoiceEngine(rawText = "", options = {}) {
  const preserveEmphasis = options.preserveEmphasis !== false;
  let text = String(rawText || "");

  // Remove fenced code blocks, inline backticks, and markdown emphasis markers
  text = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, preserveEmphasis ? "$1" : "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();

  // Normalize punctuation for natural breath pauses and clause inflection
  text = text
    .replace(/\s*([,;:])\s*/g, "$1 ")
    .replace(/([.!?])\s*/g, "$1 ")
    .replace(/\.{3,}/g, "… ")
    .trim();

  const prosody = inferEmotionAndTone(text);
  const language = detectLanguage(text);

  return {
    spokenText: text,
    language,
    prosody
  };
}

export async function transcribeWithRetry(transcribeFn, input, options = {}) {
  const maxRetries = Number(options.maxRetries ?? 3);
  const baseDelayMs = Number(options.baseDelayMs ?? 400);
  const minConfidence = Number(options.minConfidence ?? 0.65);

  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const rawResult = await transcribeFn(input, attempt);
      const segments = Array.isArray(rawResult?.segments)
        ? rawResult.segments
        : [{ text: rawResult?.text || "", confidence: rawResult?.confidence ?? 0.9 }];

      const filtered = filterHallucinations(segments, minConfidence);
      const formatted = formatForVoiceEngine(filtered.transcript, options);

      return {
        ok: true,
        attempts: attempt + 1,
        language: rawResult?.language || formatted.language.code,
        transcript: filtered.transcript,
        spokenText: formatted.spokenText,
        prosody: formatted.prosody,
        droppedSegments: filtered.dropped
      };
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        const backoff = baseDelayMs * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, backoff));
      }
    }
  }

  return {
    ok: false,
    attempts: maxRetries + 1,
    error: lastError?.message || "Transcription failed after retries."
  };
}
 