export class DataLoader {
  constructor(config = {}) {
    this.frameSize = config.frameSize || 512;
    this.hopSize = config.hopSize || 256;
    this.hannWindow = this.createHannWindow(this.frameSize);
  }

  createHannWindow(size) {
    const win = new Float32Array(size);
    for (let i = 0; i < size; i++) {
      win[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
    }
    return win;
  }

  createFrames(samples) {
    const frames = [];
    if (!samples || samples.length < this.frameSize) {
      return frames;
    }

    for (let start = 0; start + this.frameSize <= samples.length; start += this.hopSize) {
      const rawFrame = new Float32Array(this.frameSize);
      let sumSq = 0;
      let zcrCount = 0;

      for (let i = 0; i < this.frameSize; i++) {
        const windowed = samples[start + i] * this.hannWindow[i];
        rawFrame[i] = windowed;
        sumSq += windowed * windowed;
        if (i > 0) {
          const prev = samples[start + i - 1];
          const curr = samples[start + i];
          if ((prev >= 0 && curr < 0) || (prev < 0 && curr >= 0)) {
            zcrCount++;
          }
        }
      }

      const rms = Math.sqrt(sumSq / this.frameSize);
      const zcr = zcrCount / (this.frameSize - 1);

      if (rms > 0.005) {
        frames.push({
          index: frames.length,
          samples: rawFrame,
          rms: Number(rms.toFixed(5)),
          zcr: Number(zcr.toFixed(5))
        });
      }
    }

    return frames;
  }
}
