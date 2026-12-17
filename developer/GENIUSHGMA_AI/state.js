import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase, ref, get, set } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

export const KEYS = {
  PROFILE: "hgma_creator_profile_v1",
  PROJECTS: "hgma_creator_projects_v1",
  USAGE: "hgma_creator_usage_v1",
  CACHED_CFG: "hgma_cached_fb_cfg_v1",
  SYNC_SECRET: "hgma_fb_sync_key_v1"
};

const SYNC_ENDPOINTS = [
  "/firebase-synch",
  "/functions/firebase-synch",
  "/functions/firebase_synch",
  "../firebase-synch",
  "../../firebase-synch"
];

export const defaultProfile = {
  userId: "HGMA-" + Math.floor(100000 + Math.random() * 900000),
  developerName: "Creator Account",
  businessName: "Personal Workspace",
  email: "Not set yet",
  username: "@creator",
  webhookUrl: "",
  avatarDataUrl: "",
  settings: { publicShare: true, autoLicense: true, voiceReply: true }
};

export const defaultUsage = {
  storageUsedMb: 4.2,
  storageMaxMb: 100,
  creditsRemaining: 10000,
  creditsMax: 10000
};

export const defaultProjects = [
  {
    id: "proj-welcome",
    name: "Main Website & Chat Assistant",
    channel: "Website Assistant",
    visibility: "Public",
    license: "LIC-HGMA-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    description: "Answers visitor questions automatically by text and voice using your saved business profile.",
    storageMb: 4.2
  }
];

export const exploreTemplates = [
  {
    id: "tpl-whatsapp",
    name: "WhatsApp Customer Care Helper",
    channel: "WhatsApp Messaging",
    visibility: "Public",
    author: "GENIUS HGMA Team",
    description: "Greets customers on WhatsApp, shares business hours, and answers common questions automatically."
  },
  {
    id: "tpl-store",
    name: "Online Store & Order Guide",
    channel: "Store & Payments Helper",
    visibility: "Public",
    author: "GENIUS HGMA Team",
    description: "Helps shoppers check item availability, delivery details, and payment instructions in seconds."
  },
  {
    id: "tpl-private-ops",
    name: "Internal Team Knowledge Hub",
    channel: "Custom App",
    visibility: "Private",
    author: "Private Creator",
    description: "Private team template restricted from public cloning."
  }
];

function safeRead(key, fallback) {
  try {
    const raw = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(fallback)) return Array.isArray(raw) && raw.length ? raw : [...fallback];
    return raw && typeof raw === "object" ? { ...fallback, ...raw } : { ...fallback };
  } catch {
    return Array.isArray(fallback) ? [...fallback] : { ...fallback };
  }
}

export const store = {
  profile: safeRead(KEYS.PROFILE, defaultProfile),
  usage: safeRead(KEYS.USAGE, defaultUsage),
  projects: safeRead(KEYS.PROJECTS, defaultProjects),
  db: null,
  auth: null,
  user: null,
  syncState: { ok: false, message: "Connecting to Firebase environment..." },
  listeners: new Set(),

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  },

  emit(event = "update") {
    this.listeners.forEach((fn) => fn(this, event));
  },

  generateLicense() {
    return "LIC-HGMA-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.floor(1000 + Math.random() * 9000);
  },

  async saveAll() {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(this.profile));
    localStorage.setItem(KEYS.PROJECTS, JSON.stringify(this.projects));
    localStorage.setItem(KEYS.USAGE, JSON.stringify(this.usage));
    if (this.db && this.user?.uid) {
      try {
        await set(ref(this.db, `users/${this.user.uid}`), this.profile);
        await set(ref(this.db, `users/${this.user.uid}/projects`), this.projects);
        await set(ref(this.db, `users/${this.user.uid}/usage`), this.usage);
      } catch (err) {
        console.warn("Cloud sync warning:", err);
      }
    }
    this.emit("saved");
  },

  getSyncKey() {
    if (typeof window.__HGMA_SYNC_KEY__ === "string" && window.__HGMA_SYNC_KEY__.trim()) {
      return window.__HGMA_SYNC_KEY__.trim();
    }
    try {
      return (sessionStorage.getItem(KEYS.SYNC_SECRET) || localStorage.getItem(KEYS.SYNC_SECRET) || "").trim();
    } catch {
      return "";
    }
  },

  setSyncKey(key) {
    const clean = String(key || "").trim();
    try {
      sessionStorage.setItem(KEYS.SYNC_SECRET, clean);
      localStorage.setItem(KEYS.SYNC_SECRET, clean);
      localStorage.removeItem(KEYS.CACHED_CFG);
      delete window.__HGMA_FIREBASE_CONFIG__;
    } catch {}
  },

  normalizeConfig(payload) {
    if (!payload || typeof payload !== "object") return null;
    const src =
      (payload.config && typeof payload.config === "object" && payload.config) ||
      (payload.firebaseConfig && typeof payload.firebaseConfig === "object" && payload.firebaseConfig) ||
      payload;
    const apiKey = String(src.apiKey || payload.apiKey || "").trim();
    if (!apiKey || apiKey.length < 20 || apiKey.startsWith("YOUR_")) return null;
    return {
      apiKey,
      authDomain: String(src.authDomain || "geniushgma.firebaseapp.com").trim(),
      databaseURL: String(src.databaseURL || "https://geniushgma-default-rtdb.firebaseio.com").trim(),
      projectId: String(src.projectId || "geniushgma").trim(),
      storageBucket: String(src.storageBucket || "geniushgma.appspot.com").trim(),
      ...(src.messagingSenderId ? { messagingSenderId: String(src.messagingSenderId).trim() } : {}),
      ...(src.appId ? { appId: String(src.appId).trim() } : {})
    };
  },

  async connectFirebase() {
    const token = this.getSyncKey();
    const headers = { Accept: "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers["X-Firebase-Sync-Key"] = token;
    }

    let config = null;
    let lastErr = "Could not load Firebase config from sync service.";

    for (const endpoint of SYNC_ENDPOINTS) {
      try {
        const res = await fetch(endpoint, { method: "GET", headers, cache: "no-store" });
        const raw = await res.text();
        let parsed = null;
        try { parsed = raw ? JSON.parse(raw) : null; } catch {}

        if (!res.ok) {
          lastErr = `Status ${res.status}${parsed?.error ? `: ${parsed.error}` : ""}`;
          continue;
        }
        const cfg = this.normalizeConfig(parsed);
        if (cfg) {
          config = cfg;
          localStorage.setItem(KEYS.CACHED_CFG, JSON.stringify(cfg));
          break;
        }
        lastErr = parsed?.error || "Sync payload missing valid apiKey.";
      } catch (err) {
        lastErr = err?.message || "Network error during sync.";
      }
    }

    if (!config) {
      this.syncState = { ok: false, message: `Firebase sync notice: ${lastErr}. Using local mode.` };
      this.emit("sync");
      return;
    }

    try {
      const app = getApps().length ? getApps()[0] : initializeApp(config);
      this.auth = getAuth(app);
      this.db = getDatabase(app);
      this.syncState = { ok: true, message: "Firebase environment connected. Live cloud sync ready." };
      this.emit("sync");

      onAuthStateChanged(this.auth, async (user) => {
        this.user = user || null;
        if (!user) return;
        try {
          const pSnap = await get(ref(this.db, `users/${user.uid}/projects`));
          if (pSnap.exists() && Array.isArray(pSnap.val()) && pSnap.val().length) {
            this.projects = pSnap.val();
            localStorage.setItem(KEYS.PROJECTS, JSON.stringify(this.projects));
          }
          const uSnap = await get(ref(this.db, `users/${user.uid}`));
          if (uSnap.exists() && typeof uSnap.val() === "object") {
            this.profile = { ...this.profile, ...uSnap.val() };
            localStorage.setItem(KEYS.PROFILE, JSON.stringify(this.profile));
          }
          this.emit("cloud-loaded");
        } catch (err) {
          console.warn("Cloud pull warning:", err);
        }
      });
    } catch (initErr) {
      this.syncState = { ok: false, message: `Firebase init error: ${initErr?.message || "invalid config"}.` };
      this.emit("sync");
    }
  }
};
