(function () {
  const PUBLIC_PAGES = new Set([
    '',
    'index.html',
    'auth.html'
  ]);

  function getCurrentPageName() {
    const pathname = window.location.pathname || '';
    const cleanPath = pathname.split('?')[0].split('#')[0];
    const parts = cleanPath.split('/').filter(Boolean);
    const last = parts.length ? parts[parts.length - 1] : '';
    return last.toLowerCase();
  }

  function hasActiveSession() {
    if (window.__HGMA_SESSION__ && (window.__HGMA_SESSION__.email || window.__HGMA_SESSION__.user || window.__HGMA_SESSION__.uid)) {
      return true;
    }

    try {
      const rawSession = sessionStorage.getItem('hgma_session') || localStorage.getItem('hgma_session');
      if (!rawSession) return false;
      const parsed = JSON.parse(rawSession);
      return Boolean(parsed && (parsed.email || parsed.user || parsed.uid));
    } catch (_) {
      return false;
    }
  }

  function getTargetPageWithQuery() {
    const page = getCurrentPageName() || 'developer.html';
    const search = window.location.search || '';
    return `${page}${search}`;
  }

  function enforceRouteGuard() {
    const currentPage = getCurrentPageName();
    if (PUBLIC_PAGES.has(currentPage)) {
      return;
    }

    if (!hasActiveSession()) {
      const nextTarget = encodeURIComponent(getTargetPageWithQuery());
      window.location.replace(`./auth.html?next=${nextTarget}`);
    }
  }

  // Run immediately on script load to block unauthorized access early
  enforceRouteGuard();

  // Re-check on DOMContentLoaded and BFCache restoration
  window.addEventListener('DOMContentLoaded', enforceRouteGuard);
  window.addEventListener('pageshow', enforceRouteGuard);

  window.HGMA_ROUTER = {
    enforceRouteGuard,
    hasActiveSession,
    getCurrentPageName
  };
})();
