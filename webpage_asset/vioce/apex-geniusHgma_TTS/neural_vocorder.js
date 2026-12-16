export class NeuralVocoder {
  constructor(config = {}) {
    this.config = config;
    this.audioCtx = null;
    this.activeNodes = [];
  }

  ensureContext() {
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  stop() {
    for (const node of this.activeNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
  }

  synthesize(plan) {
    this.stop();
    if (!plan || !Array.isArray(plan.events) || plan.events.length === 0) {
      return { scheduledEvents: 0, durationSec: 0 };
    }

    const voiceCfg = this.config.voices?.[plan.voiceId] || this.config.voices?.Apex || {
      waveform: "sawtooth",
      filterType: "bandpass",
      cutoffHz: 1520,
      q: 4.2,
      adsr: { attack: 0.012, decay: 0.055, sustain: 0.48, release: 0.095 }
    };

    const ctx = this.ensureContext();
    const baseTime = ctx.currentTime + 0.03;
    const adsr = voiceCfg.adsr || { attack: 0.015, decay: 0.06, sustain: 0.5, release: 0.1 };

    for (const ev of plan.events) {
      const t0 = baseTime + ev.startSec;
      const dur = Math.max(0.03, ev.durationSec);
      const t1 = t0 + dur;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = voiceCfg.waveform || "sawtooth";
      osc.frequency.setValueAtTime(ev.pitchHz, t0);

      filter.type = voiceCfg.filterType || "bandpass";
      filter.frequency.setValueAtTime(ev.cutoffHz || voiceCfg.cutoffHz || 1400, t0);
      filter.Q.setValueAtTime(voiceCfg.q || 3.0, t0);

      const peakGain = Math.min(0.3, 0.18 * (ev.gainScale || 1));
      const sustainGain = Math.max(0.01, peakGain * (adsr.sustain ?? 0.5));
      const attackEnd = Math.min(t0 + Math.max(0.005, adsr.attack || 0.015), t0 + dur * 0.4);
      const decayEnd = Math.min(attackEnd + Math.max(0.01, adsr.decay || 0.05), t1 - 0.01);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peakGain, attackEnd);
      if (decayEnd > attackEnd) {
        gain.gain.linearRampToValueAtTime(sustainGain, decayEnd);
      }
      gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(decayEnd + 0.01, t1 + (adsr.release || 0.08) * 0.3));

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t0);
      osc.stop(t1 + (adsr.release || 0.08) + 0.02);
      this.activeNodes.push(osc);
    }

    return {
      scheduledEvents: plan.events.length,
      durationSec: plan.totalDurationSec
    };
  }
}
