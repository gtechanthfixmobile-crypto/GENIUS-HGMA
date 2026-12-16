export class SpeakerEncoder {
  constructor(config = {}) {
    this.embeddingDim = config.embeddingDim || 32;
    this.registry = {};
  }

  extractEmbedding(voiceId, frames, voiceProfile = {}) {
    const vector = new Array(this.embeddingDim).fill(0);
    const baseHz = voiceProfile.basePitchHz || 196;

    if (!frames || frames.length === 0) {
      for (let d = 0; d < this.embeddingDim; d++) {
        vector[d] = Number((Math.sin((d + 1) * (baseHz / 100)) * 0.5).toFixed(6));
      }
    } else {
      let meanRms = 0;
      let meanZcr = 0;
      for (const f of frames) {
        meanRms += f.rms;
        meanZcr += f.zcr;
      }
      meanRms /= frames.length;
      meanZcr /= frames.length;

      for (let d = 0; d < this.embeddingDim; d++) {
        const frame = frames[d % frames.length];
        const harmonic = Math.sin((d + 1) * meanZcr * Math.PI * 4);
        const energyWeight = frame.rms + meanRms * 0.5;
        const pitchFactor = baseHz / 200;
        vector[d] = Number(((harmonic * 0.6 + energyWeight * 0.4) * pitchFactor).toFixed(6));
      }
    }

    const record = {
      voiceId,
      createdAt: new Date().toISOString(),
      frameCount: frames ? frames.length : 0,
      embedding: vector
    };

    this.registry[voiceId] = record;
    return record;
  }

  getEmbedding(voiceId) {
    return this.registry[voiceId] || null;
  }

  exportRegistry() {
    return JSON.stringify(this.registry, null, 2);
  }

  importRegistry(jsonOrObj) {
    const parsed = typeof jsonOrObj === "string" ? JSON.parse(jsonOrObj) : jsonOrObj;
    if (parsed && typeof parsed === "object") {
      this.registry = { ...this.registry, ...parsed };
    }
    return this.registry;
  }
}
