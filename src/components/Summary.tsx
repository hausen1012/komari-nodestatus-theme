import { t, num, splitBytes, fmtBytes, fmtSpeed } from '../lib/core';
import { regionLabel } from '../lib/icons';
import type { NodeInfo, NodeStatus } from '../lib/types';

interface Props {
  nodes: NodeInfo[];
  statuses: Record<string, NodeStatus>;
  online: Set<string>;
}

export default function Summary({ nodes, statuses, online }: Props) {
  let onlineCount = 0;
  let down = 0, up = 0, tDown = 0, tUp = 0;
  const regionMap = new Map<string, number>();

  nodes.forEach((n) => {
    if (online.has(n.uuid)) {
      onlineCount++;
      const label = regionLabel(n.region);
      if (label) regionMap.set(label, (regionMap.get(label) || 0) + 1);
    }
    const st = statuses[n.uuid];
    if (!st) return;
    down += num(st.network && st.network.down);
    up += num(st.network && st.network.up);
    tDown += num(st.network && st.network.totalDown);
    tUp += num(st.network && st.network.totalUp);
  });

  const regionCount = regionMap.size;
  const uP = splitBytes(up), tuP = splitBytes(tUp);

  return (
    <section className="ss-summary" id="ss-summary" aria-label="总览">
      <div className="ss-stat">
        <span className="ss-stat-k">{t('statOnline')}</span>
        <span className="ss-stat-v"><b>{onlineCount}</b><i>/</i><i>{nodes.length}</i></span>
      </div>

      <div className="ss-stat">
        <span className="ss-stat-k">{t('statRegions')}</span>
        <span className="ss-stat-v"><b>{regionCount}</b><i>{t('regionUnit')}</i></span>
      </div>

      <div className="ss-stat">
        <span className="ss-stat-k">{t('statTraffic')}</span>
        <span className="ss-stat-v"><i>↑</i><b>{tuP[0]}</b><u>{tuP[1]}</u></span>
        <span className="ss-stat-sub">↓ {fmtBytes(tDown)}</span>
      </div>

      <div className="ss-stat">
        <span className="ss-stat-k">{t('statNet')}</span>
        <span className="ss-stat-v"><i>↑</i><b>{uP[0]}</b><u>{uP[1]}/s</u></span>
        <span className="ss-stat-sub">↓ {fmtSpeed(down)}</span>
      </div>
    </section>
  );
}
