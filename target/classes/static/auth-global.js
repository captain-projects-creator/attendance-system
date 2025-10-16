// src/main/resources/static/auth-global.js
(function () {
  const API_BASE = 'http://localhost:8084/api';

  async function authFetch(pathOrUrl, opts = {}) {
    const url =
      pathOrUrl.startsWith('http')
        ? pathOrUrl
        : pathOrUrl.startsWith('/api')
        ? pathOrUrl
        : API_BASE + (pathOrUrl.startsWith('/') ? '' : '/') + pathOrUrl;

    const token = localStorage.getItem('token');
    opts.headers = opts.headers ? { ...opts.headers } : {};
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (!opts.headers['Accept']) opts.headers['Accept'] = 'application/json';

    const res = await fetch(url, opts);
    if (res.status === 401 || res.status === 403) {
      localStorage.removeItem('token');
      window.location.href = '/login.html';
      throw new Error('Unauthorized — redirecting to login');
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => res.statusText);
      throw new Error(`HTTP ${res.status}: ${txt}`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  window.authFetch = authFetch;
})();