import { memo, useEffect, useState } from 'react';
import { t } from '../lib/core';
import { adminUrl } from '../lib/api';
import type { Session } from '../lib/types';

interface Props {
  view: 'list' | 'grid';
  appearance: string;
  session: Session;
  brandIcon: string;
  brandTitle: string;
  brandSubtitle: string;
  onToggleView: () => void;
  onToggleTheme: () => void;
  onLogin: () => void;
  onLogout: () => void;
}

function isSafeIconUrl(url: string): boolean {
  if (!url) return false;
  return /^(https?:\/\/|\/(?!\/)|\.{1,2}\/|data:image\/)/i.test(url);
}

const Header = memo(function Header(props: Props) {
  const {
    view, appearance, session,
    brandIcon, brandTitle, brandSubtitle,
    onToggleView, onToggleTheme, onLogin, onLogout
  } = props;
  const [iconError, setIconError] = useState(false);

  useEffect(() => {
    setIconError(false);
  }, [brandIcon]);

  const showCustomIcon = isSafeIconUrl(brandIcon) && !iconError;
  const title = brandTitle.trim() || 'NODE STATUS';
  const subtitle = brandSubtitle.trim();

  return (
    <header className="km-navbar ss-header">
      <div className="ss-head-in">
        <a className="ss-brand" href="#" aria-label={title}>
          <span className={'ss-brand-mark' + (showCustomIcon ? ' is-custom' : '')} aria-hidden="true">
            {showCustomIcon ? (
              <img className="ss-brand-img" src={brandIcon} alt="" onError={() => setIconError(true)} />
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <rect x="3" y="4" width="18" height="5" rx="1.4" />
                <rect x="3" y="15" width="18" height="5" rx="1.4" />
                <path d="M6.5 6.5h.01M6.5 17.5h.01" strokeWidth="2.4" />
              </svg>
            )}
          </span>
          <span className={'ss-brand-text' + (subtitle ? '' : ' is-solo')}>
            <strong>{title}</strong>
            {subtitle ? <em>{subtitle}</em> : null}
          </span>
        </a>

        <div className="ss-tools">
          <button className="ss-btn" id="ss-view" type="button" title={t('viewToggle')} aria-label={t('viewToggle')} aria-pressed={view === 'grid'} onClick={onToggleView}>
            <svg className="ss-ico-grid" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.4" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.4" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.4" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.4" /></svg>
            <svg className="ss-ico-list" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M4 6.5h16M4 12h16M4 17.5h16" /></svg>
          </button>
          <button className="ss-btn" id="ss-theme" type="button" title={t('themeToggle')} aria-label={t('themeToggle')} onClick={onToggleTheme} data-appearance={appearance}>
            <svg className="ss-ico-moon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13.4A8.2 8.2 0 0 1 10.6 4a8.4 8.4 0 1 0 9.4 9.4Z" /></svg>
            <svg className="ss-ico-sun" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" /></svg>
          </button>
          <span className="ss-tools-sep" aria-hidden="true" />
          {session.logged_in ? (
            <>
              <a className="ss-btn ss-btn-auth" id="ss-admin" href={adminUrl()} title={t('adminPanel')} aria-label={t('adminPanel')}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8.5" r="3.4" /><path d="M4.8 19.5c.8-3.2 3.8-5.1 7.2-5.1s6.4 1.9 7.2 5.1" /></svg>
                <b className="ss-auth-label">{session.username || t('adminPanel')}</b>
              </a>
              <button className="ss-btn" id="ss-logout" type="button" title={t('logout')} aria-label={t('logout')} onClick={onLogout}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4.5h3a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-3" /><path d="M10.5 8 6 12l4.5 4" /><path d="M6.5 12H15" /></svg>
              </button>
            </>
          ) : (
            <button className="ss-btn ss-btn-auth" id="ss-login" type="button" title={t('login')} aria-label={t('login')} onClick={onLogin}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8.5" r="3.4" /><path d="M4.8 19.5c.8-3.2 3.8-5.1 7.2-5.1s6.4 1.9 7.2 5.1" /></svg>
              <b className="ss-auth-label">{t('login')}</b>
            </button>
          )}
        </div>
      </div>
    </header>
  );
});

export default Header;
