import {
  t, num, clamp, pct, level, osShort, pad2,
  fmtBytes, compactBytes, splitBytes, fmtUptime, fmtUptimeShort
} from '../lib/core';
import type { NodeInfo, NodeStatus, ThemeConfig, View } from '../lib/types';
import { flagUrl, regionLabel, osIconUrl } from '../lib/icons';

interface Props {
  node: NodeInfo;
  index: number;
  status?: NodeStatus;
  online: boolean;
  synced: boolean;
  cfg: ThemeConfig;
  view: View;
  onOpen: (uuid: string) => void;
}

const ICO_IN = <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v13" /><path d="m6 12 6 6 6-6" /></svg>;
const ICO_OUT = <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V6" /><path d="m6 12 6-6 6 6" /></svg>;

function fmtMetric(v: number): string {
  return isFinite(Number(v)) ? Number(v).toFixed(1) : '\u2014';
}

function Metric({ name, label, value, bar, title }: { name: string; label: string; value: string; bar: number; title?: string }) {
  return (
    <div className="ss-metric">
      <span className="ss-metric-k">{label}</span>
      <span className="ss-metric-v" data-m={name} title={title}>{value}<i>%</i></span>
      <span className="ss-bar" data-lvl={level(bar)} data-bar={name}>
        <i style={{ width: clamp(bar, 0, 100).toFixed(1) + '%' }} />
      </span>
    </div>
  );
}

function Speed({ dir, icon, value }: { dir: 'in' | 'out'; icon: React.ReactNode; value: any }) {
  const p = splitBytes(value);
  return (
    <span className="ss-net-item" data-dir={dir} data-net={dir}>
      {icon}<b>{p[0]}<u>{p[1]}/s</u></b>
    </span>
  );
}

function OsIcon({ os }: { os?: string }) {
  const url = osIconUrl(os);
  const label = osShort(os) || 'Linux';
  return url
    ? <img className="ss-os-img" src={url} alt="" title={label} />
    : <span className="ss-os-ico ss-os-ico-generic" title={label}>◉</span>;
}

function BarPct({ value, title }: { value: number; title?: string }) {
  const valid = isFinite(value);
  const v = valid ? clamp(value, 0, 100) : 0;
  const tone = v >= 90 ? 'crit' : v >= 80 ? 'warn' : 'ok';
  const full = valid ? v.toFixed(2) : '';
  const dotIdx = full.indexOf('.');
  return (
    <span className="ss-mini-bar" data-lvl={tone} title={title}>
      <i style={{ width: v.toFixed(1) + '%' }} />
      <em>
        {valid ? (
          <>
            {full.slice(0, dotIdx)}
            <span className="ss-pct-dec">{full.slice(dotIdx)}</span>%
          </>
        ) : '\u2014'}
      </em>
    </span>
  );
}

function Pair({ down, up }: { down: string; up: string }) {
  return <span className="ss-pair"><b>{down}</b><i>|</i><b>{up}</b></span>;
}

export default function NodeCard({ node, index, status, online, synced, cfg, view, onOpen }: Props) {
  const region = node.region || '';
  const regionText = regionLabel(region);
  const flagSrc = flagUrl(region);
  const flagNode = flagSrc
    ? <img className="ss-flag" src={flagSrc} alt={regionText} title={regionText} loading="lazy" decoding="async" />
    : (regionText ? <span className="ss-flag-txt" title={regionText}>{regionText.slice(0, 3)}</span> : null);

  const subParts: string[] = [];
  if (osShort(node.os)) subParts.push(osShort(node.os));
  if (node.cpu_cores) subParts.push(node.cpu_cores + 'C');

  const isOnline = !!status && online;
  const stateText = !synced ? '\u2014' : online ? 'ONLINE' : 'OFFLINE';

  const cpuV = status ? num(status.cpu && status.cpu.usage) : NaN;
  const ramUsed = status && status.ram && status.ram.used;
  const ramTotal = status && status.ram && status.ram.total;
  const memV = status ? pct(ramUsed, ramTotal) : NaN;
  const diskUsed = status && status.disk && status.disk.used;
  const diskTotal = status && status.disk && status.disk.total;
  const diskV = status ? pct(diskUsed, diskTotal) : NaN;

  if (view === 'list') {
    const hasData = !!status && online;
    const na = '-';
    const net = status && status.network;
    const uptimeText = hasData && status ? fmtUptimeShort(status.uptime) : na;
    const loadText = hasData && status && status.load ? num(status.load.load1).toFixed(2) : na;
    const speedDown = hasData ? compactBytes(net && net.down) : na;
    const speedUp = hasData ? compactBytes(net && net.up) : na;
    const trafficDown = hasData ? compactBytes(net && net.totalDown) : na;
    const trafficUp = hasData ? compactBytes(net && net.totalUp) : na;
    const osLabel = osShort(node.os) || 'Linux';
    const click = () => onOpen(node.uuid);
    const keydown = (ev: React.KeyboardEvent) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); click(); }
    };

    return (
      <article
        className={'km-node-card ss-node ss-tr' + (hasData ? ' is-online' : '') + (!online ? ' is-offline' : '')}
        tabIndex={0}
        data-uuid={node.uuid}
        onClick={click}
        onKeyDown={keydown}
      >
        <span className="ss-td ss-td-state"><i className="ss-dot" aria-label={online ? 'online' : 'offline'} /></span>
        <span className="ss-td ss-td-name" title={node.name || node.uuid}>{node.name || node.uuid}</span>
        <span className="ss-td ss-td-os"><OsIcon os={node.os} /><span>{osLabel}</span></span>
        <span className="ss-td ss-td-loc">
          {hasData ? (
            <>
              {flagSrc ? <img className="ss-flag-img" src={flagSrc} alt="" title={regionText} loading="lazy" decoding="async" /> : null}
              <b title={regionText || undefined}>{regionText || na}</b>
            </>
          ) : null}
        </span>
        <span className="ss-td ss-td-num">{uptimeText}</span>
        <span className="ss-td ss-td-num">{loadText}</span>
        <span className="ss-td ss-td-num ss-td-speed">
          <Pair down={speedDown} up={speedUp} />
          <span className="ss-mobile-traffic"><Pair down={trafficDown} up={trafficUp} /></span>
        </span>
        <span className="ss-td ss-td-num"><Pair down={trafficDown} up={trafficUp} /></span>
        <span className="ss-td ss-td-bar">
          <BarPct value={hasData && isFinite(cpuV) ? num(cpuV) : 0} />
        </span>
        <span className="ss-td ss-td-bar">
          <BarPct value={hasData ? num(memV) : 0} title={hasData ? fmtBytes(ramUsed) + ' / ' + fmtBytes(ramTotal) : undefined} />
        </span>
        <span className="ss-td ss-td-bar">
          <BarPct value={hasData ? num(diskV) : 0} title={hasData ? fmtBytes(diskUsed) + ' / ' + fmtBytes(diskTotal) : undefined} />
        </span>
      </article>
    );
  }

  return (
    <article
      className={'km-node-card ss-node' + (isOnline ? ' is-online' : '') + (!online ? ' is-offline' : '')}
      tabIndex={0}
      data-uuid={node.uuid}
      onClick={() => onOpen(node.uuid)}
      onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onOpen(node.uuid); } }}
    >
      <header className="ss-node-head">
        <span className="ss-idx">{pad2(index)}</span>
        {flagNode}
        <span className="ss-name-wrap">
          <span className="ss-name" title={node.name || node.uuid}>{node.name || node.uuid}</span>
          <span className="ss-sub">{subParts.join(' · ')}</span>
        </span>
        <span className="ss-pill" data-state>{stateText}</span>
      </header>

      <div className="ss-metrics">
        <Metric name="cpu" label="CPU" value={fmtMetric(cpuV)} bar={num(cpuV)} />
        <Metric name="mem" label={t('mem')} value={fmtMetric(memV)} bar={num(memV)} title={status ? fmtBytes(ramUsed) + ' / ' + fmtBytes(ramTotal) : undefined} />
        <Metric name="disk" label={t('disk')} value={fmtMetric(diskV)} bar={num(diskV)} title={status ? fmtBytes(diskUsed) + ' / ' + fmtBytes(diskTotal) : undefined} />
      </div>

      <div className="ss-net">
        <Speed dir="in" icon={ICO_IN} value={status && status.network && status.network.down} />
        <Speed dir="out" icon={ICO_OUT} value={status && status.network && status.network.up} />
      </div>

      <footer className="ss-node-foot">
        <span className="ss-f"><i>{t('load')}</i><b data-f="load">{status && status.load ? num(status.load.load1).toFixed(2) : '\u2014'}</b></span>
        <span className="ss-f"><i>{t('uptime')}</i><b data-f="uptime">{status ? fmtUptime(status.uptime) : '\u2014'}</b></span>
        <span className="ss-f"><i>{t('conn')}</i><b data-f="conn">{status ? String(num(status.connections && status.connections.tcp)) : '\u2014'}</b></span>
        <span className="ss-f" data-f="trafficWrap">
          <i>{t('traffic')}</i>
          <b data-f="traffic">
            ↓{compactBytes(status && status.network && status.network.totalDown)} ↑{compactBytes(status && status.network && status.network.totalUp)}
          </b>
        </span>
      </footer>
    </article>
  );
}
