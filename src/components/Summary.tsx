import { t, tf, num, splitBytes, fmtSpeed, compactBytes } from '../lib/core';
import type { NodeInfo, NodeStatus } from '../lib/types';

interface Props {
  nodes: NodeInfo[];
  statuses: Record<string, NodeStatus>;
  online: Set<string>;
}

export default function Summary({ nodes, statuses, online }: Props) {
  let onlineCount = 0, cpuSum = 0, cpuN = 0, cpuMax = 0;
  let down = 0, up = 0, tDown = 0, tUp = 0;

  nodes.forEach((n) => {
    if (online.has(n.uuid)) onlineCount++;
    const st = statuses[n.uuid];
    if (!st) return;
    const c = num(st.cpu && st.cpu.usage);
    if (st.cpu) { cpuSum += c; cpuN++; cpuMax = Math.max(cpuMax, c); }
    down += num(st.network && st.network.down);
    up += num(st.network && st.network.up);
    tDown += num(st.network && st.network.totalDown);
    tUp += num(st.network && st.network.totalUp);
  });

  const avgCpu = cpuN ? cpuSum / cpuN : 0;
  const dP = splitBytes(down), uP = splitBytes(up), tdP = splitBytes(tDown + tUp);

  return (
    <section className="ss-summary" id="ss-summary" aria-label="Overview">
      <div className="ss-stat">
        <span className="ss-stat-k">{t('statOnline')}</span>
        <span className="ss-stat-v"><b>{onlineCount}</b><i>/</i><i>{nodes.length}</i></span>
        <span className="ss-stat-sub">{nodes.length - onlineCount > 0 ? tf('nOffline', { n: nodes.length - onlineCount }) : t('allOnline')}</span>
      </div>
      <div className="ss-stat">
        <span className="ss-stat-k">{t('statCpu')}</span>
        <span className="ss-stat-v"><b>{avgCpu.toFixed(1)}</b><i>%</i></span>
        <span className="ss-stat-sub">{tf('peak', { v: cpuMax.toFixed(1) + '%' })}</span>
      </div>
      <div className="ss-stat">
        <span className="ss-stat-k">{t('statNet')}</span>
        <span className="ss-stat-v"><i>↓</i><b>{dP[0]}</b><u>{dP[1]}/s</u></span>
        <span className="ss-stat-sub">↑ {fmtSpeed(up)}</span>
      </div>
      <div className="ss-stat">
        <span className="ss-stat-k">{t('statTraffic')}</span>
        <span className="ss-stat-v"><b>{tdP[0]}</b><u>{tdP[1]}</u></span>
        <span className="ss-stat-sub">↓ {compactBytes(tDown)} &nbsp; ↑ {compactBytes(tUp)}</span>
      </div>
    </section>
  );
}
