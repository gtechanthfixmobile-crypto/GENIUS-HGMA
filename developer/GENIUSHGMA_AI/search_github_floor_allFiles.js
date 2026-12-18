const KNOWN_PROJECT_FILES = [
  "index.html",
  "README.md",
  "LICENSE",
  "HOW-TO-REGISTER/auth.html",
  "Memory/",
  "data/branch_01.json",
  "developer/API-KEYS/api-keys.html",
  "developer/Developer_Entrey/developer_signup.html",
  "developer/Developer_Entrey/developer_signin.html",
  "developer/GENIUSHGMA_AI/explore.html",
  "developer/GENIUSHGMA_AI/genius-hgma-ai-lab.html",
  "developer/GENIUSHGMA_AI/navigator.js",
  "developer/GENIUSHGMA_AI/profile.html",
  "developer/GENIUSHGMA_AI/response_analytic.js",
  "developer/GENIUSHGMA_AI/search_github_floor_allFiles.js",
  "developer/GENIUSHGMA_AI/state.js",
  "developer/GENIUSHGMA_AI/style.css",
  "developer/Subscription/billing_subscription.html",
  "webpage_asset/"
];

const CACHE_KEY = "hgma_github_file_index_v1";

function readCachedTree() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_err) {
    return null;
  }
}

function writeCachedTree(payload) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch (_err) {}
}

/**
 * Fetches all file paths from a public GitHub repository tree using the
 * recursive Git Trees endpoint and compares them against known files to flag
 * newly added files.
 */
export async function scanRepositoryFiles(owner, repo, branch = "main") {
  const cleanOwner = String(owner || "").trim();
  const cleanRepo = String(repo || "").trim();
  const cleanBranch = String(branch || "main").trim();

  if (!cleanOwner || !cleanRepo) {
    return {
      ok: false,
      source: "local-index",
      files: KNOWN_PROJECT_FILES.slice(),
      newFiles: [],
      message: "Owner and repository are required to scan GitHub; returning local file index."
    };
  }

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/git/trees/${encodeURIComponent(cleanBranch)}?recursive=1`;

  try {
    const res = await fetch(endpoint, {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!res.ok) {
      throw new Error(`GitHub API status ${res.status}`);
    }
    const data = await res.json();
    const treeEntries = Array.isArray(data.tree) ? data.tree : [];
    const paths = treeEntries
      .filter((item) => item && item.type === "blob" && item.path)
      .map((item) => item.path);

    const knownSet = new Set(KNOWN_PROJECT_FILES.map((p) => p.toLowerCase()));
    const newFiles = paths.filter((p) => !knownSet.has(p.toLowerCase()));

    const record = {
      ok: true,
      owner: cleanOwner,
      repo: cleanRepo,
      branch: cleanBranch,
      files: paths,
      newFiles,
      syncedAt: new Date().toISOString()
    };
    writeCachedTree(record);

    return {
      ...record,
      source: "github-api",
      message: `Indexed ${paths.length} file(s) from ${cleanOwner}/${cleanRepo}@${cleanBranch} (${newFiles.length} new).`
    };
  } catch (err) {
    const cached = readCachedTree();
    const fallbackFiles = cached && Array.isArray(cached.files) && cached.files.length
      ? cached.files
      : KNOWN_PROJECT_FILES.slice();

    return {
      ok: false,
      source: cached ? "cached-index" : "local-index",
      files: fallbackFiles,
      newFiles: cached && Array.isArray(cached.newFiles) ? cached.newFiles : [],
      message: `Could not reach GitHub API (${err.message}). Using ${cached ? "cached" : "local"} file index.`
    };
  }
}

export function searchIndexedFiles(query, fileList = KNOWN_PROJECT_FILES) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return fileList.slice();
  return fileList.filter((filePath) => filePath.toLowerCase().includes(q));
}
 