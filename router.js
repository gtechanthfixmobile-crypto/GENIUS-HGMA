/* ==========================================================================
   GENIUS HGMA (Hive Global Mind Archive) — Branch & Navigation Router
   File: router.js
   Exposes: window.HGMARouter
   ========================================================================== */

(function (global) {
  "use strict";

  const BRANCH_STORAGE_KEY = "hgma_active_branch";
  const BRANCH_CACHE_PREFIX = "hgma_branch_cache_";

  const ROUTES = {
    home: "index.html",
    index: "index.html",
    engine: "HGME.html",
    hgme: "HGME.html",
    research: "HGME.html",
    developer: "developer.html",
    console: "developer.html"
  };

  const DOMAIN_BRANCHES = [
    { id: 1, key: "core_ai_systems", file: "data/branch_01_core_ai_systems.json", label: "01 • Core AI & Systems", keywords: ["ai", "brain", "archive", "system", "hive", "hgma", "hgme"] },
    { id: 2, key: "robotics_mechatronics", file: "data/branch_02_robotics_mechatronics.json", label: "02 • Robotics & Mechatronics", keywords: ["robot", "robotics", "mechatronics", "actuator", "servo", "kinematics", "geospatial"] },
    { id: 3, key: "electronics_circuits", file: "data/branch_03_electronics_circuits.json", label: "03 • Electronics & Circuits", keywords: ["circuit", "transistor", "mosfet", "capacitor", "resistor", "amplifier", "battery", "voltage", "motor", "multimeter"] },
    { id: 4, key: "software_engineering", file: "data/branch_04_software_engineering.json", label: "04 • Software Engineering", keywords: ["code", "html", "css", "javascript", "python", "api", "frontend", "backend", "architecture"] },
    { id: 5, key: "physics_mechanics", file: "data/branch_05_physics_mechanics.json", label: "05 • Physics & Mechanics", keywords: ["physics", "force", "velocity", "momentum", "wave", "optics", "mechanics", "thermodynamics"] },
    { id: 6, key: "chemistry_materials", file: "data/branch_06_chemistry_materials.json", label: "06 • Chemistry & Materials", keywords: ["chemistry", "chemical", "molecule", "reaction", "polymer", "pvc", "alloy", "material"] },
    { id: 7, key: "biology_life_sciences", file: "data/branch_07_biology_life_sciences.json", label: "07 • Biology & Life Sciences", keywords: ["biology", "cell", "genetics", "ecology", "organism", "biotech", "anatomy"] },
    { id: 8, key: "mathematics_logic", file: "data/branch_08_mathematics_logic.json", label: "08 • Mathematics & Logic", keywords: ["math", "mathematics", "algebra", "calculus", "logic", "puzzle", "probability", "matrix"] },
    { id: 9, key: "cloud_edge_workers", file: "data/branch_09_cloud_edge_workers.json", label: "09 • Cloud & Edge Workers", keywords: ["cloudflare", "worker", "edge", "deploy", "netlify", "vercel", "pages", "hosting"] },
    { id: 10, key: "databases_storage", file: "data/branch_10_databases_storage.json", label: "10 • Databases & Storage", keywords: ["database", "firebase", "firestore", "supabase", "storage", "quota", "json", "cache"] },
    { id: 11, key: "security_zero_trust", file: "data/branch_11_security_zero_trust.json", label: "11 • Security & Zero-Trust", keywords: ["security", "zero-trust", "auth", "token", "encryption", "permission", "guard"] },
    { id: 12, key: "voice_audio_synthesis", file: "data/branch_12_voice_audio_synthesis.json", label: "12 • Voice & Audio Synthesis", keywords: ["voice", "audio", "speech", "adam", "eva", "junior", "microphone", "tts", "stt"] },
    { id: 13, key: "computer_vision_ocr", file: "data/branch_13_computer_vision_ocr.json", label: "13 • Computer Vision & OCR", keywords: ["vision", "ocr", "image", "camera", "scan", "logo", "pixel"] },
    { id: 14, key: "data_structures_algorithms", file: "data/branch_14_data_structures_algorithms.json", label: "14 • Data Structures & Algorithms", keywords: ["algorithm", "graph", "tree", "queue", "pub-sub", "bus", "sorting", "complexity"] },
    { id: 15, key: "economics_strategy", file: "data/branch_15_economics_strategy.json", label: "15 • Economics & Strategy", keywords: ["economics", "market", "supply", "demand", "strategy", "cost", "pricing"] },
    { id: 16, key: "marketing_growth", file: "data/branch_16_marketing_growth.json", label: "16 • Marketing & Growth", keywords: ["marketing", "brand", "growth", "audience", "launch", "campaign", "seo"] },
    { id: 17, key: "language_linguistics", file: "data/branch_17_language_linguistics.json", label: "17 • Language & Linguistics", keywords: ["language", "grammar", "translation", "igbo", "english", "text", "semantics"] },
    { id: 18, key: "history_archive", file: "data/branch_18_history_archive.json", label: "18 • History & Archive", keywords: ["history", "archive", "record", "timeline", "heritage", "document"] },
    { id: 19, key: "space_geospatial", file: "data/branch_19_space_geospatial.json", label: "19 • Space & Geospatial", keywords: ["space", "orbit", "gps", "map", "geospatial", "satellite", "terrain"] },
    { id: 20, key: "energy_power_systems", file: "data/branch_20_energy_power_systems.json", label: "20 • Energy & Power Systems", keywords: ["energy", "power", "solar", "battery", "inverter", "regulator", "watt"] },
    { id: 21, key: "embedded_microcontrollers", file: "data/branch_21_embedded_microcontrollers.json", label: "21 • Embedded & Microcontrollers", keywords: ["microcontroller", "arduino", "esp32", "sensor", "pin", "firmware", "pwm"] },
    { id: 22, key: "ui_ux_design_systems", file: "data/branch_22_ui_ux_design_systems.json", label: "22 • UI/UX & Design Systems", keywords: ["ui", "ux", "theme", "color", "layout", "responsive", "obsidian", "teal", "ochre"] },
    { id: 23, key: "general_hive_index", file: "data/branch_23_general_hive_index.json", label: "23 • General Hive Index", keywords: ["general", "summary", "overview", "index", "guide", "help"] }
  ];

  let activeBranch = loadSavedBranch();

  function loadSavedBranch() {
    try {
      const saved = JSON.parse(localStorage.getItem(BRANCH_STORAGE_KEY) || "null");
      if (saved && saved.id) {
        return DOMAIN_BRANCHES.find((b) => b.id === saved.id) || DOMAIN_BRANCHES[0];
      }
    } catch (_) {}
    return DOMAIN_BRANCHES[0];
  }

  function setBranch(idOrKey, labelOverride) {
    const found =
      DOMAIN_BRANCHES.find((b) => b.id === Number(idOrKey) || b.key === idOrKey) ||
      DOMAIN_BRANCHES.find((b) => b.label === labelOverride) ||
      DOMAIN_BRANCHES[0];

    activeBranch = found;
    try {
      localStorage.setItem(BRANCH_STORAGE_KEY, JSON.stringify(activeBranch));
    } catch (_) {}

    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("router:branch_changed", { branch: activeBranch }, { queueWhenOffline: false });
    }

    return activeBranch;
  }

  function getActiveBranch() {
    return activeBranch;
  }

  function getAllBranches() {
    return DOMAIN_BRANCHES.slice();
  }

  function resolveBranchForPrompt(promptText) {
    if (!promptText || typeof promptText !== "string") {
      return activeBranch;
    }
    const normalized = promptText.toLowerCase();
    let bestBranch = activeBranch;
    let highestScore = 0;

    for (const branch of DOMAIN_BRANCHES) {
      let score = 0;
      for (const kw of branch.keywords) {
        if (normalized.includes(kw)) {
          score += 1;
        }
      }
      if (score > highestScore) {
        highestScore = score;
        bestBranch = branch;
      }
    }

    return bestBranch;
  }

  async function loadBranchData(branchId) {
    const target = DOMAIN_BRANCHES.find((b) => b.id === Number(branchId)) || activeBranch;
    const cacheKey = `${BRANCH_CACHE_PREFIX}${target.id}`;

    if (global.navigator && global.navigator.onLine && typeof global.fetch === "function") {
      try {
        const res = await global.fetch(target.file, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          try {
            localStorage.setItem(cacheKey, JSON.stringify(json));
          } catch (_) {}
          return { branch: target, data: json, source: "network" };
        }
      } catch (_) {
        // Fall back to local cache below
      }
    }

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        return { branch: target, data: JSON.parse(cached), source: "cache" };
      }
    } catch (_) {}

    return {
      branch: target,
      data: { branchId: target.id, key: target.key, label: target.label, entries: [] },
      source: "fallback"
    };
  }

  function navigateTo(routeKeyOrPath) {
    const destination = ROUTES[String(routeKeyOrPath || "").toLowerCase()] || routeKeyOrPath;
    if (!destination) return;

    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("router:navigate", { destination }, { queueWhenOffline: false });
    }

    if (global.location) {
      global.location.href = destination;
    }
  }

  global.HGMARouter = {
    navigateTo,
    setBranch,
    getActiveBranch,
    getAllBranches,
    resolveBranchForPrompt,
    loadBranchData
  };
})(window);
