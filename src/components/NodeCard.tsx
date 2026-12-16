import { memo, useCallback, useMemo } from 'react';
import {
  t, num, clamp, pct, level, osShort,
  fmtBytes, compactBytes, fmtUptimeShort,
  parseNodeTags, formatCompactPrice, formatCompactExpire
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

const ICO_CPU = <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" /></svg>;
const ICO_MEM = <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M7 10v4M11 10v4M15 10v4M17 6v-2M7 6v-2M12 6v-2M17 18v2M7 18v2M12 18v2" /></svg>;
const ICO_DISK = <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.66 3.58 3 8 3s8-1.34 8-3V6" /><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" /></svg>;
const ICO_LOAD = <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 14l4-4" /><path d="M3.34 19a10 10 0 1 1 17.32 0" /></svg>;
const ICO_CHART = <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18" /><path d="M8 16v-5M13 16V8M18 16v-7" /></svg>;
const ICO_PRICE = <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M14.5 9.5a2.5 2.5 0 0 0-5 0c0 1.5 2 2 2.5 2.5s2.5 1 2.5 2.5a2.5 2.5 0 0 1-5 0M12 6.5v11" /></svg>;

const TAG_TONES = ['amber', 'green', 'rose', 'blue'] as const;

function fmtPct(v: number, digits = 2): string {
  return isFinite(Number(v)) ? Number(v).toFixed(digits) : '\u2014';
}

function fmtSpeedSplit(v: any): [string, string] {
  const n = num(v);
  if (n <= 0) return ['0', 'B/s'];
  const s = fmtBytes(n);
  const idx = s.indexOf(' ');
  return idx === -1 ? [s, 'B/s'] : [s.slice(0, idx), s.slice(idx + 1) + '/s'];
}

function fmtByteSplit(v: any): [string, string] {
  const s = fmtBytes(v);
  const idx = s.indexOf(' ');
  return idx === -1 ? [s, ''] : [s.slice(0, idx), s.slice(idx + 1)];
}

/** 单元素分段条：用 CSS mask 切出分段，避免每张卡片创建大量 DOM 节点 */
function SegmentedBar({ name, value, forceLvl }: { name: string; value: number; forceLvl?: string }) {
  const valid = isFinite(value);
  const v = valid ? clamp(value, 0, 100) : 0;
  const lvl = forceLvl || level(v);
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

function CardMetric({
  name, icon, label, value, unit, sub, bar, title
}: {
  name: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  bar: number;
  title?: string;
}) {
  const lvl = level(bar);
  return (
    <div className="ss-cm" data-lvl={lvl} data-metric={name} title={title}>
      <div className="ss-cm-top">
        <span className="ss-cm-k">{icon}<span>{label}</span></span>
        <span className="ss-cm-v">
          <b>{value}</b>
          {unit ? <i>{unit}</i> : null}
        </span>
      </div>
      <div className="ss-cm-sub">{sub || '\u00A0'}</div>
      <SegmentedBar name={name} value={bar} />
    </div>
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

  const net = status && status.network;
  const load1 = isOnline && status && status.load ? num(status.load.load1) : NaN;
  const loadBar = isFinite(load1) ? clamp((load1 / Math.max(1, num(node.cpu_cores) || 1)) * 100, 0, 100) : NaN;

  const cpuSub = node.cpu_cores ? `${node.cpu_cores} 核` : undefined;
  const memSub = isOnline && ramTotal ? `${fmtBytes(ramUsed)} / ${fmtBytes(ramTotal)}` : (ramTotal ? fmtBytes(ramTotal) : undefined);
  const diskSub = isOnline && diskTotal ? `${fmtBytes(diskUsed)} / ${fmtBytes(diskTotal)}` : (diskTotal ? fmtBytes(diskTotal) : undefined);

  const upSplit = isOnline ? fmtSpeedSplit(net && net.up) : ['\u2014', ''];
  const downSplit = isOnline ? fmtSpeedSplit(net && net.down) : ['\u2014', ''];
  const totalUpSplit = isOnline ? fmtByteSplit(net && net.totalUp) : ['\u2014', ''];
  const totalDownSplit = isOnline ? fmtByteSplit(net && net.totalDown) : ['\u2014', ''];

  const tcpVal = isOnline ? String(num(status && status.connections && status.connections.tcp)) : '\u2014';
  const udpVal = isOnline ? String(num(status && status.connections && status.connections.udp)) : '\u2014';
  const uptimeText = isOnline && status ? fmtUptimeShort(status.uptime) : '\u2014';
  const expireInfo = formatCompactExpire(node.expired_at);

  const trafficLimit = num(node.traffic_limit);
  const totalUpBytes = num(net && net.totalUp);
  const totalDownBytes = num(net && net.totalDown);
  const limitType = String(node.traffic_limit_type || '').toLowerCase();
  const trafficUsed = limitType === 'up'
    ? totalUpBytes
    : limitType === 'down'
      ? totalDownBytes
      : limitType === 'max'
        ? Math.max(totalUpBytes, totalDownBytes)
        : limitType === 'min'
          ? Math.min(totalUpBytes, totalDownBytes)
          : totalUpBytes + totalDownBytes;
  const hasTrafficLimit = trafficLimit > 0;
  const trafficRemain = hasTrafficLimit ? Math.max(0, trafficLimit - trafficUsed) : 0;
  const trafficPct = hasTrafficLimit ? pct(trafficUsed, trafficLimit) : 0;
  const trafficLvl = hasTrafficLimit ? (trafficPct >= 90 ? 'crit' : trafficPct >= 75 ? 'warn' : 'ok') : 'ok';

  const tags = useMemo(() => parseNodeTags(node.tags), [node.tags]);
  const priceText = useMemo(
    () => formatCompactPrice(node.price, node.currency, node.billing_cycle),
    [node.price, node.currency, node.billing_cycle]
  );

  return (
    <article
      className={'km-node-card ss-node ss-card' + (isOnline ? ' is-online' : '') + (!online ? ' is-offline' : '')}
      role="button"
      tabIndex={0}
      aria-label={node.name || node.uuid}
      data-uuid={node.uuid}
      data-index={index}
      onClick={click}
      onKeyDown={keydown}
    >
      <header className="ss-card-head">
        <div className="ss-card-title-row">
          <span className="ss-card-flag">{meta.flagNode}</span>
          <span className="ss-card-name" title={node.name || node.uuid}>{node.name || node.uuid}</span>
          <span className="ss-card-actions" aria-hidden="true">
            <span className="ss-card-ico">{ICO_CHART}</span>
            <span className="ss-card-os"><OsIcon os={node.os} /></span>
          </span>
        </div>
        <div className="ss-card-badges">
          {node.group ? <span className="ss-cbadge is-neutral">{node.group}</span> : null}
          {!online ? <span className="ss-cbadge is-crit">{synced ? '离线' : '\u2014'}</span> : null}
        </div>
      </header>

      <div className="ss-card-metrics">
        <CardMetric
          name="cpu"
          icon={ICO_CPU}
          label="CPU"
          value={fmtPct(isOnline ? cpuV : NaN, 2)}
          unit={isOnline && isFinite(cpuV) ? '%' : undefined}
          sub={cpuSub}
          bar={isOnline ? num(cpuV) : NaN}
        />
        <CardMetric
          name="mem"
          icon={ICO_MEM}
          label={t('mem')}
          value={fmtPct(isOnline ? memV : NaN, 2)}
          unit={isOnline && isFinite(memV) ? '%' : undefined}
          sub={memSub}
          bar={isOnline ? num(memV) : NaN}
          title={isOnline ? fmtBytes(ramUsed) + ' / ' + fmtBytes(ramTotal) : undefined}
        />
        <CardMetric
          name="disk"
          icon={ICO_DISK}
          label="磁盘"
          value={fmtPct(isOnline ? diskV : NaN, 1)}
          unit={isOnline && isFinite(diskV) ? '%' : undefined}
          sub={diskSub}
          bar={isOnline ? num(diskV) : NaN}
          title={isOnline ? fmtBytes(diskUsed) + ' / ' + fmtBytes(diskTotal) : undefined}
        />
        <CardMetric
          name="load"
          icon={ICO_LOAD}
          label={t('load')}
          value={isFinite(load1) ? load1.toFixed(2) : '\u2014'}
          bar={loadBar}
        />
      </div>

      <div className="ss-card-divider" />

      <div className="ss-card-stats">
        <div className="ss-cs-cell">
          <span className="ss-cs-k is-up">↑ {t('up')}</span>
          <span className="ss-cs-v is-up"><b>{upSplit[0]}</b>{upSplit[1] ? <small>{upSplit[1]}</small> : null}</span>
        </div>
        <div className="ss-cs-cell">
          <span className="ss-cs-k">出站</span>
          <span className="ss-cs-v"><b>{totalUpSplit[0]}</b>{totalUpSplit[1] ? <small>{totalUpSplit[1]}</small> : null}</span>
        </div>
        <div className="ss-cs-cell">
          <span className="ss-cs-k">TCP</span>
          <span className="ss-cs-v is-green"><b>{tcpVal}</b></span>
        </div>
        <div className="ss-cs-cell">
          <span className="ss-cs-k">在线</span>
          <span className="ss-cs-v is-blue"><b>{uptimeText}</b></span>
        </div>

        <div className="ss-cs-cell">
          <span className="ss-cs-k is-down">↓ {t('down')}</span>
          <span className="ss-cs-v is-down"><b>{downSplit[0]}</b>{downSplit[1] ? <small>{downSplit[1]}</small> : null}</span>
        </div>
        <div className="ss-cs-cell">
          <span className="ss-cs-k">入站</span>
          <span className="ss-cs-v"><b>{totalDownSplit[0]}</b>{totalDownSplit[1] ? <small>{totalDownSplit[1]}</small> : null}</span>
        </div>
        <div className="ss-cs-cell">
          <span className="ss-cs-k">UDP</span>
          <span className="ss-cs-v is-green"><b>{udpVal}</b></span>
        </div>
        <div className="ss-cs-cell">
          <span className="ss-cs-k">到期</span>
          <span className={'ss-cs-v is-exp-' + expireInfo.tone}><b>{expireInfo.text}</b></span>
        </div>
      </div>

      <div className="ss-card-divider" />

      <div className="ss-card-traffic">
        <div className="ss-ct-head">
          <span className="ss-ct-left">
            {ICO_DISK}
            <span>{hasTrafficLimit ? '剩余流量' : '累计流量'}</span>
            <b>{hasTrafficLimit ? (isOnline ? fmtBytes(trafficRemain) : fmtBytes(trafficLimit)) : (isOnline ? fmtBytes(trafficUsed) : '\u2014')}</b>
          </span>
          <span className="ss-ct-right">
            {hasTrafficLimit
              ? `${isOnline ? fmtBytes(trafficUsed) : '0 B'} / ${fmtBytes(trafficLimit)}`
              : '无流量限制'}
          </span>
        </div>
        <SegmentedBar name="traffic" value={hasTrafficLimit && isOnline ? trafficPct : 0} forceLvl={trafficLvl} />
      </div>

      {(tags.length > 0 || priceText) ? (
        <div className="ss-card-tags">
          {tags.map((tag, i) => (
            <span key={tag + '-' + i} className={'ss-ctag is-' + TAG_TONES[i % TAG_TONES.length]}>{tag}</span>
          ))}
          {priceText ? (
            <span className="ss-ctag-price">
              {ICO_PRICE}
              <span>{priceText}</span>
            </span>
          ) : null}
        </div>
      ) : null}
    </article>
  );
});

export default NodeCard;
