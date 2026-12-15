import { useEffect, useRef, useState } from 'react';
import { ACCENTS, t } from '../lib/core';
import type { Accent, Appearance, CardDensity, View } from '../lib/types';

interface Props {
  appearance: Appearance;
  accent: Accent;
  backgroundGrid: boolean;
  view: View;
  showSummary: boolean;
  showSearch: boolean;
  mobileShowTraffic: boolean;
  cardColumns: CardDensity;
  hasCustom: boolean;
  onChangeAppearance: (value: Appearance) => void;
  onChangeAccent: (value: Accent) => void;
  onChangeGrid: (value: boolean) => void;
  onChangeView: (value: View) => void;
  onChangeShowSummary: (value: boolean) => void;
  onChangeShowSearch: (value: boolean) => void;
  onChangeMobileTraffic: (value: boolean) => void;
  onChangeCardColumns: (value: CardDensity) => void;
  onReset: () => void;
}

const ACCENT_META: Record<Accent, { hue: number; labelKey: string }> = {
  green: { hue: 145, labelKey: 'accentGreen' },
  cyan: { hue: 187, labelKey: 'accentCyan' },
  blue: { hue: 213, labelKey: 'accentBlue' },
  violet: { hue: 265, labelKey: 'accentViolet' },
  amber: { hue: 38, labelKey: 'accentAmber' },
  rose: { hue: 349, labelKey: 'accentRose' }
};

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

export default function AppearanceFab(props: Props) {
  const {
    appearance, accent, backgroundGrid, view,
    showSummary, showSearch, mobileShowTraffic, cardColumns, hasCustom,
    onChangeAppearance, onChangeAccent, onChangeGrid,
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
          aria-label={t('appearanceSettings')}
        >
          <div className="ss-fab-head">
            <span className="ss-fab-title">{t('appearanceSettings')}</span>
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
            <div className="ss-fab-group-title">{t('displaySection')}</div>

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

            <div className={'ss-fab-sec ss-fab-card-density' + (view !== 'grid' ? ' is-dim' : '')}>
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
          </div>

          <div className="ss-fab-group">
            <div className="ss-fab-group-title">{t('appearanceSection')}</div>

            <div className="ss-fab-sec">
              <div className="ss-fab-label">{t('appearanceMode')}</div>
              <div className="ss-fab-seg" role="group" aria-label={t('appearanceMode')}>
                <button
                  type="button"
                  className={'ss-fab-seg-btn' + (appearance === 'light' ? ' is-active' : '')}
                  aria-pressed={appearance === 'light'}
                  onClick={() => onChangeAppearance('light')}
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" />
                  </svg>
                  <span>{t('appearanceLight')}</span>
                </button>
                <button
                  type="button"
                  className={'ss-fab-seg-btn' + (appearance === 'dark' ? ' is-active' : '')}
                  aria-pressed={appearance === 'dark'}
                  onClick={() => onChangeAppearance('dark')}
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 13.4A8.2 8.2 0 0 1 10.6 4a8.4 8.4 0 1 0 9.4 9.4Z" />
                  </svg>
                  <span>{t('appearanceDark')}</span>
                </button>
                <button
                  type="button"
                  className={'ss-fab-seg-btn' + (appearance === 'system' ? ' is-active' : '')}
                  aria-pressed={appearance === 'system'}
                  onClick={() => onChangeAppearance('system')}
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4.5" width="18" height="12" rx="1.8" />
                    <path d="M8.5 19.5h7M12 16.5v3" />
                  </svg>
                  <span>{t('appearanceSystem')}</span>
                </button>
              </div>
            </div>

            <div className="ss-fab-sec">
              <div className="ss-fab-label">{t('appearanceAccent')}</div>
              <div className="ss-fab-swatches" role="group" aria-label={t('appearanceAccent')}>
                {ACCENTS.map((item) => {
                  const meta = ACCENT_META[item];
                  const active = accent === item;
                  const label = t(meta.labelKey);
                  return (
                    <button
                      key={item}
                      type="button"
                      className={'ss-fab-swatch' + (active ? ' is-active' : '')}
                      title={label}
                      aria-label={label}
                      aria-pressed={active}
                      style={{ ['--swatch-h' as any]: meta.hue }}
                      onClick={() => onChangeAccent(item)}
                    />
                  );
                })}
              </div>
            </div>

            <SwitchRow
              label={t('appearanceGrid')}
              checked={backgroundGrid}
              onToggle={() => onChangeGrid(!backgroundGrid)}
            />
          </div>
        </div>
      ) : null}

      <button
        type="button"
        id="ss-appearance-fab"
        className={'ss-fab' + (open ? ' is-open' : '')}
        title={t('appearanceSettings')}
        aria-label={t('appearanceSettings')}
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
        <span className="ss-fab-dot" aria-hidden="true" />
      </button>
    </div>
  );
}
