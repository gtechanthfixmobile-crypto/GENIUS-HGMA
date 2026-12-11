(function () {
  "use strict";

  const SESSION_STORAGE_KEY = "hgma_active_session_v1";

  const QUOTA_DEFAULTS = {
    parent: {
      role: "parent",
      storageLimitMB: 2048,
      storageLimitLabel: "2 GB (2048 MB)",
      creditCeiling: 10000,
      creditPeriod: "total"
    },
    child: {
      role: "child",
      storageLimitMB: 20,
      storageLimitLabel: "20 MB",
      creditCeiling: 500,
      creditPeriod: "month"
    }
  };

  function readEnvSource() {
    const globalObj = typeof window !== "undefined" ? window : {};
    const env =
      globalObj.__HGMA_ENV__ ||
      globalObj.HGMA_ENV ||
      globalObj.HGMA_FIREBASE_ENV ||
      {};

    return {
      apiKey: env.HGMA_API_KEY || env.CF_HGMA_API_KEY || "",
      firebase: {
        apiKey: env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || "",
        authDomain: env.FIREBASE_AUTH_DOMAIN || "",
        databaseURL: env.FIREBASE_DATABASE_URL || "",
        projectId: env.FIREBASE_PROJECT_ID || "",
        storageBucket: env.FIREBASE_STORAGE_BUCKET || "",
        messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || "",
        appId: env.FIREBASE_APP_ID || ""
      }
    };
  }

  let firebaseApp = null;
  let firebaseAuthInstance = null;
  let firebaseDbInstance = null;
  let currentSession = loadStoredSession();

  function loadStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.uid) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function saveStoredSession(sessionObj) {
    try {
      if (!sessionObj) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionObj));
      }
    } catch (_) {
      // Ignore storage quota or private mode issues
    }
  }

  function emitAuthEvent(type, detail) {
    try {
      if (window.HGMA_BUS && typeof window.HGMA_BUS.emit === "function") {
        window.HGMA_BUS.emit(type, detail);
      }
    } catch (_) {}

    try {
      window.dispatchEvent(new CustomEvent("hgma:auth", { detail: { type, ...detail } }));
    } catch (_) {}

    try {
      if (window.HGMA_GUARD && typeof window.HGMA_GUARD.setAuthState === "function") {
        const isSignedIn = Boolean(currentSession && currentSession.uid);
        const label = isSignedIn
          ? currentSession.email || currentSession.uid
          : "Sign In Required";
        window.HGMA_GUARD.setAuthState(isSignedIn, label);
      }
    } catch (_) {}
  }

  function initFirebaseIfAvailable() {
    const envCfg = readEnvSource();
    const fb = envCfg.firebase;

    if (!window.firebase || !fb.apiKey || !fb.projectId) {
      return { ready: false, reason: "Firebase SDK or Cloudflare Firebase env variables not yet bound" };
    }

    try {
      if (!window.firebase.apps || window.firebase.apps.length === 0) {
        firebaseApp = window.firebase.initializeApp(fb);
      } else {
        firebaseApp = window.firebase.app();
      }

      if (typeof window.firebase.auth === "function") {
        firebaseAuthInstance = window.firebase.auth();
      }
      if (typeof window.firebase.database === "function" && fb.databaseURL) {
        firebaseDbInstance = window.firebase.database();
      }

      if (firebaseAuthInstance && typeof firebaseAuthInstance.onAuthStateChanged === "function") {
        firebaseAuthInstance.onAuthStateChanged(async (user) => {
          if (user) {
            const profile = await syncUserProfileToRealtimeDb(user, "parent");
            currentSession = {
              uid: user.uid,
              email: user.email || "",
              role: profile.role || "parent",
              quotas: profile.quotas || QUOTA_DEFAULTS.parent,
              provider: "firebase-auth",
              signedInAt: new Date().toISOString()
            };
            saveStoredSession(currentSession);
            emitAuthEvent("auth:signed_in", { session: currentSession });
          } else if (!currentSession || currentSession.provider === "firebase-auth") {
            currentSession = null;
            saveStoredSession(null);
            emitAuthEvent("auth:signed_out", { session: null });
          }
        });
      }

      return { ready: true };
    } catch (err) {
      return { ready: false, reason: err && err.message ? err.message : "Firebase init error" };
    }
  }

  async function syncUserProfileToRealtimeDb(user, accountTier) {
    const tier = accountTier === "child" ? "child" : "parent";
    const defaultQuota = QUOTA_DEFAULTS[tier];
    const baseRecord = {
      uid: user.uid,
      email: user.email || "",
      role: tier,
      quotas: defaultQuota,
      updatedAt: new Date().toISOString()
    };

    if (!firebaseDbInstance) {
      return baseRecord;
    }

    try {
      const userRef = firebaseDbInstance.ref("users/" + user.uid);
      const snap = await userRef.once("value");
      const existing = snap && typeof snap.val === "function" ? snap.val() : null;

      if (existing && existing.quotas) {
        const merged = Object.assign({}, existing, {
          email: user.email || existing.email || "",
          updatedAt: new Date().toISOString()
        });
        await userRef.set(merged);
        return merged;
      }

      await userRef.set(
        Object.assign({}, baseRecord, {
          createdAt: new Date().toISOString(),
          creditsUsed: 0,
          storageUsedMB: 0
        })
      );
      return baseRecord;
    } catch (_) {
      return baseRecord;
    }
  }

  async function signUpWithFirebase(email, password, accountTier) {
    initFirebaseIfAvailable();
    if (!firebaseAuthInstance || typeof firebaseAuthInstance.createUserWithEmailAndPassword !== "function") {
      throw new Error("Firebase Auth is not initialized yet. Check your Cloudflare Firebase environment variables.");
    }

    const cred = await firebaseAuthInstance.createUserWithEmailAndPassword(email, password);
    const user = cred.user;
    const profile = await syncUserProfileToRealtimeDb(user, accountTier || "parent");

    currentSession = {
      uid: user.uid,
      email: user.email || email,
      role: profile.role || "parent",
      quotas: profile.quotas || QUOTA_DEFAULTS.parent,
      provider: "firebase-auth",
      signedInAt: new Date().toISOString()
    };
    saveStoredSession(currentSession);
    emitAuthEvent("auth:signed_up", { session: currentSession });
    return currentSession;
  }

  async function signInWithFirebase(email, password, accountTier) {
    initFirebaseIfAvailable();
    if (!firebaseAuthInstance || typeof firebaseAuthInstance.signInWithEmailAndPassword !== "function") {
      throw new Error("Firebase Auth is not initialized yet. Check your Cloudflare Firebase environment variables.");
    }

    const cred = await firebaseAuthInstance.signInWithEmailAndPassword(email, password);
    const user = cred.user;
    const profile = await syncUserProfileToRealtimeDb(user, accountTier || "parent");

    currentSession = {
      uid: user.uid,
      email: user.email || email,
      role: profile.role || "parent",
      quotas: profile.quotas || QUOTA_DEFAULTS.parent,
      provider: "firebase-auth",
      signedInAt: new Date().toISOString()
    };
    saveStoredSession(currentSession);
    emitAuthEvent("auth:signed_in", { session: currentSession });
    return currentSession;
  }

  async function signOutUser() {
    try {
      if (firebaseAuthInstance && typeof firebaseAuthInstance.signOut === "function") {
        await firebaseAuthInstance.signOut();
      }
    } catch (_) {}

    currentSession = null;
    saveStoredSession(null);
    emitAuthEvent("auth:signed_out", { session: null });
  }

  function getSession() {
    return currentSession;
  }

  function isAuthenticated() {
    return Boolean(currentSession && currentSession.uid);
  }

  function getApiKeyFromEnv() {
    const env = readEnvSource();
    return env.apiKey || "";
  }

  function requireAuth(redirectUrl) {
    if (isAuthenticated()) {
      return true;
    }
    const target = redirectUrl || "./index.html";
    if (window.location.pathname.endsWith("/index.html") || window.location.pathname === "/") {
      emitAuthEvent("auth:required", { redirectTo: target });
      return false;
    }
    window.location.replace(target);
    return false;
  }

  initFirebaseIfAvailable();
  emitAuthEvent("auth:ready", { session: currentSession });

  window.HGMA_AUTH = {
    getConfig: readEnvSource,
    getApiKeyFromEnv: getApiKeyFromEnv,
    getSession: getSession,
    isAuthenticated: isAuthenticated,
    signUp: signUpWithFirebase,
    signIn: signInWithFirebase,
    signOut: signOutUser,
    requireAuth: requireAuth,
    quotas: QUOTA_DEFAULTS
  };
})();
