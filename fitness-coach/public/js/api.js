// API-Client mit Token-Verwaltung
const KEY = 'fc_token';
export const auth = {
  get token() { return localStorage.getItem(KEY); },
  set(t) { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); },
};

export class ApiError extends Error { constructor(status, msg, data) { super(msg); this.status = status; this.data = data; } }

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, 'Keine Verbindung zum Server. Bitte Internetverbindung prüfen.');
  }
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && auth.token && !path.startsWith('/auth/')) {
      auth.set(null);
      window.dispatchEvent(new Event('fc:logout'));
    }
    throw new ApiError(res.status, data?.error || `Fehler ${res.status}`, data);
  }
  return data;
}
api.get = (p, o) => api(p, o);
api.post = (p, body) => api(p, { method: 'POST', body: body ?? {} });
api.put = (p, body) => api(p, { method: 'PUT', body });
api.del = (p, body) => api(p, { method: 'DELETE', body });
