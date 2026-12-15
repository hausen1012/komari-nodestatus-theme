import { num } from './core';
import type { IngestPayload, NodeStatus, Session } from './types';

let API = '/';
export function getApiBase(): string { return API; }

export function resolveBase(): Promise<any | null> {
  let cached: string | null = null;
  try { cached = sessionStorage.getItem('ss_api_base'); } catch { /* ignore */ }
  if (cached) { API = cached; return Promise.resolve(null); }

  const cands: string[] = [];
  let path = location.pathname;
  if (path.charAt(path.length - 1) !== '/') {
    cands.push(path + '/');
    path = path.slice(0, path.lastIndexOf('/') + 1);
  }
  cands.push(path);
  while (path !== '/') {
    path = path.slice(0, path.lastIndexOf('/', path.length - 2) + 1) || '/';
    cands.push(path);
  }

  let idx = 0;
  let versionPayload: any = null;
  function next(): Promise<void> {
    if (idx >= cands.length) { API = '/'; return Promise.resolve(); }
    const base = cands[idx++];
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
    return fetch(base + 'api/version', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    }).then((res) => {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('bad');
      return res.json();
    }).then((json) => {
      const ok = json && (json.version || json.status === 'success' || (json.data && json.data.version));
      if (!ok) throw new Error('bad payload');
      API = base;
      versionPayload = json;
    }).catch(() => {
      if (timer) clearTimeout(timer);
      return next();
    });
  }
  return next().then(() => {
    try { sessionStorage.setItem('ss_api_base', API); } catch { /* ignore */ }
    return versionPayload;
  });
}

export function api<T = any>(path: string, init?: RequestInit): Promise<T> {
  const opts: RequestInit = Object.assign({ headers: { Accept: 'application/json' }, cache: 'no-store' }, init || {});
  return fetch(API + path, opts).then((res) => {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  });
}

export function adminUrl(): string {
  return API + 'admin';
}

export async function fetchMe(): Promise<Session | null> {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
  try {
    const res = await fetch(API + 'api/me', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'same-origin',
      signal: ctrl ? ctrl.signal : undefined
    });
    if (timer) clearTimeout(timer);
    if (!res.ok) return null;
    const json: any = await res.json();
    if (!json || typeof json !== 'object') return null;
    const logged = json.logged_in === true;
    return {
      username: String(json.username || (logged ? 'admin' : 'Guest')),
      logged_in: logged,
      twofa_enabled: json.twofa_enabled === true || json['2fa_enabled'] === true
    };
  } catch {
    if (timer) clearTimeout(timer);
    return null;
  }
}

export async function submitLogin(username: string, password: string, code?: string): Promise<{ ok: boolean; message: string }> {
  const body: Record<string, string> = { username, password };
  if (code) body['2fa_code'] = code;
  try {
    const res = await fetch(API + 'api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      cache: 'no-store',
      credentials: 'same-origin',
      body: JSON.stringify(body)
    });
    let json: any = null;
    try { json = await res.json(); } catch { /* non-json response */ }
    if (res.ok && json && json.status === 'success') return { ok: true, message: '' };
    return { ok: false, message: (json && json.message) || ('HTTP ' + res.status) };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'network error' };
  }
}

export async function requestLogout(): Promise<void> {
  try {
    await fetch(API + 'api/logout', {
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'follow'
    });
  } catch {
    /* cookie may still be cleared server-side */
  }
}

export function normalizeStatus(st: any): NodeStatus | null {
  if (!st || typeof st !== 'object') return null;
  if (st.cpu && typeof st.cpu === 'object') return st as NodeStatus;
  return {
    cpu: { usage: num(st.cpu) },
    ram: { total: num(st.ram_total), used: num(st.ram) },
    swap: { total: num(st.swap_total), used: num(st.swap) },
    load: { load1: num(st.load), load5: num(st.load5), load15: num(st.load15) },
    disk: { total: num(st.disk_total), used: num(st.disk) },
    network: {
      up: num(st.net_out), down: num(st.net_in),
      totalUp: num(st.net_total_up), totalDown: num(st.net_total_down)
    },
    connections: { tcp: num(st.connections), udp: num(st.connections_udp) },
    uptime: num(st.uptime),
    process: num(st.process),
    message: st.message || '',
    updated_at: st.time || st.updated_at || ''
  };
}

export function normalizeIngest(payload: any): IngestPayload | null {
  if (!payload || typeof payload !== 'object') return null;
  const map = payload.data && typeof payload.data === 'object' ? payload.data : null;
  const online = Array.isArray(payload.online) ? payload.online : null;
  if (!map && !online) return null;
  return { data: map || undefined, online: online || undefined };
}
