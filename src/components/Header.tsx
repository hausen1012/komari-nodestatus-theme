import { t } from '../lib/core';
import type { LiveKind } from '../lib/types';

interface Props {
  live: LiveKind;
  clock: string;
  view: 'list' | 'grid';
  lang: 'zh-CN' | 'en';
  appearance: string;
  onRefresh: () => void;
  onToggleView: () => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onSearch: () => void;
}

const liveKey: Record<LiveKind, string> = {
  ws: 'liveWs', poll: 'livePoll', dead: 'liveDead', idle: 'liveIdle'
};

export default function Header(props: Props) {
  const { live, clock, view, lang, appearance, onRefresh, onToggleView, onToggleLang, onToggleTheme, onSearch } = props;
  return (
    <header className="km-navbar ss-header">
      <div className="ss-head-in">
        <a className="ss-brand" href="#" aria-label="ServerStatus">
          <span className="ss-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="3" y="4" width="18" height="5" rx="1.4" />
              <rect x="3" y="15" width="18" height="5" rx="1.4" />
              <path d="M6.5 6.5h.01M6.5 17.5h.01" strokeWidth="2.4" />
            </svg>
          </span>
          <span className="ss-brand-text">
            <strong>SERVER STATUS</strong>
            <em>{t('brandSub')}</em>
          </span>
        </a>

        <div className="ss-statusline">
          <span className="ss-live" data-live={live} id="ss-live">
            <i aria-hidden="true" />
            <span id="ss-live-text">{t(liveKey[live])}</span>
          </span>
          <time className="ss-clock">{clock || '--:--:--'}</time>
        </div>

        <div className="ss-tools">
          <button className="ss-btn" id="ss-search-btn" type="button" title={t('search')} aria-label={t('search')} onClick={onSearch}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
          </button>
          <button className="ss-btn" id="ss-refresh" type="button" title={t('refresh')} aria-label={t('refresh')} onClick={onRefresh}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9" /><path d="M20 4v4.5h-4.5" /></svg>
          </button>
          <button className="ss-btn" id="ss-view" type="button" title={t('viewToggle')} aria-label={t('viewToggle')} aria-pressed={view === 'grid'} onClick={onToggleView}>
            <svg className="ss-ico-grid" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.4" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.4" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.4" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.4" /></svg>
            <svg className="ss-ico-list" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M4 6.5h16M4 12h16M4 17.5h16" /></svg>
          </button>
          <button className="ss-btn" id="ss-lang" type="button" title={t('langToggle')} aria-label={t('langToggle')} onClick={onToggleLang}>
            <span id="ss-lang-label">{lang === 'zh-CN' ? 'EN' : '中'}</span>
          </button>
          <button className="ss-btn" id="ss-theme" type="button" title={t('themeToggle')} aria-label={t('themeToggle')} onClick={onToggleTheme} data-appearance={appearance}>
            <svg className="ss-ico-moon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13.4A8.2 8.2 0 0 1 10.6 4a8.4 8.4 0 1 0 9.4 9.4Z" /></svg>
            <svg className="ss-ico-sun" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" /></svg>
          </button>
        </div>
      </div>
    </header>
  );
}
