export class AudioPreprocessor {
  constructor(config = {}) {
    this.targetSampleRate = config.sampleRate || 22050;
    this.noiseGateThreshold = config.noiseGateThreshold ?? 0.012;
  }

  async decodeAudioSource(source, audioCtx = null) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = audioCtx || new Ctx();

    let arrayBuffer;
    if (source instanceof ArrayBuffer) {
      arrayBuffer = source;
    } else if (source && typeof source.arrayBuffer === "function") {
      arrayBuffer = await source.arrayBuffer();
    } else if (typeof source === "string") {
      const res = await fetch(source);
      if (!res.ok) {
        throw new Error(`Failed to fetch audio sample (${res.status}): ${source}`);
      }
      arrayBuffer = await res.arrayBuffer();
    } else {
      throw new Error("Unsupported audio source for AudioPreprocessor.");
    }

    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const mono = this.mixToMono(decoded);
    const resampled = await this.resampleLinear(mono, decoded.sampleRate, this.targetSampleRate);
    return this.cleanSignal(resampled);
  }

  mixToMono(audioBuffer) {
    const channels = audioBuffer.numberOfChannels;
    const length = audioBuffer.length;
    const mono = new Float32Array(length);

    for (let ch = 0; ch < channels; ch++) {
      const data = audioBuffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        mono[i] += data[i] / channels;
      }
    }
    return mono;
  }

  async resampleLinear(samples, fromRate, toRate) {
    if (fromRate === toRate) return samples;
    const ratio = fromRate / toRate;
    const newLength = Math.max(1, Math.round(samples.length / ratio));
    const output = new Float32Array(newLength);

    for (let i = 0; i < newLength; i++) {
      const pos = i * ratio;
      const idx0 = Math.floor(pos);
      const idx1 = Math.min(samples.length - 1, idx0 + 1);
      const frac = pos - idx0;
      output[i] = samples[idx0] * (1 - frac) + samples[idx1] * frac;
    }
    return output;
  }

  cleanSignal(samples) {
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
      const abs = Math.abs(samples[i]);
      if (abs > peak) peak = abs;
    }

    const gain = peak > 0 ? 0.92 / peak : 1;
    const gated = new Float32Array(samples.length);

    for (let i = 0; i < samples.length; i++) {
      const val = samples[i] * gain;
      gated[i] = Math.abs(val) < this.noiseGateThreshold ? 0 : val;
    }
    return gated;
  }
}
