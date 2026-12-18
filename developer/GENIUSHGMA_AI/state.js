const STORAGE_KEY = "genius_hgma_ai_lab_state_v1";
const SYNC_KEY_STORAGE = "genius_hgma_firebase_sync_key_v1";

function createDefaultState() {
  return {
    profile: {
      developerName: "Precious Godfrey",
      username: "@genius_hgma",
      email: "",
      userId: "HGMA-1001",
      businessName: "GENIUS HGMA",
      websiteUrl: "https://genius-hgma.pages.dev",
      avatarDataUrl: "",
      settings: {
        voiceReply: false,
        defaultVisibility: "Public",
        speechRate: 1
      }
    },
    usage: {
      storageUsedMb: 4.2,
      storageMaxMb: 100,
      creditsRemaining: 10000,
      creditsMax: 10000
    },
    projects: [
      {
        id: "proj-site-brain",
        name: "Linked Website Brain",
        channel: "Website Assistant",
        visibility: "Public",
        license: "HGMA-LIC-WEB01",
        description: "Answers visitor questions using your linked project pages, services, pricing, and FAQs.",
        storageMb: 2.4
      },
      {
        id: "proj-gomution-bridge",
        name: "Gomution & AnthoFlock Hub",
        channel: "Custom App",
        visibility: "Public",
        license: "HGMA-LIC-GMT02",
        description: "Connects project notes, developer tools, and community workflows across pages.",
        storageMb: 1.8
      }
    ],
    syncState: {
      ok: false,
      message: "Local storage active. Set a Firebase sync key or connect firebase.js for cloud sync."
    }
  };
}

class WorkspaceStore {
  constructor() {
    const initial = this._load();
    this.profile = initial.profile;
    this.usage = initial.usage;
    this.projects = initial.projects;
    this.syncState = initial.syncState;
    this.listeners = new Set();
  }

  _load() {
    const fallback = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        profile: {
          ...fallback.profile,
          ...(parsed.profile || {}),
          settings: {
            ...fallback.profile.settings,
            ...((parsed.profile && parsed.profile.settings) || {})
          }
        },
        usage: {
          ...fallback.usage,
          ...(parsed.usage || {})
        },
        projects: Array.isArray(parsed.projects) && parsed.projects.length
          ? parsed.projects
          : fallback.projects,
        syncState: {
          ...fallback.syncState,
          ...(parsed.syncState || {})
        }
      };
    } catch (_err) {
      return fallback;
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _notify() {
    this.listeners.forEach((fn) => {
      try {
        fn(this);
      } catch (_err) {}
    });
  }

  generateLicense() {
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `HGMA-${rand}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  getSyncKey() {
    try {
      return localStorage.getItem(SYNC_KEY_STORAGE) || "";
    } catch (_err) {
      return "";
    }
  }

  setSyncKey(key) {
    try {
      localStorage.setItem(SYNC_KEY_STORAGE, String(key || "").trim());
    } catch (_err) {}
  }

  async saveAll() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile: this.profile,
          usage: this.usage,
          projects: this.projects,
          syncState: this.syncState
        })
      );
    } catch (_err) {}
    this._notify();
  }

  async connectFirebase() {
    const key = this.getSyncKey();
    if (key) {
      this.syncState = {
        ok: true,
        message: "Sync key configured. Ready for Firebase Realtime Database sync."
      };
    } else {
      this.syncState = {
        ok: false,
        message: "Running in local mode. Click 'Set Sync Key' to configure cloud sync."
      };
    }
    this._notify();
    return this.syncState;
  }
}

export const store = new WorkspaceStore();
