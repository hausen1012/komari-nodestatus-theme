import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { t } from './lib/core';
import { groupNodes, searchTextOf } from './lib/nodes';
import { useThemeData } from './lib/useThemeData';
import type { NodeInfo } from './lib/types';
import Header from './components/Header';
import Summary from './components/Summary';
import NodeList, { Chips } from './components/NodeList';
import AppearanceFab from './components/AppearanceFab';
import BackToTop from './components/BackToTop';
import Footer from './components/Footer';

const NodeDetail = lazy(() => import('./components/NodeDetail'));
const LoginDialog = lazy(() => import('./components/LoginDialog'));

const HEAD_ARROWS = (
  <svg className="ss-head-arrows" viewBox="0 0 14 12" width="11" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 2v8M2 8l2 2 2-2" />
    <path d="M10 10V2M8 4l2-2 2 2" />
  </svg>
);

export default function App() {
  const d = useThemeData();
  const searchRef = useRef<HTMLInputElement>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    window.__NodeStatusTheme = window.__NodeStatusTheme || {};
    window.__NodeStatusTheme.version = d.VERSION;
    window.__NodeStatusTheme.config = d.cfg;
  }, [d.VERSION, d.cfg]);

  const showSearch = d.showSearch;
  const activeQuery = showSearch ? d.query : '';
  const activeGroup = showSearch ? d.group : '';

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === '/' && showSearch && !d.modalUuid && !loginOpen) {
        const tag = document.activeElement?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !(document.activeElement as HTMLElement | null)?.isContentEditable) {
          ev.preventDefault();
          searchRef.current?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [d.modalUuid, loginOpen, showSearch]);

  const groups = useMemo(() => groupNodes(d.nodes), [d.nodes]);

  const filtered = useMemo(() => {
    const q = activeQuery.trim().toLowerCase();
    const flat: NodeInfo[] = [];
    const grouped: { g: string; total: number; visible: NodeInfo[] }[] = [];
    let count = 0;
    for (const [g, list] of groups) {
      if (activeGroup && g !== activeGroup) continue;
      let visible: NodeInfo[] | null = null;
      for (const n of list) {
        if (q && !searchTextOf(n).includes(q)) continue;
        flat.push(n);
        count++;
        if (!visible) visible = [];
        visible.push(n);
      }
      if (visible) grouped.push({ g, total: list.length, visible });
    }
    return { flat, grouped, count };
  }, [groups, activeQuery, activeGroup]);

  const visibleCount = filtered.count;

  const openLogin = useCallback(() => setLoginOpen(true), []);
  const closeLogin = useCallback(() => setLoginOpen(false), []);

  const showSummary = d.showSummary;
  const showSkeleton = d.loading && d.nodes.length === 0;
  const showError = d.error && d.nodes.length === 0;
  const showEmpty = !d.loading && !d.error && d.nodes.length > 0 && visibleCount === 0;

  return (
    <div className="km-layout ss-layout">
      <a className="ss-skip" href="#ss-nodes">Skip to nodes</a>
      <div className="ss-bg" aria-hidden="true" />

      <Header
        view={d.view}
        appearance={d.appearance}
        session={d.session}
        onToggleView={d.toggleView}
        onToggleTheme={d.toggleTheme}
        onLogin={openLogin}
        onLogout={d.logout}
      />

      <main className="km-main ss-main km-page km-page-instance">
        {showSummary ? <Summary nodes={d.nodes} live={d.live} /> : null}

        {showSearch ? (
          <div className="ss-bar-row">
            <label className="ss-search" id="ss-search-wrap">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
              <input
                id="ss-search"
                ref={searchRef}
                type="search"
                aria-label={t('search')}
                value={d.query}
                onChange={(ev) => d.setQuery(ev.target.value)}
                autoComplete="off"
                spellCheck={false}
                placeholder={t('searchPlaceholder')}
              />
              <kbd>/</kbd>
            </label>
            <Chips nodes={d.nodes} groups={groups} group={d.group} onGroup={d.setGroup} />
          </div>
        ) : null}

        <div className="ss-table-wrap">
          <div className="ss-listhead" id="ss-listhead" aria-hidden="true">
            <span>{t('colStatus')}</span>
            <span>{t('colName')}</span>
            <span>{t('colOs')}</span>
            <span>{t('colLocation')}</span>
            <span>{t('colUptime')}</span>
            <span>{t('colLoad')}</span>
            <span>{t('colSpeed')}{HEAD_ARROWS}</span>
            <span>{t('colTraffic')}{HEAD_ARROWS}</span>
            <span>{t('colCore')}</span>
            <span>{t('colMemory')}</span>
            <span>{t('colDisk')}</span>
          </div>

          {showSkeleton ? (
            <div className="ss-groups" id="ss-nodes">
              <div className="ss-nodes">
                {[0, 1, 2, 3].map((i) => <div className="ss-skeleton" key={i} />)}
              </div>
            </div>
          ) : (
            <NodeList
              flat={filtered.flat}
              grouped={filtered.grouped}
              live={d.live}
              view={d.view}
              onOpen={d.openNode}
            />
          )}
        </div>

        {showError || showEmpty ? (
          <div className="ss-state" id="ss-state">
            <div className="ss-state-in">
              <strong>{showError ? t('errTitle') : t('emptyTitle')}</strong>
              <p>{showError ? t('errDesc') : t('emptyDesc')}</p>
              {showError ? (
                <button className="ss-retry" type="button" onClick={() => window.location.reload()}>{t('retry')}</button>
              ) : null}
            </div>
          </div>
        ) : null}
      </main>

      <Footer version={d.version} themeVersion={d.VERSION} />

      <Suspense fallback={null}>
        {d.activeNode ? (
          <NodeDetail
            node={d.activeNode}
            live={d.live}
            tasks={d.tasks}
            setTasks={d.setTasks}
            getRecords={d.getRecords}
            onClose={d.closeNode}
          />
        ) : null}

        {loginOpen ? <LoginDialog onClose={closeLogin} onLogin={d.login} /> : null}
      </Suspense>

      <BackToTop />

      <AppearanceFab
        appearance={d.appearance}
        accent={d.accent}
        backgroundGrid={d.backgroundGrid}
        view={d.view}
        showSummary={d.showSummary}
        showSearch={d.showSearch}
        mobileShowTraffic={d.mobileShowTraffic}
        cardColumns={d.cardColumns}
        hasCustom={d.hasCustomAppearance}
        onChangeAppearance={d.setAppearanceMode}
        onChangeAccent={d.setAccentColor}
        onChangeGrid={d.setGridEnabled}
        onChangeView={d.setViewMode}
        onChangeShowSummary={d.setShowSummaryEnabled}
        onChangeShowSearch={d.setShowSearchEnabled}
        onChangeMobileTraffic={d.setMobileTrafficEnabled}
        onChangeCardColumns={d.setCardColumnsWidth}
        onReset={d.resetAppearance}
      />

      <div className={'ss-toast' + (d.toast ? ' is-on' : '')} id="ss-toast" role="status" aria-live="polite" hidden={!d.toast}>{d.toast ? t(d.toast) : ''}</div>
    </div>
  );
}
