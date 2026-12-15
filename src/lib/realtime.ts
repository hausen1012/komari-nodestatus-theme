import { POLL_MS, TICK_MS } from './core';
import { api, normalizeIngest, normalizeStatus } from './api';
import type { IngestPayload, LiveKind } from './types';

export interface RealtimeHandlers {
  getBase: () => string;
  onIngest: (payload: IngestPayload) => void;
  onLive: (kind: LiveKind) => void;
}

export function createRealtime(handlers: RealtimeHandlers) {
  let ws: WebSocket | null = null;
  let wsTimer: ReturnType<typeof setTimeout> | null = null;
  let getTimer: ReturnType<typeof setInterval> | null = null;
  let pollTimer: ReturnType<typeof setInterval> | null = null;
  let tries = 0;
  let pollFails = 0;
  let stopped = false;

  function sendGet() {
    if (ws && ws.readyState === 1) {
      try { ws.send('get'); } catch { /* ignore */ }
    }
  }

  function pollOnce(): Promise<void> {
    return api('api/rpc2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'common:getNodesLatestStatus', params: {} })
    }).then((json: any) => {
      let r = json && json.result !== undefined ? json.result : json;
      if (r && r.status === 'success' && r.data) r = r.data;
      if (!r || typeof r !== 'object') throw new Error('bad payload');

      if (r.online && r.data) {
        const data: Record<string, any> = {};
        Object.keys(r.data).forEach((uuid) => {
          const st = normalizeStatus(r.data[uuid]);
          if (st) data[uuid] = st;
        });
        handlers.onIngest({ online: r.online, data });
      } else {
        const data: Record<string, any> = {};
        const online: string[] = [];
        Object.keys(r).forEach((uuid) => {
          const st = normalizeStatus(r[uuid]);
          if (!st) return;
          data[uuid] = st;
          const ts = Date.parse(st.updated_at || '');
          if (isFinite(ts) && Date.now() - ts < 180000) online.push(uuid);
        });
        handlers.onIngest({ online, data });
      }
      pollFails = 0;
      handlers.onLive('poll');
    }).catch(() => {
      pollFails++;
      if (pollFails >= 3) handlers.onLive('dead');
    });
  }

  function startGetTimer() {
    if (getTimer) clearInterval(getTimer);
    if (!document.hidden) {
      getTimer = setInterval(sendGet, TICK_MS);
    } else {
      getTimer = null;
    }
  }

  function startPolling() {
    if (pollTimer) return;
    handlers.onLive('poll');
    if (!document.hidden) {
      pollTimer = setInterval(pollOnce, POLL_MS);
      pollOnce();
    }
  }

  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
    pollFails = 0;
  }

  function onVisibilityChange() {
    if (stopped) return;
    if (document.hidden) {
      if (getTimer) { clearInterval(getTimer); getTimer = null; }
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      return;
    }
    if (ws && ws.readyState === 1) {
      sendGet();
      startGetTimer();
    } else if (tries >= 1 && !pollTimer) {
      pollOnce();
      pollTimer = setInterval(pollOnce, POLL_MS);
    }
  }

  function scheduleReconnect() {
    tries++;
    if (tries >= 1) startPolling();
    const delay = Math.min(1200 * Math.pow(1.6, Math.min(tries, 5)), 12000);
    if (wsTimer) clearTimeout(wsTimer);
    wsTimer = setTimeout(connect, delay);
  }

  function connect() {
    if (stopped) return;
    if (wsTimer) clearTimeout(wsTimer);
    try {
      const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(proto + '//' + location.host + handlers.getBase() + 'api/clients');
    } catch {
      scheduleReconnect();
      return;
    }
    ws.onopen = () => {
      tries = 0;
      handlers.onLive('ws');
      stopPolling();
      sendGet();
      startGetTimer();
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        const d = msg && msg.data;
        if (d) {
          const payload = normalizeIngest(d);
          if (payload) handlers.onIngest(payload);
        }
      } catch { /* ignore */ }
    };
    ws.onclose = () => {
      if (getTimer) clearInterval(getTimer);
      getTimer = null;
      scheduleReconnect();
    };
    ws.onerror = () => {
      try { if (ws) ws.close(); } catch { /* ignore */ }
    };
  }

  return {
    start() {
      document.addEventListener('visibilitychange', onVisibilityChange);
      connect();
    },
    stop() {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (wsTimer) clearTimeout(wsTimer);
      if (getTimer) clearInterval(getTimer);
      stopPolling();
      if (ws) {
        try { ws.onclose = null; ws.close(); } catch { /* ignore */ }
        ws = null;
      }
    },
    sendGet,
    pollOnce
  };
}
