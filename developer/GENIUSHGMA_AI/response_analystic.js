import { store } from "./state.js";

/**
 * Analyzes a user prompt against linked project brains, profile context,
 * and stored workspace data to build a focused response for the AI Lab.
 */
export function analyzePlatformResponse(promptText, options = {}) {
  const cleanPrompt = String(promptText || "").trim();
  const lower = cleanPrompt.toLowerCase();

  if (!cleanPrompt) {
    return {
      text: "Please enter a question or topic so I can check your linked projects and workspace data.",
      matchedProjects: [],
      confidence: 0
    };
  }

  const tokens = lower
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const scoredProjects = store.projects
    .map((proj) => {
      const hay = `${proj.name} ${proj.channel} ${proj.visibility} ${proj.description} ${proj.license}`.toLowerCase();
      let score = 0;
      tokens.forEach((tok) => {
        if (hay.includes(tok)) score += 1;
      });
      if (options.selectedProjectId && proj.id === options.selectedProjectId) {
        score += 3;
      }
      return { project: proj, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const topMatches = scoredProjects.slice(0, 2).map((e) => e.project);
  const siteUrl = store.profile.websiteUrl || "https://genius-hgma.pages.dev";
  const business = store.profile.businessName || "GENIUS HGMA";

  if (lower.includes("quota") || lower.includes("storage") || lower.includes("price") || lower.includes("billing")) {
    return {
      text:
        `${business} quota overview: Free tier provides ${store.usage.storageMaxMb} MB daily storage and ` +
        `${store.usage.creditsRemaining.toLocaleString()} credits remaining, while Pro Trial is ₦700 (1 GB, 7 days) ` +
        `and Standard Pro is ₦1,000 (1 GB real-time DB storage).`,
      matchedProjects: topMatches,
      confidence: 0.92
    };
  }

  if (lower.includes("website") || lower.includes("site") || lower.includes("link") || lower.includes("brain")) {
    return {
      text:
        `Linked Website Brain for ${business} (${siteUrl}): currently tracking ${store.projects.length} project(s). ` +
        `Ask about a specific project name, channel, or visibility rule to inspect its details.`,
      matchedProjects: topMatches,
      confidence: 0.9
    };
  }

  if (topMatches.length > 0) {
    const primary = topMatches[0];
    return {
      text:
        `[${primary.name} • ${primary.visibility} • ${primary.channel}] ` +
        `${primary.description} (Linked workspace: ${siteUrl}).`,
      matchedProjects: topMatches,
      confidence: Math.min(0.95, 0.55 + scoredProjects[0].score * 0.1)
    };
  }

  return {
    text:
      `Analyzed "${cleanPrompt}" across ${store.projects.length} workspace project(s) for ${business} (${siteUrl}). ` +
      `No direct project match was found yet—add details in your project description or link your site brain to tailor answers further.`,
    matchedProjects: [],
    confidence: 0.45
  };
}
 