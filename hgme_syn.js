/**
 * HGME Sync & Quota Engine (hgme_sync.js)
 * Handles dynamic cloud config/env loading, quota accounting,
 * branch JSON loading, offline event queueing, and cloud sync.
 */
(function (global) {
  "use strict";

  const DEFAULT_DB_URL = "https://geniushgma-default-rtdb.firebaseio.com";
  const ENV_VAR_KEY = "FIREBASE_CONFIG";

  const STORAGE_KEYS = {
    CONFIG_CACHE: "hgme_cloud_config_v1",
    SYNC_STATE: "hgme_sync_state_v1"
  };

  const QUOTA_CAPS = {
    CHILD_CREDIT_CEILING: 500,
    CHILD_STORAGE_CEILING_MB: 20.0,
    PARENT_CREDIT_CEILING: 10000,
    PARENT_STORAGE_CEILING_MB: 2048.0
  };

  const DOMAIN_BRANCHES = {
    1: "01_core_ai_systems",
    2: "02_robotics_mechatronics",
    3: "03_electronics_circuits",
    4: "04_software_engineering",
    5: "05_physics_mechanics",
    6: "06_chemistry_materials",
    7: "07_biology_life_sciences",
    8: "08_mathematics_logic",
    9: "09_computer_science_algorithms",
    10: "10_robotics_mechatronics_advanced",
    11: "11_computer_networks_cloud",
    12: "12_cybersecurity_cryptography",
    13: "13_databases_storage"
  };

  function nowIso() {
    return new Date().toISOString();
  }

  function clamp(num, min, max) {
    const val = Number(num);
    if (!Number.isFinite(val)) return min;
    return Math.min(max, Math.max(min, val));
  }

  function round2(num) {
    return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
  }

  function parseConfigObject(raw) {
    if (!raw || typeof raw !== "object") return null;
    let candidate =
      raw[ENV_VAR_KEY] ||
      raw.firebase_config ||
      raw.firebaseConfig ||
      raw.firebase ||
      raw.FIREBAS ||
      raw._CONFIG ||
      raw;

    if (typeof candidate === "string") {
      try {
        candidate = JSON.parse(candidate);
      } catch {
        return null;
      }
    }

    if (candidate && typeof candidate === "object" && (candidate.apiKey || candidate.databaseURL)) {
      return {
        apiKey: candidate.apiKey || "",
        authDomain: candidate.authDomain || "geniushgma.firebaseapp.com",
        databaseURL: candidate.databaseURL || DEFAULT_DB_URL,
        projectId: candidate.projectId || "geniushgma",
        storageBucket: candidate.storageBucket || "geniushgma.firebasestorage.app",
        messagingSenderId: candidate.messagingSenderId || "",
        appId: candidate.appId || ""
      };
    }
    return null;
  }

  class QuotaAccount {
    constructor(opts = {}) {
      this.ownerId = String(opts.ownerId || "member_01");
      this.role = String(opts.role || "developer");
      this.creditsRemaining = Number(
        opts.creditsRemaining ?? QUOTA_CAPS.PARENT_CREDIT_CEILING
      );
      this.storageUsedMb = round2(opts.storageUsedMb ?? 0);
      this.storageCapMb = Number(
        opts.storageCapMb ?? QUOTA_CAPS.PARENT_STORAGE_CEILING_MB
      );
      this.creditCap = Number(opts.creditCap ?? QUOTA_CAPS.PARENT_CREDIT_CEILING);
    }

    canConsume(creditCost = 1, storageDeltaMb = 0.1) {
      const c = Math.max(0, Number(creditCost) || 0);
      const s = Math.max(0, Number(storageDeltaMb) || 0);
      return (
        this.creditsRemaining >= c &&
        round2(this.storageUsedMb + s) <= this.storageCapMb
      );
    }

    consume(creditCost = 1, storageDeltaMb = 0.1) {
      const c = Math.max(0, Number(creditCost) || 0);
      const s = Math.max(0, Number(storageDeltaMb) || 0);
      if (!this.canConsume(c, s)) {
        return {
          ok: false,
          error: "QUOTA_EXCEEDED",
          creditsRemaining: this.creditsRemaining,
          storageUsedMb: this.storageUsedMb,
          storageCapMb: this.storageCapMb
        };
      }
      this.creditsRemaining = Math.max(0, this.creditsRemaining - c);
      this.storageUsedMb = round2(this.storageUsedMb + s);
      return {
        ok: true,
        creditsRemaining: this.creditsRemaining,
        storageUsedMb: this.storageUsedMb,
        storageCapMb: this.storageCapMb
      };
    }

    allocateChildQuota(childId, requestedCredits = 50, requestedStorageMb = 5) {
      if (this.role !== "developer") {
        return {
          ok: false,
          error: "FORBIDDEN_ROLE",
          message: "Only developer accounts can allocate child quotas."
        };
      }

      const clampedCredits = clamp(
        requestedCredits,
        1,
        QUOTA_CAPS.CHILD_CREDIT_CEILING
      );
      const clampedStorage = round2(
        clamp(requestedStorageMb, 0.5, QUOTA_CAPS.CHILD_STORAGE_CEILING_MB)
      );

      if (this.creditsRemaining < clampedCredits) {
        return {
          ok: false,
          error: "INSUFFICIENT_PARENT_CREDITS",
          parentCreditsRemaining: this.creditsRemaining,
          parentCreditCap: this.creditCap
        };
      }

      const nextStorage = round2(this.storageUsedMb + clampedStorage);
      if (nextStorage > this.storageCapMb) {
        return {
          ok: false,
          error: "PARENT_STORAGE_CAP_EXCEEDED",
          parentStorageUsedMb: this.storageUsedMb,
          parentStorageCapMb: this.storageCapMb
        };
      }

      this.creditsRemaining -= clampedCredits;
      this.storageUsedMb = nextStorage;

      return {
        ok: true,
        childAccount: {
          ownerId: String(childId || `child_${Date.now()}`),
          role: "member",
          creditsRemaining: clampedCredits,
          storageUsedMb: 0,
          storageCapMb: clampedStorage,
          creditCap: clampedCredits
        },
        parentCreditsRemaining: this.creditsRemaining,
        parentStorageUsedMb: this.storageUsedMb
      };
    }
  }

  class HGMESyncManager {
    constructor(options = {}) {
      this.dbUrl = options.dbUrl || DEFAULT_DB_URL;
      this.config = null;
      this.pendingQueue = [];
      this.branchIndex = {};
      this.quota = new QuotaAccount(options.quota || {});
      this._restoreState();
    }

    _restoreState() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SYNC_STATE) || "null");
        if (!saved) return;
        if (Array.isArray(saved.pendingQueue)) this.pendingQueue = saved.pendingQueue;
        if (saved.branchIndex && typeof saved.branchIndex === "object") {
          this.branchIndex = saved.branchIndex;
        }
        if (saved.quota) {
          this.quota = new QuotaAccount(saved.quota);
        }
        if (saved.dbUrl) {
          this.dbUrl = saved.dbUrl;
        }
      } catch {
        // Ignore corrupt local state
      }
    }

    _saveState() {
      try {
        localStorage.setItem(
          STORAGE_KEYS.SYNC_STATE,
          JSON.stringify({
            dbUrl: this.dbUrl,
            pendingQueue: this.pendingQueue.slice(-200),
            branchIndex: this.branchIndex,
            quota: {
              ownerId: this.quota.ownerId,
              role: this.quota.role,
              creditsRemaining: this.quota.creditsRemaining,
              storageUsedMb: this.quota.storageUsedMb,
              storageCapMb: this.quota.storageCapMb,
              creditCap: this.quota.creditCap
            }
          })
        );
      } catch {
        // Ignore storage quota errors
      }
    }

    async loadCloudConfig() {
      // 1. Check global window/service worker environment injection
      const globalCfg = parseConfigObject(global.__ENV__ || global.FIREBASE_CONFIG || global);
      if (globalCfg && (globalCfg.apiKey || globalCfg.databaseURL)) {
        this.config = globalCfg;
        if (globalCfg.databaseURL) this.dbUrl = globalCfg.databaseURL;
        this._cacheConfig(globalCfg);
        return globalCfg;
      }

      // 2. Query dedicated environment/config endpoints
      const endpoints = [
        "/api/firebase-config",
        "/api/config",
        `/api/env?key=${ENV_VAR_KEY}`,
        "/firebase-config.json",
        `${this.dbUrl.replace(/\/+$/, "")}/env_config/firebase.json`
      ];

      for (const url of endpoints) {
        try {
          const res = await fetch(url, { cache: "no-store" });
          if (!res.ok) continue;
          const data = await res.json();
          const parsed = parseConfigObject(data);
          if (parsed && (parsed.apiKey || parsed.databaseURL)) {
            this.config = parsed;
            if (parsed.databaseURL) this.dbUrl = parsed.databaseURL;
            this._cacheConfig(parsed);
            return parsed;
          }
        } catch {
          // Continue trying other paths
        }
      }

      // 3. Fallback to cached configuration
      try {
        const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.CONFIG_CACHE) || "null");
        if (cached && (cached.apiKey || cached.databaseURL)) {
          this.config = cached;
          if (cached.databaseURL) this.dbUrl = cached.databaseURL;
          return cached;
        }
      } catch {
        // Ignore cache errors
      }

      // 4. Default state
      const fallback = { databaseURL: this.dbUrl };
      this.config = fallback;
      return fallback;
    }

    _cacheConfig(cfg) {
      try {
        localStorage.setItem(STORAGE_KEYS.CONFIG_CACHE, JSON.stringify(cfg));
      } catch {
        // Ignore cache write failure
      }
    }

    enqueueEvent(eventName, payload = {}) {
      const event = {
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        event_name: String(eventName || "generic_event"),
        payload: payload && typeof payload === "object" ? payload : {},
        queued_at: nowIso(),
        synced: false,
        synced_at: null
      };
      this.pendingQueue.push(event);
      this._saveState();
      return {
        ok: true,
        queued_count: this.pendingCount(),
        event
      };
    }

    pendingCount() {
      return this.pendingQueue.filter(e => !e.synced).length;
    }

    async flushQueue(syncPath = "hgme_events") {
      const unsynced = this.pendingQueue.filter(e => !e.synced);
      if (!unsynced.length) {
        return {
          ok: true,
          flushed: 0,
          remaining: 0,
          synced_at: nowIso()
        };
      }

      const root = (this.config?.databaseURL || this.dbUrl || "").replace(/\/+$/, "");
      const timestamp = nowIso();
      let flushed = 0;

      for (const item of unsynced) {
        if (root) {
          try {
            const endpoint = `${root}/${syncPath.replace(/^\/+/, "")}/${item.id}.json`;
            const res = await fetch(endpoint, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...item, synced: true, synced_at: timestamp })
            });
            if (!res.ok) continue;
          } catch {
            // Keep queued when offline
            continue;
          }
        }
        item.synced = true;
        item.synced_at = timestamp;
        flushed += 1;
      }

      this._saveState();
      return {
        ok: true,
        flushed,
        remaining: this.pendingCount(),
        synced_at: timestamp
      };
    }

    async loadBranchData(branchId) {
      const id = Number(branchId);
      const slug = DOMAIN_BRANCHES[id];
      if (!slug) {
        return { ok: false, error: "UNKNOWN_BRANCH", entries: [] };
      }

      const candidates = [
        `/data/branch_${slug}.json`,
        `./data/branch_${slug}.json`,
        `data/branch_${slug}.json`
      ];

      for (const path of candidates) {
        try {
          const res = await fetch(path, { cache: "no-store" });
          if (!res.ok) continue;
          const json = await res.json();
          const entries = Array.isArray(json)
            ? json
            : Array.isArray(json?.entries)
              ? json.entries
              : Array.isArray(json?.items)
                ? json.items
                : [json];
          this.branchIndex[id] = entries;
          this._saveState();
          return { ok: true, branch_id: id, entries };
        } catch {
          // Try next path
        }
      }

      return {
        ok: false,
        branch_id: id,
        error: "BRANCH_FETCH_FAILED",
        entries: this.branchIndex[id] || []
      };
    }

    searchBranch(branchId, query = "") {
      const id = Number(branchId);
      const q = String(query || "").trim().toLowerCase();
      const records = this.branchIndex[id] || [];
      if (!q) return records;
      return records.filter(rec => JSON.stringify(rec).toLowerCase().includes(q));
    }
  }

  global.QUOTA_CAPS = QUOTA_CAPS;
  global.DOMAIN_BRANCHES = DOMAIN_BRANCHES;
  global.QuotaAccount = QuotaAccount;
  global.HGMESyncManager = HGMESyncManager;
  global.hgmeSync = new HGMESyncManager();
})(typeof window !== "undefined" ? window : globalThis);
