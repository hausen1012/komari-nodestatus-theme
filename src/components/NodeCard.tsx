import { memo, useCallback, useMemo } from 'react';
import {
  t, num, clamp, pct, level, osShort, pad2,
  fmtBytes, compactBytes, splitBytes, fmtUptime, fmtUptimeShort
} from '../lib/core';
import type { NodeInfo, View } from '../lib/types';
import { flagUrl, regionLabel, osIconUrl } from '../lib/icons';
import { useLiveNode, type LiveStore } from '../lib/live';

interface Props {
  node: NodeInfo;
  index: number;
  live: LiveStore;
  view: View;
  onOpen: (uuid: string) => void;
}

const ICO_IN = <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v13" /><path d="m6 12 6 6 6-6" /></svg>;
const ICO_OUT = <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V6" /><path d="m6 12 6-6 6 6" /></svg>;

function fmtMetric(v: number): string {
  return isFinite(Number(v)) ? Number(v).toFixed(1) : '\u2014';
}

/** 单元素分段条：用 CSS mask 切出 32 段，避免每张卡片创建近百个 DOM 节点 */
function SegmentedBar({ name, value }: { name: string; value: number }) {
  const valid = isFinite(value);
  const v = valid ? clamp(value, 0, 100) : 0;
  const lvl = level(v);
  const scale = valid ? (v / 100).toFixed(4) : '0';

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
      <i style={{ transform: 'scaleX(' + scale + ')' }} />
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
    ? <img className="ss-os-img" src={url} alt="" title={label} loading="lazy" decoding="async" />
    : <span className="ss-os-ico ss-os-ico-generic" title={label}>◉</span>;
}

function BarPct({ value, title }: { value: number; title?: string }) {
  const valid = isFinite(value);
  const v = valid ? clamp(value, 0, 100) : 0;
  const tone = v >= 90 ? 'crit' : v >= 80 ? 'warn' : 'ok';
  const full = valid ? v.toFixed(2) : '';
  const dotIdx = full.indexOf('.');
  const scale = valid ? (v / 100).toFixed(4) : '0';
  return (
    <span className="ss-mini-bar" data-lvl={tone} title={title}>
      <i style={{ transform: 'scaleX(' + scale + ')' }} />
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

const NodeCard = memo(function NodeCard({ node, index, live, view, onOpen }: Props) {
  const { status, online, synced } = useLiveNode(live, node.uuid);

  const meta = useMemo(() => {
    const region = node.region || '';
    const regionText = regionLabel(region);
    const flagSrc = flagUrl(region);
    return {
      regionText,
      flagSrc,
      osLabel: osShort(node.os) || 'Linux',
      flagNode: flagSrc
        ? <img className="ss-flag" src={flagSrc} alt={regionText} title={regionText} loading="lazy" decoding="async" />
        : (regionText ? <span className="ss-flag-txt" title={regionText}>{regionText.slice(0, 3)}</span> : null)
    };
  }, [node.region, node.os]);

  const click = useCallback(() => onOpen(node.uuid), [onOpen, node.uuid]);
  const keydown = useCallback((ev: React.KeyboardEvent) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      click();
    }
  }, [click]);

  const cpuV = status ? num(status.cpu && status.cpu.usage) : NaN;
  const ramUsed = status && status.ram && status.ram.used;
  const ramTotal = (status && status.ram && status.ram.total) || node.mem_total;
  const memV = status ? pct(ramUsed, ramTotal) : NaN;
  const diskUsed = status && status.disk && status.disk.used;
  const diskTotal = (status && status.disk && status.disk.total) || node.disk_total;
  const diskV = status ? pct(diskUsed, diskTotal) : NaN;

  const isOnline = !!status && online;
  const stateText = !synced ? '\u2014' : online ? 'ONLINE' : 'OFFLINE';

  if (view === 'list') {
    const hasData = isOnline;
    const na = '-';
    const net = status && status.network;
    const uptimeText = hasData && status ? fmtUptimeShort(status.uptime) : na;
    const loadText = hasData && status && status.load ? num(status.load.load1).toFixed(2) : na;
    const speedDown = hasData ? compactBytes(net && net.down) : na;
    const speedUp = hasData ? compactBytes(net && net.up) : na;
    const trafficDown = hasData ? compactBytes(net && net.totalDown) : na;
    const trafficUp = hasData ? compactBytes(net && net.totalUp) : na;

    return (
      <article
        className={'km-node-card ss-node ss-tr' + (hasData ? ' is-online' : '') + (!online ? ' is-offline' : '')}
        role="button"
        tabIndex={0}
        aria-label={node.name || node.uuid}
        data-uuid={node.uuid}
        onClick={click}
        onKeyDown={keydown}
      >
        <span className="ss-td ss-td-state"><i className="ss-dot" aria-label={online ? 'online' : 'offline'} /></span>
        <span className="ss-td ss-td-name" title={node.name || node.uuid}>{node.name || node.uuid}</span>
        <span className="ss-td ss-td-os"><OsIcon os={node.os} /><span>{meta.osLabel}</span></span>
        <span className="ss-td ss-td-loc">
          {hasData ? (
            <>
              {meta.flagSrc ? <img className="ss-flag-img" src={meta.flagSrc} alt="" title={meta.regionText} loading="lazy" decoding="async" /> : null}
              <b title={meta.regionText || undefined}>{meta.regionText || na}</b>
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
          <BarPct value={hasData && isFinite(cpuV) ? num(cpuV) : NaN} />
        </span>
        <span className="ss-td ss-td-bar">
          <BarPct value={hasData ? num(memV) : NaN} title={hasData ? fmtBytes(ramUsed) + ' / ' + fmtBytes(ramTotal) : undefined} />
        </span>
        <span className="ss-td ss-td-bar">
          <BarPct value={hasData ? num(diskV) : NaN} title={hasData ? fmtBytes(diskUsed) + ' / ' + fmtBytes(diskTotal) : undefined} />
        </span>
      </article>
    );
  }

  const subParts: string[] = [];
  if (osShort(node.os)) subParts.push(osShort(node.os));
  if (node.cpu_cores) subParts.push(node.cpu_cores + 'C');
  if (ramTotal) subParts.push(compactBytes(ramTotal));
  if (node.virtualization) subParts.push(node.virtualization.toUpperCase());

  const cpuSub = node.cpu_cores ? node.cpu_cores + 'C' : undefined;
  const memSub = isOnline && ramTotal ? compactBytes(ramUsed) + ' / ' + compactBytes(ramTotal) : undefined;
  const diskSub = isOnline && diskTotal ? compactBytes(diskUsed) + ' / ' + compactBytes(diskTotal) : undefined;

  return (
    <article
      className={'km-node-card ss-node' + (isOnline ? ' is-online' : '') + (!online ? ' is-offline' : '')}
      role="button"
      tabIndex={0}
      aria-label={node.name || node.uuid}
      data-uuid={node.uuid}
      onClick={click}
      onKeyDown={keydown}
    >
      <header className="ss-node-head">
        <span className="ss-idx">{pad2(index)}</span>
        {meta.flagNode}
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
