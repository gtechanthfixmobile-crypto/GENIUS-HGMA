/**
 * apex.js
 * Dedicated Apex Voice Processor & Cross-Module Transmitter
 * Connects to Genius HGMA AI Lab, index.html, and optional pipeline modules.
 */

const APEX_DEFAULT_PROFILE = Object.freeze({
  id: "Apex",
  label: "Apex",
  basePitchHz: 196,
  pitchVariance: 0.16,
  speakingRate: 1.06,
  waveform: "sawtooth",
  filterType: "bandpass",
  cutoffHz: 1520,
  q: 4.2,
  adsr: {
    attack: 0.012,
    decay: 0.055,
    sustain: 0.48,
    release: 0.095
  },
  prosody: {
    questionLiftHz: 26,
    emphasisBoost: 1.18,
    pauseMs: 65
  },
  samplePath: "assets/GENIUS-HGMA-preAssest/audiobook/vioce_generator_test_sample.aac"
});

export class ApexVoiceProcessor {
  constructor(options = {}) {
    this.voiceId = "Apex";
    this.profile = { ...APEX_DEFAULT_PROFILE, ...(options.profile || {}) };
    this.config = options.config || null;
    this.engine = options.engine || null; // Optional InferenceEngine instance
    this.channelName = options.channelName || "hgma_voice_bus_v1";

    this.listeners = new Map();
    this.targets = new Set();
    this.audioCtx = null;
    this.activeNodes = [];
    this.stopTimer = null;
    this.isSpeaking = false;
    this.lastPayload = null;
    this.embeddingRecord = null;

    this.broadcastChannel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(this.channelName)
        : null;

    if (this.broadcastChannel) {
      this.broadcastChannel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.source === "apex.js") return;
        if (msg.type === "APEX_SPEAK" && msg.text) {
          this.speak(msg.text, msg.meta || {});
        } else if (msg.type === "APEX_STOP") {
          this.stop();
        }
      };
    }
  }

  /**
   * Register a target object/module (such as Genius AI Lab bridge or UI controller)
   * that implements receiveVoice(packet) or handleApexVoice(packet).
   */
  connectTarget(target) {
    if (!target) return this;
    this.targets.add(target);
    this._emit("target:connected", { targetCount: this.targets.size });
    return this;
  }

  disconnectTarget(target) {
    this.targets.delete(target);
    this._emit("target:disconnected", { targetCount: this.targets.size });
    return this;
  }

  on(eventName, handler) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName).add(handler);
    return () => this.off(eventName, handler);
  }

  off(eventName, handler) {
    const set = this.listeners.get(eventName);
    if (set) set.delete(handler);
  }

  _emit(eventName, detail = {}) {
    const packet = {
      voice: this.voiceId,
      event: eventName,
      timestamp: new Date().toISOString(),
      detail
    };

    const handlers = this.listeners.get(eventName);
    if (handlers) {
      for (const fn of handlers) {
        try {
          fn(packet);
        } catch (err) {
          console.error("[apex.js] Listener error:", err);
        }
      }
    }

    for (const target of this.targets) {
      try {
        if (typeof target.receiveVoice === "function") {
          target.receiveVoice(packet);
        } else if (typeof target.handleApexVoice === "function") {
          target.handleApexVoice(packet);
        }
      } catch (err) {
        console.error("[apex.js] Target dispatch error:", err);
      }
    }

    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
      window.dispatchEvent(new CustomEvent(`apex:${eventName}`, { detail: packet }));
    }

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage({
          source: "apex.js",
          type: "APEX_EVENT",
          packet
        });
      } catch {
        // Ignore channel post errors in restricted contexts
      }
    }
  }

  /**
   * Optionally loads voice_config.json to refresh Apex parameters.
   */
  async loadConfig(configUrl = "./voice_config.json") {
    try {
      const res = await fetch(configUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      this.config = json;
      if (json.voices && json.voices.Apex) {
        this.profile = { ...this.profile, ...json.voices.Apex };
      }
      if (json.samplePath && !this.profile.samplePath) {
        this.profile.samplePath = json.samplePath;
      }
      this._emit("config:loaded", { profile: this.profile });
      return this.profile;
    } catch (err) {
      this._emit("config:fallback", { reason: err.message });
      return this.profile;
    }
  }

  /**
   * Attaches an external InferenceEngine instance if available.
   */
  attachEngine(engine) {
    this.engine = engine;
    if (this.engine && typeof this.engine.setVoice === "function") {
      this.engine.setVoice(this.voiceId);
    }
    this._emit("engine:attached", { attached: Boolean(engine) });
  }

  /**
   * Enrolls a sample audio file/URL/ArrayBuffer either via InferenceEngine
   * or by computing a lightweight fingerprint fallback.
   */
  async enrollSample(audioSource = null) {
    const source = audioSource || this.profile.samplePath;
    try {
      if (this.engine && typeof this.engine.enrollVoiceSample === "function") {
        this.embeddingRecord = await this.engine.enrollVoiceSample(this.voiceId, source);
      } else {
        const seedStr = typeof source === "string" ? source : "apex_uploaded_sample";
        const vec = Array.from({ length: 16 }, (_, i) => {
          const code = seedStr.charCodeAt(i % Math.max(1, seedStr.length)) || 65;
          return Number((Math.sin((i + 1) * (code / 31)) * 0.5).toFixed(6));
        });
        this.embeddingRecord = {
          voiceId: this.voiceId,
          source: typeof source === "string" ? source : "binary_buffer",
          createdAt: new Date().toISOString(),
          embedding: vec
        };
      }
      this._emit("sample:enrolled", { record: this.embeddingRecord });
      return this.embeddingRecord;
    } catch (err) {
      this._emit("sample:error", { error: err.message });
      return null;
    }
  }

  _ensureAudioContext() {
    if (typeof window === "undefined") return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.audioCtx = new Ctx();
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  _buildPlan(text) {
    const clean = String(text || "").trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const isQuestion = clean.endsWith("?");
    const rate = this.profile.speakingRate || 1.06;
    const stepSec = Math.max(0.08, 0.142 / rate);

    const emb = this.embeddingRecord?.embedding || [];
    const embShift = emb.length
      ? (emb.reduce((sum, val, idx) => sum + val * (idx % 2 === 0 ? 1 : -0.5), 0) / emb.length) * 12
      : 0;

    let cursor = 0;
    const events = [];

    words.forEach((word, wIdx) => {
      const syllables = Math.max(1, Math.min(4, Math.ceil(word.replace(/[^a-zA-Z]/g, "").length / 3)));
      const progress = words.length > 1 ? wIdx / (words.length - 1) : 0;

      for (let s = 0; s < syllables; s++) {
        const wave = Math.sin((wIdx + s * 0.45) * 0.9) * this.profile.basePitchHz * (this.profile.pitchVariance || 0.16);
        const qLift = isQuestion && progress > 0.65 ? (this.profile.prosody?.questionLiftHz || 26) * progress : 0;
        const pitchHz = Math.max(80, Number((this.profile.basePitchHz + embShift + wave + qLift).toFixed(2)));
        const gainScale = s === 0 ? (this.profile.prosody?.emphasisBoost || 1.18) : 1.0;

        events.push({
          word,
          syllable: s,
          startSec: Number(cursor.toFixed(4)),
          durationSec: Number((stepSec * 0.85).toFixed(4)),
          pitchHz,
          gainScale: Number(gainScale.toFixed(3)),
          cutoffHz: Number((this.profile.cutoffHz * (0.94 + (s % 3) * 0.06)).toFixed(1))
        });

        cursor += stepSec;
      }

      const pauseSec = ((this.profile.prosody?.pauseMs ?? 65) / 1000) * (/[,.!?;:]$/.test(word) ? 1.7 : 0.45);
      cursor += pauseSec;
    });

    return {
      voiceId: this.voiceId,
      text: clean,
      totalDurationSec: Number(cursor.toFixed(4)),
      events
    };
  }

  _playWebAudioPlan(plan) {
    const ctx = this._ensureAudioContext();
    if (!ctx || !plan.events.length) return 0;

    const tStartBase = ctx.currentTime + 0.02;
    const adsr = this.profile.adsr || APEX_DEFAULT_PROFILE.adsr;

    for (const ev of plan.events) {
      const t0 = tStartBase + ev.startSec;
      const dur = Math.max(0.03, ev.durationSec);
      const t1 = t0 + dur;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = this.profile.waveform || "sawtooth";
      osc.frequency.setValueAtTime(ev.pitchHz, t0);

      filter.type = this.profile.filterType || "bandpass";
      filter.frequency.setValueAtTime(ev.cutoffHz || this.profile.cutoffHz, t0);
      filter.Q.setValueAtTime(this.profile.q || 4.2, t0);

      const peak = Math.min(0.28, 0.16 * (ev.gainScale || 1));
      const sustain = Math.max(0.01, peak * (adsr.sustain ?? 0.48));
      const atkEnd = Math.min(t0 + Math.max(0.005, adsr.attack), t0 + dur * 0.4);
      const decEnd = Math.min(atkEnd + Math.max(0.01, adsr.decay), t1 - 0.01);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, atkEnd);
      if (decEnd > atkEnd) {
        gain.gain.linearRampToValueAtTime(sustain, decEnd);
      }
      gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(decEnd + 0.01, t1 + (adsr.release || 0.09) * 0.3));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t0);
      osc.stop(t1 + (adsr.release || 0.09) + 0.02);
      this.activeNodes.push(osc);
    }

    return plan.totalDurationSec;
  }

  /**
   * Speaks text using Apex, transmits packet to connected targets (e.g., Genius HGMA AI Lab),
   * and returns the transmission payload.
   */
  speak(text, meta = {}) {
    const cleanText = String(text || "").trim();
    if (!cleanText) return null;

    this.stop();
    this.isSpeaking = true;

    let plan = null;
    let durationSec = 0.6;
    let engineUsed = "apex.js-dsp";

    if (this.engine && typeof this.engine.speak === "function") {
      const res = this.engine.speak(cleanText, this.voiceId);
      plan = res?.plan || this._buildPlan(cleanText);
      durationSec = res?.synthMeta?.durationSec || plan.totalDurationSec || 0.6;
      engineUsed = "inference_engine";
    } else {
      plan = this._buildPlan(cleanText);
      durationSec = this._playWebAudioPlan(plan) || 0.6;
    }

    const payload = {
      voice: this.voiceId,
      text: cleanText,
      engineUsed,
      durationSec,
      eventCount: plan.events ? plan.events.length : 0,
      profile: {
        basePitchHz: this.profile.basePitchHz,
        speakingRate: this.profile.speakingRate,
        filterType: this.profile.filterType,
        cutoffHz: this.profile.cutoffHz
      },
      meta
    };

    this.lastPayload = payload;
    this._emit("speak:start", payload);
    this._emit("transmit", payload);

    this.stopTimer = setTimeout(() => {
      this.isSpeaking = false;
      this._emit("speak:end", payload);
    }, Math.max(150, Math.ceil(durationSec * 1000) + 60));

    return payload;
  }

  /**
   * Helper to transmit text to Genius AI Lab / connected targets without re-synthesizing,
   * or to trigger speech remotely across tabs via BroadcastChannel.
   */
  transmitToLab(text, extra = {}) {
    const payload = {
      voice: this.voiceId,
      text: String(text || ""),
      destination: "Genius HGMA AI Lab",
      extra
    };
    this._emit("lab:transmit", payload);
    return payload;
  }

  remoteSpeak(text, meta = {}) {
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({
        source: "apex.js",
        type: "APEX_SPEAK",
        text: String(text || ""),
        meta
      });
    }
    return this.speak(text, meta);
  }

  stop() {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.activeNodes = [];
    if (this.engine && typeof this.engine.stop === "function") {
      try {
        this.engine.stop();
      } catch {
        // Ignore engine stop errors
      }
    }
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this._emit("speak:stopped", { lastPayload: this.lastPayload });
    }
  }
}

export const apexVoice = new ApexVoiceProcessor();

if (typeof window !== "undefined") {
  window.ApexVoiceProcessor = ApexVoiceProcessor;
  window.apexVoice = apexVoice;
}
