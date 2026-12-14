import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LS, VERSION, setI18nLang, applyAppearance, applyAccent, t
} from './core';
import { api, fetchMe, getApiBase, requestLogout, resolveBase, submitLogin } from './api';
import { DEFAULTS, applyConfigToDom, resolveConfig } from './settings';
import { createMockData, isMock, mockRecords, tickMockStatuses } from './mock';
import { createRealtime } from './realtime';
import type {
  Appearance, IngestPayload, Lang, LiveKind, NodeInfo, NodeStatus,
  PingTask, Session, ThemeConfig, View
} from './types';

function initialLang(): Lang {
  try {
    const stored = localStorage.getItem(LS.language);
    if (stored) return stored === 'en' ? 'en' : 'zh-CN';
  } catch { /* ignore */ }
  return (navigator.language || 'zh-CN').toLowerCase().indexOf('zh') === 0 ? 'zh-CN' : 'en';
}

function storedValue(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveValue(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch { /* ignore */ }
}

function parseHash(): string | null {
  const m = /^#\/node\/(.+)$/.exec(location.hash);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch { return m[1]; }
}

export function useThemeData() {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [appearance, setAppearance] = useState<Appearance>('light');
  const [accent, setAccent] = useState('green');
  const [view, setView] = useState<View>('list');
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
    if (payload.online) setOnline(new Set(payload.online));
    setSynced(true);
  }, []);

  const onLive = useCallback((kind: LiveKind) => { void kind; }, []);

  useEffect(() => {
    setI18nLang(lang);
  }, [lang]);

  useEffect(() => {
    applyAppearance(appearance);
    applyAccent(accent);
    applyConfigToDom(cfg, appearance, view);
  }, [appearance, accent, cfg, view]);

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
        setAppearance('light');
        setAccent('green');
        setView('list');
        setNodes(bundle.nodes);
        setTasks(bundle.tasks);
        setStatuses(bundle.statuses);
        setOnline(new Set(bundle.online));
        setSynced(true);
        setLoading(false);
        setError(false);
        mockTimer = setInterval(() => {
          setStatuses((prev) => tickMockStatuses(nodesRef.current, prev, onlineRef.current));
        }, 3000);
        return;
      }

      try {
        await resolveBase();
        if (cancelled) return;

        const me = await fetchMe();
        if (cancelled) return;
        if (me) setSession(me);

        const pub = await api('api/public?_t=' + Date.now()).catch(() => null);
        if (cancelled) return;
        let publicData: any = (pub && (pub as any).data) || pub || {};
        if (pub && (pub as any).theme_settings && !publicData.theme_settings) {
          publicData = Object.assign({}, publicData, { theme_settings: (pub as any).theme_settings });
        }
        const nextCfg = resolveConfig(publicData);
        setCfg(nextCfg);

        const storedAppearance = storedValue(LS.appearance);
        const nextAppearance = (storedAppearance || nextCfg.default_appearance || 'light') as Appearance;
        setAppearance(nextAppearance);
        setAccent(nextCfg.accent || 'green');
        const storedView = storedValue(LS.view);
        setView(((storedView || nextCfg.default_view || 'list') === 'grid' ? 'grid' : 'list') as View);

        const json = await api('api/nodes');
        if (cancelled) return;
        const list: NodeInfo[] = Array.isArray(json) ? json : ((json as any)?.data || []);
        setNodes(list.filter((n) => n && n.uuid));
        setLoading(false);
        setError(false);

        rt = createRealtime({ getBase: getApiBase, onIngest, onLive });
        rt.start();

        const ver = await api('api/version').catch(() => null);
        if (!cancelled && ver) {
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

  const setLang = useCallback((next: Lang, persist = true) => {
    setLangState(next === 'en' ? 'en' : 'zh-CN');
    if (persist) saveValue(LS.language, next === 'en' ? 'en' : 'zh-CN');
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'zh-CN' ? 'en' : 'zh-CN');
  }, [lang, setLang]);

  const toggleTheme = useCallback(() => {
    setAppearance((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      saveValue(LS.appearance, next);
      return next;
    });
  }, []);

  const toggleView = useCallback(() => {
    setView((prev) => {
      const next = prev === 'list' ? 'grid' : 'list';
      saveValue(LS.view, next);
      return next;
    });
  }, []);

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
    const onChange = () => { if (appearance === 'system') setAppearance((v) => (v === 'light' ? 'dark' : 'light')); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, [appearance]);

  const nodeMap = new Map(nodes.map((n) => [n.uuid, n]));
  const activeNode = modalUuid ? nodeMap.get(modalUuid) || null : null;

  return {
    VERSION, lang, appearance, accent, view, cfg,
    nodes, nodeMap, statuses, online, synced,
    query, setQuery, group, setGroup,
    modalUuid, activeNode, openNode, closeNode,
    tasks, setTasks, loading, error, toast, version,
    session, login, logout,
    setLang, toggleLang, toggleTheme, toggleView,
    showToast, getRecords: mockRecords
  };
}
