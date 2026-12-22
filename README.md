# GENIUS HGMA

**GENIUS HGMA** is a modular AI, mathematics, voice, and memory platform built for fast, reliable, offline-capable assistance with client-side security and real-time Firebase synchronization.

- **Repository:** `github.com/gtechanthfixmobile-crypto/GENIUS-HGMA`
- **Architecture:** Modular ES Modules (`import`/`export`), Cloudflare Functions backend, Firebase Realtime Database sync, and Web Crypto API security.

---

## Key Features

- **Core Math Logic Engine (`Memory/Maths_logic/`):** Pure ES modules with strict input validation and edge-case handling (`vector.js`, `matrix.js`, `trigonometry.js`, `algebra.js`, `calculus.js`, `statistics.js`, and barrel entry `index.js`).
- **Prosody-Aware Language & Voice (`Memory/English/`, `webpage_asset/vioce/`):** Markdown stripping, punctuation normalization, confidence/hallucination filtering, and ElevenLabs/TTS voice configuration for smooth, natural speech.
- **Zero-Knowledge Security & Encrypted Memory (`Memory/Remembrance/`, `developer/`):** Client-side SHA-256 salted password hashing, enforced electronic terms consent (`hgma_terms_consent_v1`), AES-GCM encrypted prompt histories, automated TTL session purge, and offline sync queuing.
- **Environmental Context (`External_Ai_Brian_logic/Weather/`):** GPS/cached location resolution and live weather telemetry translated into natural-language AI insights.
- **Domain Knowledge & Offline Packs (`data/`, `Memory/developer/`):** Subject JSON branches (`branch_01` through `branch_13`) paired with entitlement-gated offline pack downloading and SHA-256 verification.

---

## Repository Structure

```text
GENIUS-HGMA/
├── External_Ai_Brian_logic/
│   └── Weather/
│       ├── index.js
│       ├── location.js
│       ├── providers.js
│       └── weather.js
├── HOW-TO-REGISTER/
│   ├── auth.html
│   ├── readme01.md
│   └── text
├── Memory/
│   ├── English/
│   │   ├── accuracy.js
│   │   ├── accuracy.json
│   │   └── language_transcription.js
│   ├── Maths_logic/
│   │   ├── algebra.js
│   │   ├── calculus.js
│   │   ├── index.js
│   │   ├── matrix.js
│   │   ├── statistics.js
│   │   ├── trigonometry.js
│   │   └── vector.js
│   ├── Remembrance/
│   │   ├── geniusHgma_register.html
│   │   └── remember.js
│   ├── core-knowlege/
│   │   └── core-knowlege.js
│   └── developer/
│       ├── developer_register.js
│       └── downloader_file.js
├── assets/
│   ├── Apps_store/
│   │   └── apps.md
│   ├── GENIUS-HGMA-preAssest/
│   │   ├── audiobook/
│   │   │   ├── audio.md
│   │   │   ├── ocean_fall_gostyle.aac
│   │   │   └── vioce_generator_test_sample.aac
│   │   └── gallery/
│   │       ├── 1797005668426.jpg
│   │       └── image.md
│   ├── audiobooks/
│   │   └── audio.md
│   ├── gallery_store/
│   │   └── image.md
│   └── video-gallery/
│       └── videos.md
├── data/
│   ├── branch_01_core_ai_systems.json
│   ├── branch_02_robotics_mechatronics.json
│   ├── branch_03_electronics_circuits.json
│   ├── branch_04_software_engineering.json
│   ├── branch_05_physics_mechanics.json
│   ├── branch_06_chemistry_materials.json
│   ├── branch_07_biology_life_sciences.json
│   ├── branch_08_mathematics_logic.json
│   ├── branch_09_computer_science_algorithms.json
│   ├── branch_10_robotics_mechatronics.json
│   ├── branch_11_computer_networks_cloud.json
│   ├── branch_12_cybersecurity_cryptography.json
│   ├── branch_13_databases_storage.json
│   └── downloader_file.js
├── developer/
│   ├── API-KEYS/
│   │   └── api-keys.html
│   ├── Developer_Entrey/
│   │   ├── developer_siginin.html
│   │   ├── developer_siginup.html
│   │   └── terms & conditions.html
│   ├── GENIUSHGMAAI/ (GENIUSHGMA_AI/)
│   │   ├── explore.html
│   │   ├── genius-hgma-ai-lab.html
│   │   ├── navigator.js
│   │   ├── profile.html
│   │   ├── response_analystic.js
│   │   ├── search_github_floor_allFiles.js
│   │   ├── state.js
│   │   └── style.css
│   └── Subscription/
│       └── billing_subscription.html
├── functions/
│   └── api/
│       └── firebase-synch.js
├── webpage_asset/
│   ├── External_voice/elevenLabVoice/
│   │   └── adam_voice_config.js
│   ├── vioce/
│   │   ├── apex-geniusHgma_TTS/
│   │   │   ├── Audio_preprocessor.js
│   │   │   ├── acoustic_model.js
│   │   │   ├── apex.js
│   │   │   ├── data_loaders.js
│   │   │   ├── inference_engine.js
│   │   │   ├── neural_vocoder.js
│   │   │   ├── speaker_encoder.js
│   │   │   └── vioce_config.json
│   │   └── genius-geniusHgma_TTS/
│   │       └── genius-voice.js
│   ├── documentation.html
│   └── readme.md
├── LICENSE
├── README.md
└── index.html
