import { AudioPreprocessor } from "./audio_preprocessor.js";
import { DataLoader } from "./data_loader.js";
import { SpeakerEncoder } from "./speaker_encoder.js";
import { AcousticModel } from "./acoustic_model.js";
import { NeuralVocoder } from "./neural_vocoder.js";

export class InferenceEngine {
  constructor(config) {
    if (!config) {
      throw new Error("InferenceEngine requires a voice configuration object.");
    }
    this.config = config;
    this.preprocessor = new AudioPreprocessor(config);
    this.dataLoader = new DataLoader(config);
    this.speakerEncoder = new SpeakerEncoder(config);
    this.acousticModel = new AcousticModel(config);
    this.vocoder = new NeuralVocoder(config);
    this.activeVoice = config.activeVoice || "Apex";
  }

  setVoice(voiceId) {
    if (!this.config.voices || !this.config.voices[voiceId]) {
      throw new Error(`Unknown voice profile: ${voiceId}`);
    }
    this.activeVoice = voiceId;
    return this.activeVoice;
  }

  async enrollVoiceSample(voiceId = this.activeVoice, audioSource = null) {
    const profile = this.config.voices?.[voiceId] || {};
    const sourceToUse = audioSource || profile.samplePath || this.config.samplePath;

    let frames = [];
    if (sourceToUse) {
      const cleanedSamples = await this.preprocessor.decodeAudioSource(
        sourceToUse,
        this.vocoder.ensureContext()
      );
      frames = this.dataLoader.createFrames(cleanedSamples);
    }

    return this.speakerEncoder.extractEmbedding(voiceId, frames, profile);
  }

  speak(text, voiceId = this.activeVoice) {
    const targetVoice = voiceId || this.activeVoice;
    let speakerRecord = this.speakerEncoder.getEmbedding(targetVoice);

    if (!speakerRecord) {
      const profile = this.config.voices?.[targetVoice] || {};
      speakerRecord = this.speakerEncoder.extractEmbedding(targetVoice, [], profile);
    }

    const plan = this.acousticModel.textToAcousticPlan(text, targetVoice, speakerRecord);
    const synthMeta = this.vocoder.synthesize(plan);

    return {
      voiceId: targetVoice,
      embeddingId: speakerRecord.voiceId,
      plan,
      synthMeta
    };
  }

  stop() {
    this.vocoder.stop();
  }
}
