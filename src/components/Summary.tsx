import { memo, useMemo } from 'react';
import { t, num, splitBytes } from '../lib/core';
import { flagUrl, regionLabel } from '../lib/icons';
import { useLiveAll, type LiveStore } from '../lib/live';
import type { NodeInfo } from '../lib/types';

interface Props {
  nodes: NodeInfo[];
  live: LiveStore;
}

const ICO_ONLINE = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="6" rx="1.5" />
    <rect x="3" y="14" width="18" height="6" rx="1.5" />
    <path d="M7 7h.01M7 17h.01" strokeWidth="2.4" />
  </svg>
);

const ICO_REGION = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3.6 9h16.8M3.6 15h16.8" />
    <path d="M12 3a13.5 13.5 0 0 0 0 18M12 3a13.5 13.5 0 0 1 0 18" />
  </svg>
);

const ICO_TRAFFIC = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 4v16M7 4l-3 3M7 4l3 3" />
    <path d="M17 20V4M17 20l-3-3M17 20l3-3" />
  </svg>
);

const ICO_NET = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />
  </svg>
);

const Summary = memo(function Summary({ nodes, live }: Props) {
  const { statuses, online } = useLiveAll(live);
  const stats = useMemo(() => {
    let onlineCount = 0;
    let down = 0, up = 0, tDown = 0, tUp = 0;
    const regionMap = new Map<string, { count: number; flag: string }>();

    nodes.forEach((n) => {
      if (online.has(n.uuid)) {
        onlineCount++;
        const label = regionLabel(n.region);
        if (label) {
          const prev = regionMap.get(label);
          if (prev) {
            prev.count += 1;
          } else {
            regionMap.set(label, { count: 1, flag: flagUrl(n.region) });
          }
        }
      }
      const st = statuses[n.uuid];
      if (!st) return;
      down += num(st.network && st.network.down);
      up += num(st.network && st.network.up);
      tDown += num(st.network && st.network.totalDown);
      tUp += num(st.network && st.network.totalUp);
    });

    const totalNodes = nodes.length;
    const onlinePct = totalNodes > 0 ? Math.round((onlineCount / totalNodes) * 100) : 0;
    const onlineTone = totalNodes === 0 ? 'muted' : onlineCount === totalNodes ? 'ok' : onlineCount > 0 ? 'warn' : 'crit';

    const regionCount = regionMap.size;
    const topRegions = Array.from(regionMap.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6);
    const extraRegions = Math.max(0, regionCount - topRegions.length);

    return {
      onlineCount,
      totalNodes,
      onlinePct,
      onlineTone,
      regionCount,
      topRegions,
      extraRegions,
      uP: splitBytes(up),
      dP: splitBytes(down),
      tuP: splitBytes(tUp),
      tdP: splitBytes(tDown)
    };
  }, [nodes, statuses, online]);

  const {
    onlineCount, totalNodes, onlinePct, onlineTone,
    regionCount, topRegions, extraRegions, uP, dP, tuP, tdP
  } = stats;

  return (
    <section className="ss-summary" id="ss-summary" aria-label={t('summaryLabel')}>
      <div className="ss-stat" data-tone={onlineTone}>
        <div className="ss-stat-head">
          <span className="ss-stat-k">{ICO_ONLINE}<span>{t('statOnline')}</span></span>
          <span className="ss-stat-badge" data-tone={onlineTone}>{onlinePct}%</span>
        </div>
        <div className="ss-stat-v">
          <b>{onlineCount}</b>
          <span className="ss-stat-sep">/</span>
          <span className="ss-stat-total">{totalNodes}</span>
        </div>
        <div className="ss-stat-bar" aria-hidden="true">
          <i style={{ width: `${onlinePct}%` }} />
        </div>
      </div>

      <div className="ss-stat">
        <div className="ss-stat-head">
          <span className="ss-stat-k">{ICO_REGION}<span>{t('statRegions')}</span></span>
        </div>
        <div className="ss-stat-v">
          <b>{regionCount}</b>
          <span className="ss-stat-unit">{t('regionUnit')}</span>
        </div>
        <div className="ss-stat-flags">
          {topRegions.length > 0 ? (
            <>
              {topRegions.map(([label, info]) =>
                info.flag ? (
                  <img key={label} className="ss-stat-flag" src={info.flag} alt={label} title={`${label} (${info.count})`} />
                ) : (
                  <span key={label} className="ss-stat-flag-tag" title={`${label} (${info.count})`}>{label}</span>
                )
              )}
              {extraRegions > 0 ? <span className="ss-stat-flag-more">+{extraRegions}</span> : null}
            </>
          ) : (
            <span className="ss-stat-empty">—</span>
          )}
        </div>
      </div>

      <div className="ss-stat">
        <div className="ss-stat-head">
          <span className="ss-stat-k">{ICO_TRAFFIC}<span>{t('statTraffic')}</span></span>
        </div>
        <div className="ss-stat-v">
          <span className="ss-stat-dir is-out" aria-hidden="true">↑</span>
          <b>{tuP[0]}</b>
          <span className="ss-stat-unit">{tuP[1]}</span>
        </div>
        <div className="ss-stat-sub">
          <span className="ss-stat-dir is-in" aria-hidden="true">↓</span>
          <b>{tdP[0]}</b>
          <span className="ss-stat-unit">{tdP[1]}</span>
        </div>
      </div>

      <div className="ss-stat">
        <div className="ss-stat-head">
          <span className="ss-stat-k">{ICO_NET}<span>{t('statNet')}</span></span>
          <span className="ss-stat-live" aria-hidden="true" />
        </div>
        <div className="ss-stat-v">
          <span className="ss-stat-dir is-out" aria-hidden="true">↑</span>
          <b>{uP[0]}</b>
          <span className="ss-stat-unit">{uP[1]}/s</span>
        </div>
        <div className="ss-stat-sub">
          <span className="ss-stat-dir is-in" aria-hidden="true">↓</span>
          <b>{dP[0]}</b>
          <span className="ss-stat-unit">{dP[1]}/s</span>
        </div>
      </div>
    </section>
  );
});

export default Summary;
