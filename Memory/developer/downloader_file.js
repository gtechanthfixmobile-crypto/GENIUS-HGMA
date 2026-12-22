/**
 * download_file.js
 * Secure File Download Controller for GENIUS HGMA Developer Floor.
 * Enforces:
 *  1. Active Developer Session & License Key Check
 *  2. Storage Quota & Credit Validation
 *  3. Authenticated Blob Stream Download
 *  4. Backend Usage Logging (Firebase RTDB)
 */

const HGMA_STATE_KEY = "genius_hgma_ai_lab_state_v1";
const FIREBASE_DB_URL = "https://geniushgma-default-rtdb.firebaseio.com";

/**
 * Loads the current developer profile from local HGMA workspace state.
 */
function getActiveDeveloper() {
  try {
    const raw = localStorage.getItem(HGMA_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.developer || null;
  } catch (err) {
    console.error("Failed to read HGMA state:", err);
    return null;
  }
}

/**
 * Updates local developer storage/credit usage after a successful download.
 */
function updateLocalUsage(sizeMB, creditCost) {
  try {
    const raw = localStorage.getItem(HGMA_STATE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed.developer) return;

    parsed.developer.storageUsedMB = Number(
      ((parsed.developer.storageUsedMB || 0) + sizeMB).toFixed(3)
    );
    parsed.developer.monthlyCredits = Math.max(
      0,
      Number((parsed.developer.monthlyCredits || 0) - creditCost)
    );

    localStorage.setItem(HGMA_STATE_KEY, JSON.stringify(parsed));
  } catch (err) {
    console.warn("Could not update local usage:", err);
  }
}

/**
 * Validates whether the developer is allowed to download the requested file.
 */
export function validateDownloadAccess(developer, options = {}) {
  const fileSizeMB = Number(options.fileSizeMB || 0);
  const creditCost = Number(options.creditCost || 0);
  const requiredLicense = options.licenseKey || "";

  if (!developer || !developer.id) {
    return {
      allowed: false,
      reason: "Please register or sign in as a GENIUS HGMA developer to download files."
    };
  }

  // License key validation
  if (!developer.licenseKey || !developer.licenseKey.startsWith("LIC-")) {
    return {
      allowed: false,
      reason: "A valid developer license key is required to download this file."
    };
  }

  if (requiredLicense && developer.licenseKey !== requiredLicense) {
    return {
      allowed: false,
      reason: "Your license key does not match the authorization required for this file."
    };
  }

  // Subscription quota validation
  const limitMB = Number(developer.storageLimitMB ?? 100);
  const usedMB = Number(developer.storageUsedMB ?? 0);
  if (fileSizeMB > 0 && usedMB + fileSizeMB > limitMB) {
    return {
      allowed: false,
      upgradeRequired: true,
      reason: `Storage quota exceeded (${usedMB}/${limitMB} MB used). Upgrade to Pro (₦700 Trial or ₦1,000 Standard) for 1 GB storage.`
    };
  }

  // Credit validation
  const credits = Number(developer.monthlyCredits ?? 0);
  if (creditCost > 0 && credits < creditCost) {
    return {
      allowed: false,
      upgradeRequired: true,
      reason: `Insufficient monthly credits (${credits} remaining, ${creditCost} required).`
    };
  }

  return { allowed: true };
}

/**
 * Logs the download event to Firebase Realtime Database for analytics.
 */
async function logDownloadEvent(developer, fileInfo) {
  try {
    const logPayload = {
      developerId: developer.id,
      username: developer.username || "unknown",
      fileName: fileInfo.fileName,
      fileSizeMB: fileInfo.fileSizeMB || 0,
      creditCost: fileInfo.creditCost || 0,
      planId: developer.planId || "free_starter",
      downloadedAt: new Date().toISOString()
    };

    const logEndpoint = `${FIREBASE_DB_URL}/download_logs/${encodeURIComponent(developer.username || developer.id)}.json`;
    await fetch(logEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(logPayload)
    });
  } catch (err) {
    // Non-blocking: don't break the user's download if logging fails offline
    console.warn("Download analytics log skipped:", err);
  }
}

/**
 * Main secure download handler.
 * Streams the file as a Blob, validates permissions, triggers download, and logs the event.
 *
 * @param {Object} params
 * @param {string} params.url - Target file URL (or API endpoint returning file bytes)
 * @param {string} params.fileName - Name saved to the user's device
 * @param {number} [params.fileSizeMB=0] - File size in MB for quota checking
 * @param {number} [params.creditCost=0] - Credits deducted per download
 * @param {string} [params.licenseKey] - Optional exact license key requirement
 */
export async function downloadFileSecure(params = {}) {
  const { url, fileName = "hgma_download", fileSizeMB = 0, creditCost = 0, licenseKey = "" } = params;

  if (!url) {
    return { ok: false, error: "Download URL is missing." };
  }

  // 1. Load developer & validate access (license + quota + credits)
  const developer = getActiveDeveloper();
  const check = validateDownloadAccess(developer, { fileSizeMB, creditCost, licenseKey });

  if (!check.allowed) {
    return {
      ok: false,
      upgradeRequired: Boolean(check.upgradeRequired),
      error: check.reason
    };
  }

  // 2. Fetch file as an authenticated Blob stream
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "X-HGMA-Developer-Id": developer.id,
        "X-HGMA-License-Key": developer.licenseKey
      }
    });

    if (!response.ok) {
      throw new Error(`File server responded with status ${response.status}.`);
    }

    const blob = await response.blob();
    const detectedSizeMB = fileSizeMB > 0 ? fileSizeMB : Number((blob.size / (1024 * 1024)).toFixed(3));

    // 3. Trigger browser download without exposing raw navigation
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();

    // Clean up object URL shortly after click
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

    // 4. Update local quota/credits and record event in Firebase
    updateLocalUsage(detectedSizeMB, creditCost);
    await logDownloadEvent(developer, {
      fileName,
      fileSizeMB: detectedSizeMB,
      creditCost
    });

    return {
      ok: true,
      fileName,
      fileSizeMB: detectedSizeMB,
      message: `Downloaded ${fileName} successfully.`
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || "Download failed. Please try again."
    };
  }
}

/**
 * Convenience helper for HTML buttons using data attributes:
 * <button class="hgma-download-btn" data-url="..." data-filename="..." data-size="1.2" data-credits="10">Download</button>
 */
export function bindDownloadButtons(selector = ".hgma-download-btn") {
  document.querySelectorAll(selector).forEach((btn) => {
    btn.addEventListener("click", async () => {
      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Verifying...";

      const result = await downloadFileSecure({
        url: btn.dataset.url,
        fileName: btn.dataset.filename || "download.bin",
        fileSizeMB: Number(btn.dataset.size || 0),
        creditCost: Number(btn.dataset.credits || 0)
      });

      btn.disabled = false;
      btn.textContent = originalText;

      if (!result.ok) {
        alert(result.error);
      }
    });
  });
}
