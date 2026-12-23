// auth.js — Reusable Route Guard, Registration Gate & Auth Sync for GENIUS HGMA
// Place at: HOW-TO-REGISTER/auth.js (or matching module path)
// Include with: <script type="module" src="/HOW-TO-REGISTER/auth.js"></script>

const SESSION_KEY = "hgme_enc_session_v1";
const ACTIVE_DEV_KEY = "hgma_active_developer_v1";
const PROFILE_KEY = "hgma_creator_profile_v1";
const REG_COOKIE_NAME = "hgma_reg_ok";
const AUTH_CHANNEL_NAME = "hgme_auth_sync_v1";

const ROUTES = Object.freeze({
  authGate: "/HOW-TO-REGISTER/auth.html",
  signin: "/developer/Developer_Entrey/developer_siginin.html",
  signup: "/developer/Developer_Entrey/developer_siginup.html",
  aiLab: "/developer/GENIUSHGMA_AI/genius-hgma-ai-lab.html",
  firebaseSync: "/api/firebase-synch"
});

const PUBLIC_SUFFIXES = [
  "/",
  "/index.html",
  "/README.md",
  "/LICENSE",
  "/LICENSE.md",
  "/HOW-TO-REGISTER/auth.html",
  "/developer/Developer_Entrey/developer_siginin.html",
  "/developer/Developer_Entrey/developer_siginup.html",
  "/developer/Developer_Entrey/terms%20&%20conditions.html"
];

const authChannel =
  typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null;

export function normalizePath(pathname = window.location.pathname) {
  if (!pathname) return "/";
  const clean = String(pathname).replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
}

export function isPublicPath(pathname = window.location.pathname) {
  const normalized = normalizePath(pathname);
  if (normalized === "/") return true;
  return PUBLIC_SUFFIXES.some((suffix) => suffix !== "/" && normalized.endsWith(suffix));
}

export function hasRegistrationCookie() {
  try {
    return document.cookie
      .split(";")
      .some((part) => part.trim() === `${REG_COOKIE_NAME}=1`);
  } catch {
    return false;
  }
}

function readJson(storage, key) {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getAuthSnapshot() {
  const sessionRaw =
    sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || "";
  const activeDev = readJson(localStorage, ACTIVE_DEV_KEY);
  const profile = readJson(localStorage, PROFILE_KEY);
  const cookieOk = hasRegistrationCookie();

  const hasProfileIdentity = Boolean(profile?.userId && profile?.email);
  const hasProfileOnboarding = Boolean(profile?.developerName && profile?.businessName);
  const hasDevIdentity = Boolean(activeDev?.id || activeDev?.email);

  const authenticated = Boolean(
    cookieOk ||
      (sessionRaw && (hasProfileIdentity || hasDevIdentity)) ||
      (hasProfileIdentity && hasProfileOnboarding)
  );

  return {
    authenticated,
    cookieOk,
    hasSessionToken: Boolean(sessionRaw),
    uid: activeDev?.id || profile?.userId || "anonymous",
    email: activeDev?.email || profile?.email || "",
    brand: activeDev?.brand || profile?.businessName || "GENIUS HGMA",
    syncEndpoint: ROUTES.firebaseSync
  };
}

export function hasCompletedRegistration() {
  return getAuthSnapshot().authenticated;
}

export function sanitizeNextTarget(targetHref) {
  if (typeof targetHref !== "string") return ROUTES.aiLab;
  const trimmed = targetHref.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return ROUTES.aiLab;
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return ROUTES.aiLab;
  }
  return trimmed;
}

export function buildAuthRedirectUrl(
  targetHref = window.location.pathname + window.location.search,
  mode = "signup"
) {
  const safeTarget = sanitizeNextTarget(targetHref);
  const baseRoute =
    mode === "signin"
      ? ROUTES.signin
      : mode === "gate"
        ? ROUTES.authGate
        : ROUTES.signup;

  const params = new URLSearchParams({
    next: safeTarget,
    tab: mode === "signin" ? "signin" : "create",
    gate: "signup_required"
  });
  return `${baseRoute}?${params.toString()}`;
}

export function setRegistrationSession(payload = {}) {
  try {
    const token = payload.token || `hgma_sess_${Date.now()}`;
    sessionStorage.setItem(SESSION_KEY, token);
    localStorage.setItem(SESSION_KEY, token);
    document.cookie = `${REG_COOKIE_NAME}=1; Path=/; SameSite=Lax; Max-Age=2592000`;
    authChannel?.postMessage({ type: "SESSION_ACTIVE", timestamp: Date.now() });
  } catch {}
}

export function clearRegistrationSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(ACTIVE_DEV_KEY);
    document.cookie = `${REG_COOKIE_NAME}=; Path=/; SameSite=Lax; Max-Age=0`;
    authChannel?.postMessage({ type: "SESSION_CLEARED", timestamp: Date.now() });
  } catch {}
}

export function enforceRouteGuard(options = {}) {
  const {
    requireRegistration = true,
    mode = "signup",
    logGuardrail = true
  } = options;

  const currentPath = normalizePath();
  if (isPublicPath(currentPath)) {
    if (document.documentElement) {
      document.documentElement.style.visibility = "visible";
    }
    return true;
  }

  const snap = getAuthSnapshot();
  const allowed = requireRegistration
    ? snap.authenticated
    : Boolean(snap.hasSessionToken || snap.cookieOk);

  if (!allowed) {
    if (document.documentElement) {
      document.documentElement.style.visibility = "hidden";
    }

    if (logGuardrail && typeof window.HGMA_AI_GUARDRAIL?.logSecurityEvent === "function") {
      window.HGMA_AI_GUARDRAIL.logSecurityEvent({
        type: "route_guard_redirect",
        reason: `Unauthenticated access attempt on ${currentPath}`,
        module: "HOW-TO-REGISTER/auth.js"
      });
    }

    const redirectTo = buildAuthRedirectUrl(
      window.location.pathname + window.location.search,
      mode
    );
    window.location.replace(redirectTo);
    return false;
  }

  if (document.documentElement) {
    document.documentElement.style.visibility = "visible";
  }
  return true;
}

authChannel?.addEventListener("message", (event) => {
  if (event.data?.type === "SESSION_CLEARED") {
    enforceRouteGuard({ requireRegistration: true, mode: "signin" });
  }
});

// Auto-run on module load for protected routes
enforceRouteGuard({ requireRegistration: true, mode: "signup" });
