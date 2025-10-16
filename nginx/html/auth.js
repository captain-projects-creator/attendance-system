// auth.js - simple auth helper for frontend
const API_BASE = 'http://localhost:8084/api';

export async function authFetch(url, opts = {}) {
  // full URL resolution - allow passing relative '/api/...' or full
  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
  const token = localStorage.getItem('token');
  opts.headers = opts.headers ? { ...opts.headers } : {};
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  // default JSON
  if (!opts.headers['Accept']) opts.headers['Accept'] = 'application/json';
  try {
    const res = await fetch(fullUrl, opts);
    if (res.status === 401 || res.status === 403) {
      // if unauthorized, redirect to login
      localStorage.removeItem('token');
      window.location.href = '/login.html';
      throw new Error('Unauthorized — redirecting to login');
    }
    if (!res.ok) {
      const txt = await res.text().catch(()=>res.statusText);
      throw new Error(`HTTP ${res.status}: ${txt}`);
    }
    // attempt json parse; if no body return null
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } catch (err) {
    throw err;
  }
}