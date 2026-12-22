/**
 * developer_register.js
 * Handles GENIUS HGMA Developer Registration, Electronic Terms Consent Verification,
 * Default Plan Provisioning, and Firebase Realtime Database Sync.
 */

const HGMA_TERMS_KEY = "hgma_terms_consent_v1";
const HGMA_STATE_KEY = "genius_hgma_ai_lab_state_v1";
const FIREBASE_DB_URL = "https://geniushgma-default-rtdb.firebaseio.com";

/**
 * Generates a unique developer ID & license token for workspace access.
 */
function generateDeveloperId(username = "dev") {
  const clean = String(username).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10) || "dev";
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `HGMA-${clean}-${rand}`;
}

function generateLicenseKey() {
  const part = () => Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LIC-${part()}-${part()}-${part()}`;
}

/**
 * Reads and verifies the electronic Terms & Conditions consent stored locally.
 */
export function getTermsConsent() {
  try {
    const raw = localStorage.getItem(HGMA_TERMS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.accepted === true && parsed.timestamp) {
      return parsed;
    }
    return null;
  } catch (err) {
    console.error("Failed to read terms consent:", err);
    return null;
  }
}

/**
 * Persists developer session state locally so other pages (Lab, Billing, Downloads)
 * can read the active plan and license without re-fetching.
 */
function saveLocalDeveloperState(profile) {
  try {
    const existingRaw = localStorage.getItem(HGMA_STATE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    const updated = {
      ...existing,
      developer: {
        id: profile.developerId,
        fullName: profile.fullName,
        username: profile.username,
        email: profile.email,
        role: profile.role,
        licenseKey: profile.licenseKey,
        planId: profile.plan.id,
        planName: profile.plan.name,
        storageLimitMB: profile.plan.storageLimitMB,
        storageUsedMB: profile.plan.storageUsedMB,
        monthlyCredits: profile.plan.monthlyCredits,
        registeredAt: profile.registeredAt
      }
    };
    localStorage.setItem(HGMA_STATE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn("Could not save local HGMA state:", err);
  }
}

/**
 * Registers a new developer in Firebase Realtime Database.
 * @param {Object} formData - { fullName, username, email, password, role }
 */
export async function registerDeveloper(formData) {
  const fullName = String(formData?.fullName || "").trim();
  const username = String(formData?.username || "").trim().toLowerCase();
  const email = String(formData?.email || "").trim().toLowerCase();
  const password = String(formData?.password || "").trim();
  const role = String(formData?.role || "Developer").trim();

  // 1. Validate required inputs
  if (!fullName || !username || !email || !password) {
    return {
      ok: false,
      error: "Please fill in your full name, username, email, and password."
    };
  }

  if (password.length < 6) {
    return {
      ok: false,
      error: "Password must be at least 6 characters."
    };
  }

  // 2. Enforce electronic Terms & Conditions consent
  const consent = getTermsConsent();
  if (!consent) {
    return {
      ok: false,
      requireTerms: true,
      error: "You must read and accept the GENIUS HGMA Terms & Conditions before registering."
    };
  }

  // 3. Build developer profile with default Free Starter plan
  const developerId = generateDeveloperId(username);
  const licenseKey = generateLicenseKey();
  const nowIso = new Date().toISOString();

  const developerProfile = {
    developerId,
    fullName,
    username,
    email,
    password, // Note: stored per custom RTDB validation setup; consider hashing before production
    role,
    licenseKey,
    status: "active",
    registeredAt: nowIso,
    termsConsent: {
      accepted: true,
      version: consent.version || "v1.0",
      acceptedAt: consent.timestamp
    },
    plan: {
      id: "free_starter",
      name: "Free Starter",
      storageLimitMB: 100,
      storageUsedMB: 0,
      monthlyCredits: 10000,
      expiresAt: null
    }
  };

  // 4. Save directly to Firebase Realtime Database via REST API
  try {
    const endpoint = `${FIREBASE_DB_URL}/developers/${encodeURIComponent(username)}.json`;

    // Check if username already exists
    const checkRes = await fetch(endpoint);
    if (checkRes.ok) {
      const existingUser = await checkRes.json();
      if (existingUser && existingUser.developerId) {
        return {
          ok: false,
          error: `The username "${username}" is already registered. Please choose another.`
        };
      }
    }

    const saveRes = await fetch(endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(developerProfile)
    });

    if (!saveRes.ok) {
      throw new Error(`Database write failed (${saveRes.status}).`);
    }

    // 5. Persist locally for instant workspace access
    saveLocalDeveloperState(developerProfile);

    return {
      ok: true,
      message: "Developer account created successfully.",
      developer: {
        developerId,
        username,
        fullName,
        email,
        licenseKey,
        plan: developerProfile.plan
      }
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || "Unable to complete registration. Check your internet connection."
    };
  }
}

/**
 * Optional auto-binding helper: attach to a registration form by ID.
 */
export function bindDeveloperRegistrationForm(formId = "developerRegisterForm", statusElId = "registerStatus") {
  const form = document.getElementById(formId);
  const statusEl = document.getElementById(statusElId);
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (statusEl) statusEl.textContent = "Creating developer profile...";

    const result = await registerDeveloper({
      fullName: form.fullName?.value,
      username: form.username?.value,
      email: form.email?.value,
      password: form.password?.value,
      role: form.role?.value
    });

    if (!result.ok) {
      if (statusEl) {
        statusEl.textContent = result.error;
        statusEl.style.color = "#ef4444";
      }
      return;
    }

    if (statusEl) {
      statusEl.textContent = `Welcome, ${result.developer.fullName}! License: ${result.developer.licenseKey}`;
      statusEl.style.color = "#10b981";
    }

    form.dispatchEvent(new CustomEvent("hgma:developer-registered", { detail: result.developer }));
  });
}
