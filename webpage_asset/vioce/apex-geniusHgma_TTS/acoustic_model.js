export class AcousticModel {
  constructor(config = {}) {
    this.config = config;
  }

  textToAcousticPlan(text, voiceId = "Apex", speakerRecord = null) {
    const cleanText = String(text || "").trim();
    const voiceCfg = this.config.voices?.[voiceId] || this.config.voices?.Apex || {
      basePitchHz: 196,
      pitchVariance: 0.16,
      speakingRate: 1.06,
      prosody: { questionLiftHz: 26, emphasisBoost: 1.18, pauseMs: 65 }
    };

    const emb = speakerRecord?.embedding || [];
    const embShift = emb.length
      ? (emb.reduce((acc, v, idx) => acc + v * (idx % 2 === 0 ? 1 : -0.5), 0) / emb.length) * 14
      : 0;

    const isQuestion = cleanText.endsWith("?");
    const words = cleanText.split(/\s+/).filter(Boolean);
    const stepSec = Math.max(0.08, 0.145 / (voiceCfg.speakingRate || 1));

    const events = [];
    let cursorSec = 0;

    words.forEach((word, wIdx) => {
      const isUpper = word.length > 1 && word === word.toUpperCase();
      const syllableCount = Math.max(1, Math.min(4, Math.ceil(word.replace(/[^a-zA-Z]/g, "").length / 3)));

      for (let s = 0; s < syllableCount; s++) {
        const progress = words.length > 1 ? wIdx / (words.length - 1) : 0;
        const contourWave = Math.sin((wIdx + s * 0.4) * 0.9) * voiceCfg.basePitchHz * (voiceCfg.pitchVariance || 0.15);
        const questionLift = isQuestion && progress > 0.65 ? (voiceCfg.prosody?.questionLiftHz || 24) * progress : 0;
        const pitchHz = Math.max(
          75,
          Number((voiceCfg.basePitchHz + embShift + contourWave + questionLift).toFixed(2))
        );

        const gainScale = isUpper || s === 0 ? (voiceCfg.prosody?.emphasisBoost || 1.15) : 1.0;

        events.push({
          word,
          syllableIndex: s,
          startSec: Number(cursorSec.toFixed(4)),
          durationSec: Number((stepSec * 0.86).toFixed(4)),
          pitchHz,
          gainScale: Number(gainScale.toFixed(3)),
          cutoffHz: Number((voiceCfg.cutoffHz * (0.92 + (s % 3) * 0.08)).toFixed(1))
        });

        cursorSec += stepSec;
      }

      const pauseSec = ((voiceCfg.prosody?.pauseMs ?? 65) / 1000) * (/[,.!?;:]$/.test(word) ? 1.8 : 0.45);
      cursorSec += pauseSec;
    });

    return {
      voiceId,
      text: cleanText,
      totalDurationSec: Number(cursorSec.toFixed(4)),
      events
    };
  }
}
