// auth.js — Reusable Route Guard & Registration Gate for GENIUS HGMA
// Include with: <script type="module" src="./auth.js"></script> (or adjusted relative path)

const SESSION_KEY = "hgme_enc_session_v1";
const PROFILE_KEY = "hgma_creator_profile_v1";
const AUTH_PAGE_PATH = "/HOW-TO-REGISTER/auth.html";
const HOME_PATHS = new Set(["/", "/index.html", "/README.md", "/LICENSE", "/LICENSE.md"]);

export function normalizePath(pathname = window.location.pathname) {
  if (!pathname) return "/";
  const clean = pathname.replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
}

export function isPublicPath(pathname = window.location.pathname) {
  const normalized = normalizePath(pathname);
  if (HOME_PATHS.has(normalized)) return true;
  if (normalized.endsWith("/HOW-TO-REGISTER/auth.html")) return true;
  return false;
}

export function hasCompletedRegistration() {
  try {
    const rawSession = sessionStorage.getItem(SESSION_KEY);
    if (!rawSession) return false;

    const rawProfile = localStorage.getItem(PROFILE_KEY);
    if (!rawProfile) return false;

    const profile = JSON.parse(rawProfile);
    const hasIdentity = Boolean(profile?.userId && profile?.email);
    const hasOnboarding = Boolean(profile?.developerName && profile?.businessName);
    return hasIdentity && hasOnboarding;
  } catch {
    return false;
  }
}

export function buildAuthRedirectUrl(targetHref = window.location.pathname + window.location.search, mode = "signup") {
  const safeTarget =
    typeof targetHref === "string" &&
    targetHref.startsWith("/") &&
    !targetHref.startsWith("//")
      ? targetHref
      : "/developer/GENIUSHGMA_AI/genius-hgma-ai-lab.html";

  const params = new URLSearchParams({
    next: safeTarget,
    tab: mode === "signin" ? "signin" : "create",
    gate: "signup_required"
  });
  return `${AUTH_PAGE_PATH}?${params.toString()}`;
}

export function enforceRouteGuard(options = {}) {
  const { requireRegistration = true, mode = "signup" } = options;
  const currentPath = normalizePath();

  if (isPublicPath(currentPath)) {
    return true;
  }

  const allowed = requireRegistration
    ? hasCompletedRegistration()
    : Boolean(sessionStorage.getItem(SESSION_KEY));

  if (!allowed) {
    // Hide any underlying DOM immediately before redirecting
    if (document.documentElement) {
      document.documentElement.style.visibility = "hidden";
    }
    const redirectTo = buildAuthRedirectUrl(
      window.location.pathname + window.location.search,
      mode
    );
    window.location.replace(redirectTo);
    return false;
  }

  return true;
}

// Optional Cloudflare Pages Functions guard (place at /functions/_middleware.js)
// export async function onRequest(context) {
//   const url = new URL(context.request.url);
//   const path = url.pathname;
//   const isPublic =
//     path === "/" ||
//     path === "/index.html" ||
//     path === "/README.md" ||
//     path === "/LICENSE" ||
//     path.startsWith("/HOW-TO-REGISTER/auth.html") ||
//     path.startsWith("/assets/") ||
//     path.startsWith("/api/");
//   if (isPublic) return context.next();
//
//   const cookie = context.request.headers.get("Cookie") || "";
//   const hasVerifiedCookie = cookie.includes("hgma_reg_ok=1");
//   if (!hasVerifiedCookie) {
//     const nextParam = encodeURIComponent(path + url.search);
//     return Response.redirect(`${url.origin}/HOW-TO-REGISTER/auth.html?next=${nextParam}&tab=create&gate=signup_required`, 302);
//   }
//   return context.next();
// }

// Auto-run on module load for any non-public page
enforceRouteGuard({ requireRegistration: true, mode: "signup" });
