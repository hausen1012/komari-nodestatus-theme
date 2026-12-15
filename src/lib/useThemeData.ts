import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LS, VERSION, applyAppearance, applyAccent, clamp, effectiveTheme,
  normalizeAccent, normalizeAppearance, t
} from './core';
import { api, fetchMe, getApiBase, requestLogout, resolveBase, submitLogin } from './api';
import { DEFAULTS, applyConfigToDom, resolveCardDensity, resolveConfig } from './settings';
import { createMockData, isMock, mockRecords, tickMockStatuses } from './mock';
import { createRealtime } from './realtime';
import type {
  Accent, Appearance, CardDensity, IngestPayload, LiveKind, NodeInfo, NodeStatus,
  PingTask, Session, ThemeConfig, View
} from './types';

function storedValue(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveValue(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}

function removeValue(key: string): void {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

function readStoredAppearance(): Appearance | null {
  const v = storedValue(LS.appearance);
  if (!v) return null;
  const low = v.trim().toLowerCase();
  return low === 'light' || low === 'dark' || low === 'system' ? low : null;
}

function readStoredAccent(): Accent | null {
  const v = storedValue(LS.accent);
  if (!v) return null;
  const norm = normalizeAccent(v, 'green');
  return norm === v.trim().toLowerCase() ? norm : null;
}

function readStoredBool(key: string): boolean | null {
  const v = storedValue(key);
  if (v === null) return null;
  const low = v.trim().toLowerCase();
  if (low === 'on' || low === 'true' || low === '1') return true;
  if (low === 'off' || low === 'false' || low === '0') return false;
  return null;
}

function readStoredCardColumns(): CardDensity | null {
  const v = storedValue(LS.cardColumns);
  if (v === null || v.trim() === '') return null;
  return resolveCardDensity(v);
}

function readStoredView(): View | null {
  const v = storedValue(LS.view);
  if (!v) return null;
  const low = v.trim().toLowerCase();
  return low === 'grid' || low === 'list' ? low : null;
}

function hasStoredOverride(): boolean {
  return (
    readStoredAppearance() !== null ||
    readStoredAccent() !== null ||
    readStoredBool(LS.grid) !== null ||
    readStoredView() !== null ||
    readStoredBool(LS.showSummary) !== null ||
    readStoredBool(LS.showSearch) !== null ||
    readStoredBool(LS.mobileTraffic) !== null ||
    readStoredCardColumns() !== null
  );
}

function parseHash(): string | null {
  const m = /^#\/node\/(.+)$/.exec(location.hash);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}

export function useThemeData() {
  const [appearance, setAppearance] = useState<Appearance>(() => readStoredAppearance() ?? 'light');
  const [accent, setAccent] = useState<Accent>(() => readStoredAccent() ?? 'green');
  const [backgroundGrid, setBackgroundGrid] = useState<boolean>(() => readStoredBool(LS.grid) ?? DEFAULTS.background_grid);
  const [view, setView] = useState<View>(() => readStoredView() ?? 'list');
  const [showSummary, setShowSummary] = useState<boolean>(() => readStoredBool(LS.showSummary) ?? DEFAULTS.show_summary);
  const [showSearch, setShowSearch] = useState<boolean>(() => readStoredBool(LS.showSearch) ?? DEFAULTS.show_search);
  const [mobileShowTraffic, setMobileShowTraffic] = useState<boolean>(() => readStoredBool(LS.mobileTraffic) ?? DEFAULTS.mobile_show_traffic);
  const [cardColumns, setCardColumns] = useState<CardDensity>(() => readStoredCardColumns() ?? DEFAULTS.card_columns);
  const [hasCustomAppearance, setHasCustomAppearance] = useState<boolean>(() => hasStoredOverride());
  const [cfg, setCfg] = useState<ThemeConfig>(DEFAULTS);
  const [nodes, setNodes] = useState<NodeInfo[]>([]);
  const [statuses, setStatuses] = useState<Record<string, NodeStatus>>({});
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [synced, setSynced] = useState(false);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('');
  const [modalUuid, setModalUuid] = useState<string | null>(null);
  const [tasks, setTasks] = useState<PingTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [toast, setToast] = useState('');
  const [version, setVersion] = useState('');
  const [liveKind, setLiveKind] = useState<LiveKind>('idle');
  const [session, setSession] = useState<Session>({ username: '', logged_in: false });

  const nodesRef = useRef<NodeInfo[]>([]);
  const statusesRef = useRef<Record<string, NodeStatus>>({});
  const onlineRef = useRef<string[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { nodesRef.current = nodes; }, [nodes]);
  useEffect(() => { statusesRef.current = statuses; }, [statuses]);
  useEffect(() => { onlineRef.current = Array.from(online); }, [online]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1800);
  }, []);

  const onIngest = useCallback((payload: IngestPayload) => {
    if (payload.data) setStatuses((prev) => ({ ...prev, ...payload.data }));
    if (payload.online) {
      const nextList = payload.online;
      setOnline((prev) => {
        if (prev.size === nextList.length && nextList.every((id) => prev.has(id))) {
          return prev;
        }
        return new Set(nextList);
      });
    }
    setSynced(true);
  }, []);

  const onLive = useCallback((kind: LiveKind) => { setLiveKind(kind); }, []);

  useEffect(() => {
    applyAppearance(appearance);
    applyAccent(accent);
    applyConfigToDom(cfg, appearance, view, { backgroundGrid, mobileShowTraffic, cardColumns });
  }, [appearance, accent, backgroundGrid, mobileShowTraffic, cardColumns, cfg, view]);

  useEffect(() => {
    const onHash = () => setModalUuid(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let rt: ReturnType<typeof createRealtime> | null = null;
    let mockTimer: ReturnType<typeof setInterval> | null = null;

    async function boot() {
      if (isMock()) {
        const bundle = createMockData();
        if (cancelled) return;
        setCfg(DEFAULTS);
        setAppearance(readStoredAppearance() ?? normalizeAppearance(DEFAULTS.default_appearance));
        setAccent(readStoredAccent() ?? normalizeAccent(DEFAULTS.accent));
        setBackgroundGrid(readStoredBool(LS.grid) ?? DEFAULTS.background_grid);
        setView(readStoredView() ?? (DEFAULTS.default_view === 'grid' ? 'grid' : 'list'));
        setShowSummary(readStoredBool(LS.showSummary) ?? DEFAULTS.show_summary);
        setShowSearch(readStoredBool(LS.showSearch) ?? DEFAULTS.show_search);
        setMobileShowTraffic(readStoredBool(LS.mobileTraffic) ?? DEFAULTS.mobile_show_traffic);
        setCardColumns(readStoredCardColumns() ?? DEFAULTS.card_columns);
        setHasCustomAppearance(hasStoredOverride());
        setNodes(bundle.nodes);
        setTasks(bundle.tasks);
        setStatuses(bundle.statuses);
        setOnline(new Set(bundle.online));
        setSynced(true);
        setLoading(false);
        setError(false);
        mockTimer = setInterval(() => {
          if (!document.hidden) {
            setStatuses((prev) => tickMockStatuses(nodesRef.current, prev, onlineRef.current));
          }
        }, 3000);
        return;
      }

      try {
        await resolveBase();
        if (cancelled) return;

        const [me, pub, nodesJson, ver] = await Promise.all([
          fetchMe().catch(() => null),
          api('api/public?_t=' + Date.now()).catch(() => null),
          api('api/nodes'),
          api('api/version').catch(() => null)
        ]);
        if (cancelled) return;

        if (me) setSession(me);

        let publicData: any = (pub && (pub as any).data) || pub || {};
        if (pub && (pub as any).theme_settings && !publicData.theme_settings) {
          publicData = Object.assign({}, publicData, { theme_settings: (pub as any).theme_settings });
        }
        const nextCfg = resolveConfig(publicData);
        setCfg(nextCfg);

        setAppearance(readStoredAppearance() ?? normalizeAppearance(nextCfg.default_appearance));
        setAccent(readStoredAccent() ?? normalizeAccent(nextCfg.accent));
        setBackgroundGrid(readStoredBool(LS.grid) ?? nextCfg.background_grid);
        setView(readStoredView() ?? (nextCfg.default_view === 'grid' ? 'grid' : 'list'));
        setShowSummary(readStoredBool(LS.showSummary) ?? nextCfg.show_summary);
        setShowSearch(readStoredBool(LS.showSearch) ?? nextCfg.show_search);
        setMobileShowTraffic(readStoredBool(LS.mobileTraffic) ?? nextCfg.mobile_show_traffic);
        setCardColumns(readStoredCardColumns() ?? nextCfg.card_columns);
        setHasCustomAppearance(hasStoredOverride());

        const list: NodeInfo[] = Array.isArray(nodesJson) ? nodesJson : ((nodesJson as any)?.data || []);
        setNodes(list.filter((n) => n && n.uuid));
        setLoading(false);
        setError(false);

        rt = createRealtime({ getBase: getApiBase, onIngest, onLive });
        rt.start();

        if (ver) {
          const v = (ver as any).data ? (ver as any).data.version : (ver as any).version;
          if (v) setVersion('v' + v);
        }
      } catch {
        if (!cancelled) { setError(true); setLoading(false); }
      }
    }

    boot();
    return () => {
      cancelled = true;
      if (rt) rt.stop();
      if (mockTimer) clearInterval(mockTimer);
    };
  }, [onIngest, onLive]);

  const toggleTheme = useCallback(() => {
    setAppearance((prev) => {
      const next: Appearance = effectiveTheme(prev) === 'light' ? 'dark' : 'light';
      saveValue(LS.appearance, next);
      setHasCustomAppearance(true);
      return next;
    });
  }, []);

  const setAppearanceMode = useCallback((next: Appearance) => {
    setAppearance(next);
    saveValue(LS.appearance, next);
    setHasCustomAppearance(true);
  }, []);

  const setAccentColor = useCallback((next: Accent) => {
    setAccent(next);
    saveValue(LS.accent, next);
    setHasCustomAppearance(true);
  }, []);

  const setGridEnabled = useCallback((next: boolean) => {
    setBackgroundGrid(next);
    saveValue(LS.grid, next ? 'on' : 'off');
    setHasCustomAppearance(true);
  }, []);

  const toggleView = useCallback(() => {
    setView((prev) => {
      const next = prev === 'list' ? 'grid' : 'list';
      saveValue(LS.view, next);
      setHasCustomAppearance(true);
      return next;
    });
  }, []);

  const setViewMode = useCallback((next: View) => {
    setView(next);
    saveValue(LS.view, next);
    setHasCustomAppearance(true);
  }, []);

  const setShowSummaryEnabled = useCallback((next: boolean) => {
    setShowSummary(next);
    saveValue(LS.showSummary, next ? 'on' : 'off');
    setHasCustomAppearance(true);
  }, []);

  const setShowSearchEnabled = useCallback((next: boolean) => {
    setShowSearch(next);
    saveValue(LS.showSearch, next ? 'on' : 'off');
    setHasCustomAppearance(true);
  }, []);

  const setMobileTrafficEnabled = useCallback((next: boolean) => {
    setMobileShowTraffic(next);
    saveValue(LS.mobileTraffic, next ? 'on' : 'off');
    setHasCustomAppearance(true);
  }, []);

  const setCardColumnsWidth = useCallback((next: CardDensity) => {
    const val = resolveCardDensity(next);
    setCardColumns(val);
    saveValue(LS.cardColumns, val);
    setHasCustomAppearance(true);
  }, []);

  const resetAppearance = useCallback(() => {
    removeValue(LS.appearance);
    removeValue(LS.accent);
    removeValue(LS.grid);
    removeValue(LS.view);
    removeValue(LS.showSummary);
    removeValue(LS.showSearch);
    removeValue(LS.mobileTraffic);
    removeValue(LS.cardColumns);
    setAppearance(normalizeAppearance(cfg.default_appearance));
    setAccent(normalizeAccent(cfg.accent));
    setBackgroundGrid(cfg.background_grid);
    setView(cfg.default_view === 'grid' ? 'grid' : 'list');
    setShowSummary(cfg.show_summary);
    setShowSearch(cfg.show_search);
    setMobileShowTraffic(cfg.mobile_show_traffic);
    setCardColumns(cfg.card_columns);
    setHasCustomAppearance(false);
    showToast('appearanceResetDone');
  }, [
    cfg.accent, cfg.background_grid, cfg.card_columns, cfg.default_appearance,
    cfg.default_view, cfg.mobile_show_traffic, cfg.show_search, cfg.show_summary, showToast
  ]);

  const login = useCallback(async (
    username: string, password: string, code?: string
  ): Promise<{ ok: boolean; message: string }> => {
    const name = username.trim();
    if (!name || !password) return { ok: false, message: t('loginFailed') };

    if (isMock()) {
      setSession({ username: name, logged_in: true });
      showToast(t('loginSuccess'));
      return { ok: true, message: '' };
    }

    const res = await submitLogin(name, password, code ? code.trim() : '');
    if (!res.ok) return res;

    setSession({ username: name, logged_in: true });
    showToast(t('loginSuccess'));
    setTimeout(() => location.reload(), 400);
    return { ok: true, message: '' };
  }, [showToast]);

  const logout = useCallback(() => {
    const mock = isMock();
    if (!mock) requestLogout().catch(() => undefined);
    setSession({ username: '', logged_in: false });
    showToast(t('logoutSuccess'));
    if (!mock) setTimeout(() => location.reload(), 400);
  }, [showToast]);

  const openNode = useCallback((uuid: string) => {
    if (!uuid) return;
    setModalUuid(uuid);
    if (location.hash !== '#/node/' + uuid) {
      try { location.hash = '#/node/' + uuid; } catch { /* ignore */ }
    }
  }, []);

  const closeNode = useCallback(() => {
    setModalUuid(null);
    if (location.hash.indexOf('#/node/') === 0) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    }
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => { if (appearance === 'system') applyAppearance('system'); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, [appearance]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.uuid, n])), [nodes]);
  const activeNode = modalUuid ? nodeMap.get(modalUuid) || null : null;

  return {
    VERSION, appearance, accent, backgroundGrid, hasCustomAppearance, view,
    showSummary, showSearch, mobileShowTraffic, cardColumns, cfg,
    nodes, nodeMap, statuses, online, synced,
    query, setQuery, group, setGroup,
    modalUuid, activeNode, openNode, closeNode,
    tasks, setTasks, loading, error, toast, version, liveKind,
    session, login, logout,
    toggleTheme, toggleView,
    setAppearanceMode, setAccentColor, setGridEnabled,
    setViewMode, setShowSummaryEnabled, setShowSearchEnabled,
    setMobileTrafficEnabled, setCardColumnsWidth, resetAppearance,
    showToast, getRecords: mockRecords
  };
}
