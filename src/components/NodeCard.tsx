import { memo } from 'react';
import {
  t, num, clamp, pct, level, osShort, pad2,
  fmtBytes, compactBytes, splitBytes, fmtUptime, fmtUptimeShort
} from '../lib/core';
import type { NodeInfo, NodeStatus, View } from '../lib/types';
import { flagUrl, regionLabel, osIconUrl } from '../lib/icons';

interface Props {
  node: NodeInfo;
  index: number;
  status?: NodeStatus;
  online: boolean;
  synced: boolean;
  view: View;
  onOpen: (uuid: string) => void;
}

const ICO_IN = <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v13" /><path d="m6 12 6 6 6-6" /></svg>;
const ICO_OUT = <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V6" /><path d="m6 12 6-6 6 6" /></svg>;

const SEG_COUNT = 32;
const SEG_INDICES = Array.from({ length: SEG_COUNT }, (_, i) => i);
const SEG_STEP = 100 / SEG_COUNT;

function fmtMetric(v: number): string {
  return isFinite(Number(v)) ? Number(v).toFixed(1) : '\u2014';
}

function SegmentedBar({ name, value }: { name: string; value: number }) {
  const valid = isFinite(value);
  const v = valid ? clamp(value, 0, 100) : 0;
  const lvl = level(v);

  return (
    <span
      className="ss-bar ss-seg-bar"
      data-lvl={lvl}
      data-bar={name}
      role="progressbar"
      aria-valuenow={valid ? Math.round(v) : 0}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {SEG_INDICES.map((idx) => {
        const segStart = idx * SEG_STEP;
        const fill = valid ? clamp(((v - segStart) / SEG_STEP) * 100, 0, 100) : 0;
        const isHead = fill > 0 && fill < 99.5;
        const cls = fill >= 99.5
          ? 'ss-seg is-on is-full'
          : isHead
            ? 'ss-seg is-on is-head'
            : 'ss-seg';
        return (
          <span key={idx} className={cls}>
            {fill > 0 ? <i style={{ width: fill.toFixed(1) + '%' }} /> : null}
          </span>
        );
      })}
    </span>
  );
}

function Metric({ name, label, sub, value, bar, title }: { name: string; label: string; sub?: string; value: string; bar: number; title?: string }) {
  const lvl = level(bar);
  return (
    <div className="ss-metric" data-lvl={lvl} data-metric={name}>
      <span className="ss-metric-head">
        <i className="ss-metric-pip" aria-hidden="true" />
        <span className="ss-metric-k">{label}</span>
        {sub ? <span className="ss-metric-sub">{sub}</span> : null}
      </span>
      <span className="ss-metric-v" data-m={name} title={title}>{value}<i>%</i></span>
      <SegmentedBar name={name} value={bar} />
    </div>
  );
}

function Speed({ dir, label, icon, value, total }: { dir: 'in' | 'out'; label: string; icon: React.ReactNode; value: any; total?: string }) {
  const p = splitBytes(value);
  const empty = num(value) <= 0;
  return (
    <span className={'ss-net-item' + (empty ? ' is-empty' : '')} data-dir={dir} data-net={dir}>
      <span className="ss-net-top">
        <span className="ss-net-ico">{icon}</span>
        <span className="ss-net-lbl">{label}</span>
        {total ? <span className="ss-net-tot">{total}</span> : null}
      </span>
      <b className="ss-net-val">{p[0]}<u>{p[1]}/s</u></b>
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

const NodeCard = memo(function NodeCard({ node, index, status, online, synced, view, onOpen }: Props) {
  const region = node.region || '';
  const regionText = regionLabel(region);
  const flagSrc = flagUrl(region);
  const flagNode = flagSrc
    ? <img className="ss-flag" src={flagSrc} alt={regionText} title={regionText} loading="lazy" decoding="async" />
    : (regionText ? <span className="ss-flag-txt" title={regionText}>{regionText.slice(0, 3)}</span> : null);

  const cpuV = status ? num(status.cpu && status.cpu.usage) : NaN;
  const ramUsed = status && status.ram && status.ram.used;
  const ramTotal = (status && status.ram && status.ram.total) || node.mem_total;
  const memV = status ? pct(ramUsed, ramTotal) : NaN;
  const diskUsed = status && status.disk && status.disk.used;
  const diskTotal = (status && status.disk && status.disk.total) || node.disk_total;
  const diskV = status ? pct(diskUsed, diskTotal) : NaN;

  const subParts: string[] = [];
  if (osShort(node.os)) subParts.push(osShort(node.os));
  if (node.cpu_cores) subParts.push(node.cpu_cores + 'C');
  if (ramTotal) subParts.push(compactBytes(ramTotal));
  if (node.virtualization) subParts.push(node.virtualization.toUpperCase());

  const isOnline = !!status && online;
  const stateText = !synced ? '\u2014' : online ? 'ONLINE' : 'OFFLINE';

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

  const cpuSub = node.cpu_cores ? node.cpu_cores + 'C' : undefined;
  const memSub = isOnline && ramTotal ? compactBytes(ramUsed) + ' / ' + compactBytes(ramTotal) : undefined;
  const diskSub = isOnline && diskTotal ? compactBytes(diskUsed) + ' / ' + compactBytes(diskTotal) : undefined;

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
          <span className="ss-sub">
            <OsIcon os={node.os} />
            <span>{subParts.join(' · ')}</span>
          </span>
        </span>
        <span className="ss-pill" data-state>{stateText}</span>
      </header>

      <div className="ss-metrics">
        <Metric name="cpu" label="CPU" sub={cpuSub} value={fmtMetric(isOnline ? cpuV : NaN)} bar={isOnline ? num(cpuV) : NaN} />
        <Metric name="mem" label={t('mem')} sub={memSub} value={fmtMetric(isOnline ? memV : NaN)} bar={isOnline ? num(memV) : NaN} title={isOnline ? fmtBytes(ramUsed) + ' / ' + fmtBytes(ramTotal) : undefined} />
        <Metric name="disk" label={t('disk')} sub={diskSub} value={fmtMetric(isOnline ? diskV : NaN)} bar={isOnline ? num(diskV) : NaN} title={isOnline ? fmtBytes(diskUsed) + ' / ' + fmtBytes(diskTotal) : undefined} />
      </div>

      <div className="ss-net">
        <Speed
          dir="in"
          label={t('down')}
          icon={ICO_IN}
          value={isOnline && status.network && status.network.down}
          total={isOnline ? compactBytes(status.network && status.network.totalDown) : undefined}
        />
        <Speed
          dir="out"
          label={t('up')}
          icon={ICO_OUT}
          value={isOnline && status.network && status.network.up}
          total={isOnline ? compactBytes(status.network && status.network.totalUp) : undefined}
        />
      </div>

      <footer className="ss-node-foot">
        <span className="ss-f"><i>{t('load')}</i><b data-f="load">{isOnline && status.load ? num(status.load.load1).toFixed(2) : '\u2014'}</b></span>
        <span className="ss-f"><i>{t('uptime')}</i><b data-f="uptime">{isOnline ? fmtUptime(status.uptime) : '\u2014'}</b></span>
        <span className="ss-f"><i>{t('conn')}</i><b data-f="conn">{isOnline ? String(num(status.connections && status.connections.tcp)) : '\u2014'}</b></span>
        <span className="ss-f" data-f="procWrap">
          <i>{t('proc')}</i>
          <b data-f="proc">{isOnline && status.process != null ? String(num(status.process)) : '\u2014'}</b>
        </span>
      </footer>
    </article>
  );
});

export default NodeCard;
