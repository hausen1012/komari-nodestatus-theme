import { memo, useEffect, useRef, useState } from 'react';
import { t } from '../lib/core';
import type { CardDensity, View } from '../lib/types';

interface Props {
  view: View;
  showSummary: boolean;
  showSearch: boolean;
  mobileShowTraffic: boolean;
  cardColumns: CardDensity;
  hasCustom: boolean;
  onChangeView: (value: View) => void;
  onChangeShowSummary: (value: boolean) => void;
  onChangeShowSearch: (value: boolean) => void;
  onChangeMobileTraffic: (value: boolean) => void;
  onChangeCardColumns: (value: CardDensity) => void;
  onReset: () => void;
}

function SwitchRow({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <div className="ss-fab-switch-row">
      <span className="ss-fab-row-label">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={'ss-switch' + (checked ? ' is-on' : '')}
        onClick={onToggle}
      >
        <span className="ss-switch-thumb" />
      </button>
    </div>
  );
}

const AppearanceFab = memo(function AppearanceFab(props: Props) {
  const {
    view, showSummary, showSearch, mobileShowTraffic, cardColumns, hasCustom,
    onChangeView, onChangeShowSummary, onChangeShowSearch,
    onChangeMobileTraffic, onChangeCardColumns, onReset
  } = props;
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (ev: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="ss-fab-wrap" ref={wrapRef}>
      {open ? (
        <div
          className="ss-fab-panel"
          id="ss-appearance-panel"
          role="dialog"
          aria-label={t('displaySection')}
        >
          <div className="ss-fab-head">
            <span className="ss-fab-title">{t('displaySection')}</span>
            <button
              className="ss-fab-reset"
              type="button"
              onClick={onReset}
              disabled={!hasCustom}
            >
              {t('appearanceReset')}
            </button>
          </div>

          <div className="ss-fab-group">
            <SwitchRow
              label={t('displaySummary')}
              checked={showSummary}
              onToggle={() => onChangeShowSummary(!showSummary)}
            />
            <SwitchRow
              label={t('displaySearch')}
              checked={showSearch}
              onToggle={() => onChangeShowSearch(!showSearch)}
            />
            <SwitchRow
              label={t('displayMobileTraffic')}
              checked={mobileShowTraffic}
              onToggle={() => onChangeMobileTraffic(!mobileShowTraffic)}
            />

            <div className="ss-fab-sec">
              <div className="ss-fab-label">{t('displayView')}</div>
              <div className="ss-fab-seg ss-fab-seg-2" role="group" aria-label={t('displayView')}>
                <button
                  type="button"
                  className={'ss-fab-seg-btn' + (view === 'list' ? ' is-active' : '')}
                  aria-pressed={view === 'list'}
                  onClick={() => onChangeView('list')}
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 6.5h16M4 12h16M4 17.5h16" />
                  </svg>
                  <span>{t('viewList')}</span>
                </button>
                <button
                  type="button"
                  className={'ss-fab-seg-btn' + (view === 'grid' ? ' is-active' : '')}
                  aria-pressed={view === 'grid'}
                  onClick={() => onChangeView('grid')}
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
                    <rect x="13.5" y="3.5" width="7" height="7" rx="1.4" />
                    <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
                    <rect x="13.5" y="13.5" width="7" height="7" rx="1.4" />
                  </svg>
                  <span>{t('viewGrid')}</span>
                </button>
              </div>
            </div>

            {view === 'grid' ? (
              <div className="ss-fab-sec ss-fab-card-density">
                <div className="ss-fab-label">{t('displayCardColumns')}</div>
                <div className="ss-fab-seg" role="group" aria-label={t('displayCardColumns')}>
                  {(['compact', 'standard', 'wide'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={'ss-fab-seg-btn' + (cardColumns === mode ? ' is-active' : '')}
                      aria-pressed={cardColumns === mode}
                      onClick={() => onChangeCardColumns(mode)}
                    >
                      {t(mode === 'compact' ? 'cardCompact' : mode === 'wide' ? 'cardWide' : 'cardStandard')}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        id="ss-appearance-fab"
        className={'ss-fab' + (open ? ' is-open' : '')}
        title={t('displaySection')}
        aria-label={t('displaySection')}
        aria-expanded={open}
        aria-controls="ss-appearance-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="12" r="2" />
          <circle cx="17" cy="17" r="2" />
        </svg>
      </button>
    </div>
  );
});

export default AppearanceFab;
