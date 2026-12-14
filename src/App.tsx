import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from './lib/core';
import { groupNodes, searchTextOf } from './lib/nodes';
import { useThemeData } from './lib/useThemeData';
import Header from './components/Header';
import Summary from './components/Summary';
import NodeList, { Chips } from './components/NodeList';
import NodeDetail from './components/NodeDetail';
import LoginDialog from './components/LoginDialog';

export default function App() {
  const d = useThemeData();
  const searchRef = useRef<HTMLInputElement>(null);
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    window.__ServerStatusTheme = window.__ServerStatusTheme || {};
    window.__ServerStatusTheme.version = d.VERSION;
    window.__ServerStatusTheme.config = d.cfg;
  }, [d.VERSION, d.cfg]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && d.modalUuid) { d.closeNode(); return; }
      if (ev.key === '/' && !d.modalUuid && !loginOpen && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        ev.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [d.modalUuid, d.closeNode, loginOpen]);

  const groups = useMemo(() => groupNodes(d.nodes), [d.nodes]);
  const visibleCount = useMemo(() => {
    const q = d.query.trim().toLowerCase();
    return d.nodes.filter((n) => {
      const okQ = !q || searchTextOf(n).includes(q);
      const okG = !d.group || (n.group || '') === d.group;
      return okQ && okG;
    }).length;
  }, [d.nodes, d.query, d.group]);

  const showSummary = d.cfg.show_summary !== false;
  const showSkeleton = d.loading && d.nodes.length === 0;
  const showError = d.error && d.nodes.length === 0;
  const showEmpty = !d.loading && !d.error && d.nodes.length > 0 && visibleCount === 0;

  return (
    <div className="km-layout ss-layout">
      <a className="ss-skip" href="#ss-nodes">Skip to nodes</a>
      <div className="ss-bg" aria-hidden="true" />

      <Header
        view={d.view}
        lang={d.lang}
        appearance={d.appearance}
        session={d.session}
        onToggleView={d.toggleView}
        onToggleLang={d.toggleLang}
        onToggleTheme={d.toggleTheme}
        onLogin={() => setLoginOpen(true)}
        onLogout={d.logout}
      />

      <main className="km-main ss-main km-page km-page-instance">
        {showSummary ? <Summary nodes={d.nodes} statuses={d.statuses} online={d.online} /> : null}

        <div className="ss-bar-row">
          <label className="ss-search" id="ss-search-wrap">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
            <input
              id="ss-search"
              ref={searchRef}
              type="search"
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

        <div className="ss-table-wrap">
          <div className="ss-listhead" id="ss-listhead" aria-hidden="true">
            <span>{t('colStatus')}</span>
            <span>{t('colName')}</span>
            <span>{t('colOs')}</span>
            <span>{t('colLocation')}</span>
            <span>{t('colUptime')}</span>
            <span>{t('colLoad')}</span>
            <span>{t('colSpeed')}↓↑</span>
            <span>{t('colTraffic')}↓↑</span>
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
              nodes={d.nodes}
              groups={groups}
              query={d.query}
              group={d.group}
              statuses={d.statuses}
              online={d.online}
              synced={d.synced}
              cfg={d.cfg}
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

      <footer className="km-footer ss-footer">
        <span className="ss-foot-brand">ServerStatus Theme</span>
        <span className="ss-foot-dot" aria-hidden="true" />
        <span>Powered by Komari Monitor.</span>
        <span className="ss-foot-dot" aria-hidden="true" />
        <span id="ss-foot-version" className="ss-foot-muted">{d.version}</span>
        <span className="ss-foot-actions">
          <button type="button" onClick={d.toggleView}>{d.view === 'list' ? 'Grid' : 'List'}</button>
          <button type="button" onClick={d.toggleTheme}>{d.appearance === 'light' ? 'Dark' : 'Light'}</button>
          <button type="button" onClick={d.toggleLang}>{d.lang === 'zh-CN' ? 'EN' : '中'}</button>
        </span>
      </footer>

      {d.activeNode ? (
        <NodeDetail
          node={d.activeNode}
          status={d.statuses[d.activeNode.uuid]}
          online={d.online.has(d.activeNode.uuid)}
          tasks={d.tasks}
          setTasks={d.setTasks}
          getRecords={d.getRecords}
          onClose={d.closeNode}
        />
      ) : null}

      {loginOpen ? <LoginDialog onClose={() => setLoginOpen(false)} onLogin={d.login} /> : null}

      <div className={'ss-toast' + (d.toast ? ' is-on' : '')} id="ss-toast" hidden={!d.toast}>{d.toast ? t(d.toast) : ''}</div>
    </div>
  );
}
