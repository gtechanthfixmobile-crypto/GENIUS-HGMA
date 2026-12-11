/* ==========================================================================
   GENIUS HGMA (Hive Global Mind Archive) — Direct Auth & Quota Module
   File: auth.js
   Exposes: window.HGMAAuth
   ========================================================================== */

(function (global) {
  "use strict";

  const USER_STORAGE_KEY = "hgma_user";
  const CREDITS_STORAGE_KEY = "hgma_credits";
  const STORAGE_MB_KEY = "hgma_storage_mb";
  const ACCOUNTS_DB_KEY = "hgma_direct_accounts_db";

  const DEFAULT_CHILD_CREDITS = 500;
  const DEFAULT_CHILD_STORAGE_MB = 20;
  const DEFAULT_PARENT_CREDITS = 10000;
  const DEFAULT_PARENT_STORAGE_MB = 2048; // 2 GB

  function readAccountsDB() {
    try {
      return JSON.parse(localStorage.getItem(ACCOUNTS_DB_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function writeAccountsDB(db) {
    try {
      localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
    } catch (_) {}
  }

  // Lightweight deterministic hash for direct database credential records
  function hashCredential(input) {
    const str = String(input || "");
    let hash = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return `hgma_h_${(hash >>> 0).toString(16)}`;
  }

  function getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || "null");
    } catch (_) {
      return null;
    }
  }

  function getQuotaState() {
    const user = getCurrentUser();
    const isParent = Boolean(user && user.role === "developer");
    const creditCap = isParent ? DEFAULT_PARENT_CREDITS : DEFAULT_CHILD_CREDITS;
    const storageCapMB = isParent ? DEFAULT_PARENT_STORAGE_MB : DEFAULT_CHILD_STORAGE_MB;

    let credits = Number(localStorage.getItem(CREDITS_STORAGE_KEY));
    if (!Number.isFinite(credits)) {
      credits = creditCap;
    }

    let storageUsedMB = Number(localStorage.getItem(STORAGE_MB_KEY));
    if (!Number.isFinite(storageUsedMB)) {
      storageUsedMB = 0.4;
    }

    return {
      credits: Math.max(0, Math.min(creditCap, credits)),
      creditCap,
      storageUsedMB: Math.max(0, Math.min(storageCapMB, storageUsedMB)),
      storageCapMB
    };
  }

  function saveQuotaState(credits, storageUsedMB) {
    try {
      localStorage.setItem(CREDITS_STORAGE_KEY, String(Math.max(0, credits)));
      localStorage.setItem(STORAGE_MB_KEY, String(Math.max(0, storageUsedMB)));
    } catch (_) {}
  }

  // Direct registration into local/database record without email verification gates
  function registerDirect({ username, email, password, role = "member" }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanUsername = String(username || "").trim() || (cleanEmail ? cleanEmail.split("@")[0] : "hgma_user");
    const cleanPassword = String(password || "");

    if (!cleanEmail || !cleanPassword) {
      return { ok: false, error: "Email and password are required." };
    }

    const db = readAccountsDB();
    const accountRecord = {
      username: cleanUsername,
      email: cleanEmail,
      passwordHash: hashCredential(cleanPassword),
      role: role === "developer" ? "developer" : "member",
      createdAt: new Date().toISOString()
    };

    db[cleanEmail] = accountRecord;
    writeAccountsDB(db);

    const initialCredits = accountRecord.role === "developer" ? DEFAULT_PARENT_CREDITS : DEFAULT_CHILD_CREDITS;
    const initialStorageCapMB = accountRecord.role === "developer" ? DEFAULT_PARENT_STORAGE_MB : DEFAULT_CHILD_STORAGE_MB;

    const sessionUser = {
      username: accountRecord.username,
      email: accountRecord.email,
      role: accountRecord.role,
      credits: initialCredits,
      storageLimitMB: initialStorageCapMB
    };

    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(sessionUser));
    } catch (_) {}

    saveQuotaState(initialCredits, 0.4);

    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("auth:registered", { username: sessionUser.username, role: sessionUser.role });
    }

    return { ok: true, user: sessionUser };
  }

  // Direct login against stored account record (or instant fallback profile)
  function loginDirect({ email, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (!cleanEmail || !cleanPassword) {
      return { ok: false, error: "Email and password are required." };
    }

    const db = readAccountsDB();
    const existing = db[cleanEmail];
    const incomingHash = hashCredential(cleanPassword);

    if (existing && existing.passwordHash !== incomingHash) {
      return { ok: false, error: "Invalid credentials for this account." };
    }

    const username = existing ? existing.username : cleanEmail.split("@")[0];
    const role = existing ? existing.role : "member";
    const quota = getQuotaState();

    const sessionUser = {
      username,
      email: cleanEmail,
      role,
      credits: quota.credits,
      storageLimitMB: quota.storageCapMB
    };

    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(sessionUser));
    } catch (_) {}

    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("auth:logged_in", { username: sessionUser.username, role: sessionUser.role });
    }

    return { ok: true, user: sessionUser };
  }

  function syncUser(userObj) {
    if (!userObj) return null;
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userObj));
    } catch (_) {}
    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("auth:synced", { username: userObj.username });
    }
    return userObj;
  }

  function logout() {
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch (_) {}
    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("auth:logged_out", {}, { queueWhenOffline: false });
    }
  }

  function consumeQuota(creditCost = 1, storageDeltaMB = 0.1) {
    const quota = getQuotaState();
    const cost = Math.max(0, Number(creditCost) || 0);
    const delta = Math.max(0, Number(storageDeltaMB) || 0);

    if (quota.credits < cost) {
      return { ok: false, reason: "CREDIT_LIMIT_REACHED", quota };
    }

    if (quota.storageUsedMB + delta > quota.storageCapMB) {
      return { ok: false, reason: "STORAGE_LIMIT_REACHED", quota };
    }

    const nextCredits = quota.credits - cost;
    const nextStorage = Number((quota.storageUsedMB + delta).toFixed(2));
    saveQuotaState(nextCredits, nextStorage);

    const updatedQuota = {
      ...quota,
      credits: nextCredits,
      storageUsedMB: nextStorage
    };

    if (global.HGMABus && typeof global.HGMABus.publish === "function") {
      global.HGMABus.publish("quota:consumed", { cost, delta, quota: updatedQuota });
    }

    return { ok: true, quota: updatedQuota };
  }

  global.HGMAAuth = {
    getCurrentUser,
    getQuotaState,
    registerDirect,
    loginDirect,
    syncUser,
    logout,
    consumeQuota
  };
})(window);
