const QUOTAS = {
  parent: {
    maxStorageBytes: 2 * 1024 * 1024 * 1024, // 2 GB (2048 MB)
    maxCredits: 10000
  },
  child: {
    maxStorageBytes: 20 * 1024 * 1024, // 20 MB
    monthlyCredits: 500
  }
};

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

function getCorsHeaders(request, env) {
  const allowedOrigin = env.ALLOWED_ORIGIN || '*';
  const requestOrigin = request.headers.get('Origin') || '*';
  const origin = allowedOrigin === '*' ? '*' : (requestOrigin === allowedOrigin ? requestOrigin : allowedOrigin);

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-HGMA-Role, X-HGMA-Account',
    'Vary': 'Origin'
  };
}

function getTierLimits(role) {
  return role === 'parent' || role === 'developer' ? QUOTAS.parent : QUOTAS.child;
}

function computeQuotaStatus(role, currentStorageBytes = 0, currentCredits = null) {
  const limits = getTierLimits(role);
  const maxStorageBytes = limits.maxStorageBytes;
  const maxCredits = role === 'parent' || role === 'developer'
    ? QUOTAS.parent.maxCredits
    : QUOTAS.child.monthlyCredits;

  const safeStorage = Math.max(0, Number(currentStorageBytes) || 0);
  const safeCredits = currentCredits === null || currentCredits === undefined
    ? maxCredits
    : Math.max(0, Number(currentCredits) || 0);

  return {
    role: role === 'parent' || role === 'developer' ? 'parent' : 'child',
    storage: {
      usedBytes: safeStorage,
      maxBytes: maxStorageBytes,
      remainingBytes: Math.max(0, maxStorageBytes - safeStorage)
    },
    credits: {
      available: safeCredits,
      max: maxCredits,
      monthlyCap: role === 'child' ? QUOTAS.child.monthlyCredits : null
    }
  };
}

async function handleQuotaCheck(request, env, corsHeaders) {
  const body = await request.json().catch(() => ({}));
  const role = body.role === 'parent' || body.role === 'developer' ? 'parent' : 'child';
  const requestedCredits = Math.max(0, Number(body.creditsCost ?? 1) || 0);
  const incomingBytes = Math.max(0, Number(body.payloadBytes ?? 0) || 0);
  const currentStorageBytes = Math.max(0, Number(body.currentStorageBytes ?? 0) || 0);
  const currentCredits = body.currentCredits !== undefined
    ? Math.max(0, Number(body.currentCredits) || 0)
    : (role === 'parent' ? QUOTAS.parent.maxCredits : QUOTAS.child.monthlyCredits);

  const limits = getTierLimits(role);
  const maxCredits = role === 'parent' ? QUOTAS.parent.maxCredits : QUOTAS.child.monthlyCredits;

  const storageOk = (currentStorageBytes + incomingBytes) <= limits.maxStorageBytes;
  const creditsOk = currentCredits >= requestedCredits && currentCredits <= maxCredits;

  if (!storageOk) {
    return jsonResponse({
      ok: false,
      error: 'STORAGE_QUOTA_EXCEEDED',
      message: role === 'parent'
        ? 'Parent workspace storage limit of 2 GB (2048 MB) exceeded.'
        : 'Child account storage limit of 20 MB exceeded.',
      quota: computeQuotaStatus(role, currentStorageBytes, currentCredits)
    }, 403, corsHeaders);
  }

  if (!creditsOk) {
    return jsonResponse({
      ok: false,
      error: 'CREDITS_QUOTA_EXCEEDED',
      message: role === 'parent'
        ? 'Insufficient credits within the 10,000 parent credit ceiling.'
        : 'Insufficient monthly credits within the 500 Credits/month child allocation.',
      quota: computeQuotaStatus(role, currentStorageBytes, currentCredits)
    }, 402, corsHeaders);
  }

  const nextStorageBytes = currentStorageBytes + incomingBytes;
  const nextCredits = Math.max(0, currentCredits - requestedCredits);

  return jsonResponse({
    ok: true,
    platform: 'GENIUS HGMA',
    domain: 'geniusHgma.ai',
    deductedCredits: requestedCredits,
    addedStorageBytes: incomingBytes,
    quota: computeQuotaStatus(role, nextStorageBytes, nextCredits)
  }, 200, corsHeaders);
}

async function handleResearchRelay(request, env, corsHeaders) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.query !== 'string' || !body.query.trim()) {
    return jsonResponse({
      ok: false,
      error: 'INVALID_QUERY',
      message: 'A non-empty query string is required.'
    }, 400, corsHeaders);
  }

  // Zero-trust secret check: secrets live strictly in Worker environment variables
  if (!env.HGMA_INTERNAL_TOKEN) {
    return jsonResponse({
      ok: false,
      error: 'EDGE_SECRET_UNCONFIGURED',
      message: 'Worker secret HGMA_INTERNAL_TOKEN is not configured.'
    }, 503, corsHeaders);
  }

  const role = body.role === 'parent' || body.role === 'developer' ? 'parent' : 'child';
  const branch = typeof body.branch === 'string' && body.branch.trim()
    ? body.branch.trim()
    : 'auto';

  return jsonResponse({
    ok: true,
    platform: 'GENIUS HGMA',
    tagline: 'Ask Once. Get The Perfect Answer. Text + Voice.',
    mode: env.HGMA_RUNTIME_MODE || 'edge-relay',
    branch,
    query: body.query.trim(),
    role,
    quotaPolicy: {
      parent: { storageBytes: QUOTAS.parent.maxStorageBytes, credits: QUOTAS.parent.maxCredits },
      child: { storageBytes: QUOTAS.child.maxStorageBytes, monthlyCredits: QUOTAS.child.monthlyCredits }
    },
    timestamp: new Date().toISOString()
  }, 200, corsHeaders);
}

export default {
  async fetch(request, env) {
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        ok: true,
        service: 'GENIUS HGMA Edge Worker',
        domain: 'geniusHgma.ai',
        tagline: 'Ask Once. Get The Perfect Answer. Text + Voice.',
        quotas: QUOTAS,
        time: new Date().toISOString()
      }, 200, corsHeaders);
    }

    if (url.pathname === '/api/quota/check' && request.method === 'POST') {
      return handleQuotaCheck(request, env, corsHeaders);
    }

    if (url.pathname === '/api/hgme/query' && request.method === 'POST') {
      return handleResearchRelay(request, env, corsHeaders);
    }

    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse({
      ok: false,
      error: 'NOT_FOUND',
      message: `No route matched ${url.pathname}`
    }, 404, corsHeaders);
  }
};
