import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  t, num, pct, clamp, level, osShort, fmtBytes, fmtSpeed,
  fmtUptime, splitBytes, compactBytes
} from '../lib/core';
import { flagUrl, regionLabel } from '../lib/icons';
import { api } from '../lib/api';
import { isMock, mockPingRecords } from '../lib/mock';
import { niceMax, type ChartPoint, type ChartSeries } from '../lib/charts';
import type { HistoryRecord, NodeInfo, PingRecord, PingTask } from '../lib/types';
import { useLiveNode, type LiveStore } from '../lib/live';
import { useDialogFocus } from '../lib/useDialogFocus';
import Chart from './Chart';

interface Props {
  node: NodeInfo;
  live: LiveStore;
  tasks: PingTask[];
  setTasks: (tasks: PingTask[]) => void;
  getRecords: (uuid: string) => any[];
  onClose: () => void;
}

const Y_FMT_PCT = (v: number) => Math.round(v) + '%';
const TIP_FMT_PCT = (v: number) => v.toFixed(1) + '%';
const Y_FMT_NET = (v: number) => { const p = splitBytes(v); return p[0] + p[1].charAt(0); };
const TIP_FMT_NET = (v: number) => fmtSpeed(v);
const Y_FMT_PING = (v: number) => (v < 10 && v % 1 !== 0 ? v.toFixed(1) : Math.round(v)) + 'ms';
const TIP_FMT_PING = (v: number) => (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + ' ms';
const PING_COLORS = ['--c-cpu', '--c-in', '--c-out', '--c-mem', '--info', '--crit'];
const PING_HOURS = [1, 6, 12, 24] as const;
const CPU_MEM_LEGEND = [{ label: 'CPU', color: '--c-cpu' }, { label: t('mem'), color: '--c-mem' }];
const NET_LEGEND = [{ label: t('down'), color: '--c-in' }, { label: t('up'), color: '--c-out' }];

interface PingRow {
  name: string;
  seriesName: string;
  latest: number;
  avg: number;
  loss: number;
  color: string;
  seriesColor: string;
}

function buildPingData(recs: PingRecord[], list: PingTask[], breakGaps: boolean): {
  rows: PingRow[];
  series: ChartSeries[];
  legend: { name: string; label: string; color: string }[];
} {
  if (!recs.length) return { rows: [], series: [], legend: [] };
  const byTask = new Map<number, PingRecord[]>();
  recs.forEach((r) => {
    if (!byTask.has(r.task_id)) byTask.set(r.task_id, []);
    byTask.get(r.task_id)!.push(r);
  });

  const rows: PingRow[] = [];
  const series: ChartSeries[] = [];
  const legend: { name: string; label: string; color: string }[] = [];
  let idx = 0;

  byTask.forEach((items, id) => {
    const task = list.find((x) => x.id === id);
    const name = (task && task.name) || '#' + id;
    const seriesName = 'ping-' + id;
    const seriesColor = PING_COLORS[idx % PING_COLORS.length];
    idx++;

    const values = items.map((r) => num(r.value));
    const good = values.filter((v) => v >= 0);
    const loss = values.length ? ((values.length - good.length) / values.length) * 100 : 0;
    const latest = good.length ? good[good.length - 1] : -1;
    const avg = good.length ? good.reduce((a, b) => a + b, 0) / good.length : -1;
    const color = latest < 0 ? 'var(--crit)' : latest > 150 ? 'var(--warn)' : 'var(--ok)';
    rows.push({ name, seriesName, latest, avg, loss, color, seriesColor });

    const timed = items
      .map((r) => ({ ts: r.time ? Date.parse(r.time) : NaN, v: num(r.value) }))
      .filter((p) => isFinite(p.ts))
      .sort((a, b) => a.ts - b.ts);

    let gapThreshold = 180000;
    if (breakGaps && timed.length >= 3) {
      const deltas: number[] = [];
      for (let i = 1; i < timed.length; i++) {
        const dt = timed[i].ts - timed[i - 1].ts;
        if (dt > 0) deltas.push(dt);
      }
      if (deltas.length) {
        deltas.sort((a, b) => a - b);
        const median = deltas[deltas.length >> 1];
        gapThreshold = Math.max(median * 3, 180000);
      }
    }

    const rawPts: ChartPoint[] = [];
    let prevTs: number | null = null;
    for (let i = 0; i < timed.length; i++) {
      const { ts, v } = timed[i];
      if (breakGaps) {
        if (prevTs != null && ts - prevTs > gapThreshold) {
          rawPts.push([prevTs + Math.floor((ts - prevTs) / 2), null]);
        }
        rawPts.push([ts, v < 0 ? null : v]);
        prevTs = ts;
      } else if (v >= 0) {
        rawPts.push([ts, v]);
      }
    }

    const stride = Math.max(1, Math.ceil(rawPts.length / 500));
    const points = stride > 1
      ? rawPts.filter((pt, i) => i % stride === 0 || pt[1] === null)
      : rawPts;

    series.push({ name: seriesName, label: name, color: seriesColor, points });
    legend.push({ name: seriesName, label: name, color: seriesColor });
  });

  return { rows, series, legend };
}

function ResCard({ name, label, value, sub, bar }: { name: string; label: string; value: ReactNode; sub?: string; bar?: number | null }) {
  return (
    <div className="ss-d-card" data-res={name}>
      <span className="k">{label}</span>
      <span className="v">{value}</span>
      {sub ? <span className="s">{sub}</span> : null}
      {bar != null ? (
        <span className="ss-bar" data-lvl={level(bar)}><i style={{ width: clamp(bar, 0, 100).toFixed(1) + '%' }} /></span>
      ) : null}
    </div>
  );
}

function smallValue(value: string, small: string): ReactNode {
  return <>{value}<small>{small}</small></>;
}
function bytesVal(v: any): ReactNode {
  const p = splitBytes(v);
  return smallValue(p[0], p[1]);
}
function speedVal(v: any): ReactNode {
  const p = splitBytes(v);
  return smallValue(p[0], p[1] + '/s');
}

type BillTone = 'ok' | 'warn' | 'crit' | 'info';

const CURRENCY_PREFIXES = new Set(['$', '¥', '￥', '€', '£', '₽', '₩', '₹', '฿', '₫', '₱', '₺', '₴', '₪', 'NT$', 'HK$', 'US$', 'CA$', 'A$', 'S$', 'R$']);

function formatPrice(amount: number, currency: string): string {
  const formatted = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  if (!currency) return formatted;
  return CURRENCY_PREFIXES.has(currency) ? `${currency}${formatted}` : `${formatted} ${currency}`;
}

function formatCycle(cycle: number, priceNum: number, hasExpire: boolean): string {
  if (cycle <= 0) {
    if (priceNum > 0 && !hasExpire) return t('billOneTime');
    return hasExpire ? t('billUnset') : t('billNoCycle');
  }
  if (cycle === 30 || cycle === 31) return `${t('billMonthly')} (${cycle}${t('billDaysUnit')})`;
  if (cycle === 90 || cycle === 92) return `${t('billQuarterly')} (${cycle}${t('billDaysUnit')})`;
  if (cycle === 180 || cycle === 182 || cycle === 183) return `${t('billSemiAnnual')} (${cycle}${t('billDaysUnit')})`;
  if (cycle === 365 || cycle === 366) return `${t('billAnnual')} (${cycle}${t('billDaysUnit')})`;
  if (cycle > 366 && cycle % 365 === 0) return `${cycle / 365} ${t('billMultiYear')} (${cycle}${t('billDaysUnit')})`;
  return `${cycle} ${t('billDaysUnit')}`;
}

function isValidExpireDate(raw?: string | null): { valid: boolean; ts: number; dateStr: string } {
  if (!raw) return { valid: false, ts: NaN, dateStr: '' };
  const s = String(raw).trim();
  if (!s) return { valid: false, ts: NaN, dateStr: '' };
  const ts = Date.parse(s);
  if (!isFinite(ts)) return { valid: false, ts: NaN, dateStr: '' };
  const year = new Date(ts).getUTCFullYear();
  if (year < 1970 || year >= 2100) return { valid: false, ts: NaN, dateStr: '' };
  return { valid: true, ts, dateStr: s.slice(0, 10) };
}

function getBillingInfo(node: NodeInfo) {
  const rawPrice = node.price;
  const hasPriceNum = rawPrice != null && isFinite(Number(rawPrice));
  const priceNum = hasPriceNum ? Number(rawPrice) : 0;
  const currency = (node.currency || '').trim();
  const cycle = num(node.billing_cycle);
  const exp = isValidExpireDate(node.expired_at);

  let priceText = t('billUnset');
  if (hasPriceNum) {
    priceText = priceNum <= 0 ? t('billFree') : formatPrice(priceNum, currency);
  }
  const cycleText = formatCycle(cycle, priceNum, exp.valid);
  const autoRenew = !!node.auto_renewal;
  const renewLabel = autoRenew ? t('billAutoRenew') : t('billManualRenew');

  let statusMain = t('never');
  let statusSub = t('billNoLimit');
  let statusLabel = t('billStateForever');
  let tone: BillTone = 'info';
  let cyclePct: number | null = null;

  let midLabel = t('billRenew');
  let midMain = renewLabel;
  let midSub = autoRenew ? t('billAutoRenewDesc') : t('billManualRenewDesc');
  let midTone: 'ok' | 'muted' = autoRenew ? 'ok' : 'muted';

  if (exp.valid) {
    midLabel = t('billExpire');
    midMain = exp.dateStr;
    midSub = renewLabel;
    midTone = autoRenew ? 'ok' : 'muted';

    const diffDays = Math.ceil((exp.ts - Date.now()) / 86400000);
    if (diffDays < 0) {
      tone = 'crit';
      statusLabel = t('billStateCrit');
      statusMain = `${t('billExpiredDays')} ${Math.abs(diffDays)} ${t('billDaysUnit')}`;
    } else if (diffDays === 0) {
      tone = 'crit';
      statusLabel = t('billStateUrgent');
      statusMain = t('billToday');
    } else if (diffDays <= 7) {
      tone = 'crit';
      statusLabel = t('billStateUrgent');
      statusMain = `${t('billDaysLeft')} ${diffDays} ${t('billDaysUnit')}`;
    } else if (diffDays <= 30) {
      tone = 'warn';
      statusLabel = t('billStateWarn');
      statusMain = `${t('billDaysLeft')} ${diffDays} ${t('billDaysUnit')}`;
    } else {
      tone = 'ok';
      statusLabel = t('billStateOk');
      statusMain = `${t('billDaysLeft')} ${diffDays} ${t('billDaysUnit')}`;
    }
    statusSub = `${t('billExpire')} ${exp.dateStr}`;
    if (cycle > 0) {
      cyclePct = diffDays <= 0 ? 0 : clamp((diffDays / cycle) * 100, 0, 100);
    }
  }

  return {
    priceText,
    cycleText,
    statusMain,
    statusSub,
    statusLabel,
    tone,
    cyclePct,
    midLabel,
    midMain,
    midSub,
    midTone
  };
}

export default function NodeDetail({ node, live, tasks, setTasks, getRecords, onClose }: Props) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [pingRecords, setPingRecords] = useState<PingRecord[]>([]);
  const [pingTaskList, setPingTaskList] = useState<PingTask[]>(tasks);
  const [hiddenPing, setHiddenPing] = useState<Set<string>>(() => new Set());
  const [pingHours, setPingHours] = useState<number>(6);
  const [pingBreakGaps, setPingBreakGaps] = useState<boolean>(false);
  const [pingLoading, setPingLoading] = useState(false);

  const togglePing = useCallback((name: string) => {
    setHiddenPing((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);
  const panelRef = useRef<HTMLDivElement>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const { status: st, online } = useLiveNode(live, node.uuid);

  useDialogFocus(panelRef, onClose);

  useEffect(() => {
    let cancelled = false;
    const uuid = node.uuid;

    setPingRecords([]);
    setHiddenPing(new Set());

    if (isMock()) {
      setRecords(getRecords(uuid));
      return () => { cancelled = true; };
    }

    const ctrl = new AbortController();
    api('api/records/load?uuid=' + encodeURIComponent(uuid) + '&load_type=all&hours=24', { signal: ctrl.signal })
      .then((json: any) => {
        if (!cancelled) setRecords((json && json.data && json.data.records) || []);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [node.uuid, getRecords]);

  useEffect(() => {
    let cancelled = false;
    const uuid = node.uuid;

    if (isMock()) {
      setPingRecords(mockPingRecords(uuid, pingHours));
      setPingTaskList(tasksRef.current);
      setPingLoading(false);
      return () => { cancelled = true; };
    }

    const ctrl = new AbortController();
    const signal = ctrl.signal;
    const existingTasks = tasksRef.current;
    setPingLoading(true);

    Promise.all([
      api('api/records/ping?uuid=' + encodeURIComponent(uuid) + '&hours=' + pingHours, { signal }).catch(() => null),
      existingTasks.length ? Promise.resolve({ data: existingTasks }) : api('api/task/ping', { signal }).catch(() => null)
    ]).then(([ping, taskPayload]) => {
      if (cancelled) return;
      let list = existingTasks;
      if (taskPayload && taskPayload.data && Array.isArray(taskPayload.data)) {
        list = taskPayload.data;
        if (!existingTasks.length) setTasks(list);
      }
      const recs: PingRecord[] = (ping && ping.data && ping.data.records) || [];
      setPingRecords(recs);
      setPingTaskList(list);
    }).catch(() => undefined).finally(() => {
      if (!cancelled) setPingLoading(false);
    });

    return () => {
      cancelled = true;
      ctrl.abort();
    };
  }, [node.uuid, pingHours, setTasks]);

  const { rows: pingRows, series: pingSeries, legend: pingLegend } = useMemo(
    () => buildPingData(pingRecords, pingTaskList, pingBreakGaps),
    [pingRecords, pingTaskList, pingBreakGaps]
  );

  const { cpuSeries, netSeries, maxNet } = useMemo(() => {
    const stride = Math.max(1, Math.ceil(records.length / 500));
    const cpu: [number, number][] = [], mem: [number, number][] = [];
    const netIn: [number, number][] = [], netOut: [number, number][] = [];
    let nmax = 0;
    for (let i = 0; i < records.length; i += stride) {
      const r = records[i];
      const ts = Date.parse(r.time);
      if (!isFinite(ts)) continue;
      cpu.push([ts, clamp(num(r.cpu), 0, 100)]);
      const mt = num(r.ram_total) || num(node.mem_total);
      mem.push([ts, pct(r.ram, mt)]);
      netIn.push([ts, num(r.net_in)]);
      netOut.push([ts, num(r.net_out)]);
      nmax = Math.max(nmax, num(r.net_in), num(r.net_out));
    }
    const c: ChartSeries[] = [
      { name: 'cpu', label: 'CPU', color: '--c-cpu', points: cpu },
      { name: 'mem', label: t('mem'), color: '--c-mem', points: mem }
    ];
    const n: ChartSeries[] = [
      { name: 'in', label: t('down'), color: '--c-in', points: netIn },
      { name: 'out', label: t('up'), color: '--c-out', points: netOut }
    ];
    return { cpuSeries: c, netSeries: n, maxNet: niceMax(nmax) };
  }, [records, node.mem_total]);

  const cpu = num(st && st.cpu && st.cpu.usage);
  const ramU = num(st && st.ram && st.ram.used), ramT = num(st && st.ram && st.ram.total);
  const swU = num(st && st.swap && st.swap.used), swT = num(st && st.swap && st.swap.total);
  const dU = num(st && st.disk && st.disk.used), dT = num(st && st.disk && st.disk.total);
  const memP = pct(ramU, ramT), swP = pct(swU, swT), diskP = pct(dU, dT);
  const net = (st && st.network) || {};
  const limit = num(node.traffic_limit);
  const usedTotal = num(net.totalDown) + num(net.totalUp);
  const limitPct = limit > 0 ? pct(usedTotal, limit) : 0;

  const specs: [string, string][] = [
    [t('dOs'), String(node.os || '')],
    [t('dArch'), [node.arch, node.virtualization].filter(Boolean).join(' · ')],
    [t('dKernel'), String(node.kernel_version || '')],
    [t('dCpuModel'), String(node.cpu_name || '')],
    [t('dCores'), node.cpu_cores ? (node.cpu_physical_cores ? node.cpu_physical_cores + 'C / ' : '') + node.cpu_cores + 'T' : ''],
    [t('dRegion'), regionLabel(node.region)],
    [t('dGroup'), String(node.group || '')],
    [t('dTags'), node.tags ? String(node.tags).split(';').filter(Boolean).join(' · ') : ''],
    [t('dNodeId'), String(node.uuid)],
    [t('dUpdated'), st && st.updated_at ? String(st.updated_at).replace('T', ' ').slice(0, 19) : '']
  ].filter((row) => row[1]) as [string, string][];

  const billing = getBillingInfo(node);

  const flagSrc = flagUrl(node.region);
  const regionText = regionLabel(node.region);

  return (
    <div className="ss-modal" id="ss-modal" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div ref={panelRef} className="ss-modal-panel" role="dialog" aria-modal="true" aria-labelledby="ss-d-name" tabIndex={-1}>
        <div className="ss-d-head">
          {flagSrc ? <img className="ss-flag ss-flag-lg" src={flagSrc} alt={regionText} title={regionText} /> : null}
          <div className="ss-d-title">
            <h2 id="ss-d-name">{node.name || node.uuid}</h2>
            <p>{[osShort(node.os), node.cpu_name || '', node.arch || ''].filter(Boolean).join(' · ')}</p>
          </div>
          <span className={'ss-pill' + (online ? ' is-live' : '')} data-modal-state>{online ? 'ONLINE' : 'OFFLINE'}</span>
          <button className="ss-d-close" type="button" data-close aria-label={t('close')} onClick={onClose}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div className="ss-d-body">
          <section data-billing>
            <h3 className="ss-d-section-t">{t('secBilling')}</h3>
            <div className="ss-d-billing" data-tone={billing.tone}>
              <div className="ss-bill-card is-status" data-tone={billing.tone}>
                <div className="ss-bill-top">
                  <span className="k">{t('billStatus')}</span>
                  <span className="ss-bill-badge" data-tone={billing.tone}>
                    <i />
                    {billing.statusLabel}
                  </span>
                </div>
                <span className="v">{billing.statusMain}</span>
                {billing.cyclePct != null ? (
                  <span className="ss-bar" data-lvl={billing.tone === 'info' ? 'ok' : billing.tone}>
                    <i style={{ width: clamp(billing.cyclePct, 0, 100).toFixed(1) + '%' }} />
                  </span>
                ) : (
                  <span className="s">{billing.statusSub}</span>
                )}
              </div>

              <div className="ss-bill-card">
                <span className="k">{billing.midLabel}</span>
                <span className={'v' + (billing.midTone === 'ok' ? ' is-ok' : '')}>{billing.midMain}</span>
                <span className="s">{billing.midSub}</span>
              </div>

              <div className="ss-bill-card is-price">
                <span className="k">{t('billPrice')}</span>
                <span className="v">{billing.priceText}</span>
                <span className="s">{billing.cycleText}</span>
              </div>
            </div>
          </section>

          <section>
            <h3 className="ss-d-section-t">{t('secResource')}</h3>
            <div className="ss-d-cards">
              <ResCard name="cpu" label={t('cpuUsage')} value={smallValue(cpu.toFixed(1), '%')} sub={node.cpu_cores ? node.cpu_cores + ' ' + t('colCore') : undefined} bar={cpu} />
              <ResCard name="mem" label={t('memUsage')} value={smallValue(memP.toFixed(1), '%')} sub={st ? fmtBytes(ramU) + ' / ' + fmtBytes(ramT) : undefined} bar={memP} />
              <ResCard name="swap" label={t('swapUsage')} value={smallValue(swP.toFixed(1), '%')} sub={st ? fmtBytes(swU) + ' / ' + fmtBytes(swT) : undefined} bar={swP} />
              <ResCard name="disk" label={t('diskUsage')} value={smallValue(diskP.toFixed(1), '%')} sub={st ? fmtBytes(dU) + ' / ' + fmtBytes(dT) : undefined} bar={diskP} />
              <ResCard name="load" label={t('loadAvg')} value={st && st.load ? smallValue(num(st.load.load1).toFixed(2), num(st.load.load5).toFixed(2) + ' ' + num(st.load.load15).toFixed(2)) : '\u2014'} />
              <ResCard name="proc" label={t('procCount')} value={st ? String(num(st.process)) : '\u2014'} />
              <ResCard name="conn" label={t('connCount')} value={st ? smallValue(String(num(st.connections && st.connections.tcp)), num(st.connections && st.connections.udp) + ' udp') : '\u2014'} />
              <ResCard name="uptime" label={t('uptimeLabel')} value={st ? fmtUptime(st.uptime) : '\u2014'} />
            </div>
          </section>

          <section>
            <h3 className="ss-d-section-t">{t('secTraffic')}</h3>
            <div className="ss-d-cards">
              <ResCard name="rateIn" label={t('downRate')} value={speedVal(net.down)} />
              <ResCard name="rateOut" label={t('upRate')} value={speedVal(net.up)} />
              <ResCard name="totalIn" label={t('downTotal')} value={bytesVal(net.totalDown)} />
              <ResCard name="totalOut" label={t('upTotal')} value={bytesVal(net.totalUp)} />
              {limit > 0 ? <ResCard name="limit" label={t('limit')} value={bytesVal(limit)} sub={fmtBytes(usedTotal) + ' / ' + fmtBytes(limit)} bar={limitPct} /> : null}
            </div>
          </section>

          <section>
            <h3 className="ss-d-section-t">{t('secHistory')} · {t('last24')}</h3>
            <div className="ss-d-charts">
              <Chart
                chartKey="cpumem"
                title={t('chartCpuMem')}
                legend={CPU_MEM_LEGEND}
                series={cpuSeries}
                max={100}
                yFmt={Y_FMT_PCT}
                tipFmt={TIP_FMT_PCT}
              />
              <Chart
                chartKey="net"
                title={t('chartNet')}
                legend={NET_LEGEND}
                series={netSeries}
                max={maxNet}
                yFmt={Y_FMT_NET}
                tipFmt={TIP_FMT_NET}
              />
            </div>
          </section>

          {pingRows.length > 0 ? (
            <section data-ping>
              <div className="ss-d-section-head">
                <h3 className="ss-d-section-t">{t('secPing')}</h3>
                <div className="ss-ping-ranges" role="group" aria-label={t('secPing')}>
                  {PING_HOURS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      className={'ss-ping-range' + (pingHours === h ? ' is-on' : '')}
                      aria-pressed={pingHours === h}
                      onClick={() => setPingHours(h)}
                    >
                      {h}h
                    </button>
                  ))}
                </div>
              </div>
              <div className={'ss-d-ping-wrap' + (pingLoading ? ' is-loading' : '')}>
                {pingSeries.some((s) => s.points.some((p) => p[1] !== null)) ? (
                  <Chart
                    chartKey="ping"
                    title={t('chartPing')}
                    actions={
                      <button
                        type="button"
                        className={'ss-chart-mode' + (pingBreakGaps ? ' is-on' : '')}
                        aria-pressed={pingBreakGaps}
                        title={t('pingGapHint')}
                        onClick={() => setPingBreakGaps((v) => !v)}
                      >
                        {pingBreakGaps ? t('pingGapBreak') : t('pingGapConnect')}
                      </button>
                    }
                    legend={pingLegend}
                    series={pingSeries}
                    hidden={hiddenPing}
                    onToggle={togglePing}
                    yFmt={Y_FMT_PING}
                    tipFmt={TIP_FMT_PING}
                  />
                ) : null}
                <div className="ss-d-ping">
                  {pingRows.map((row) => {
                    const isOff = hiddenPing.has(row.seriesName);
                    return (
                      <button
                        type="button"
                        className={'ss-ping-row is-toggle' + (isOff ? ' is-off' : '')}
                        key={row.seriesName}
                        aria-pressed={!isOff}
                        onClick={() => togglePing(row.seriesName)}
                      >
                        <span className="ss-ping-name" title={row.name}>
                          <i className="ss-ping-dot" style={{ background: 'var(' + row.seriesColor + ')' }} />
                          <span>{row.name}</span>
                        </span>
                        <b style={{ color: row.color }}>{row.latest >= 0 ? row.latest + ' ' + t('msUnit') : '\u2014'}</b>
                        <span className="muted">{t('pingAvg')} {row.avg >= 0 ? row.avg.toFixed(0) : '\u2014'}</span>
                        <span className="muted">{t('pingLoss')} {row.loss.toFixed(row.loss > 0 ? 1 : 0)}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : null}

          <section>
            <h3 className="ss-d-section-t">{t('secSpecs')}</h3>
            <dl className="ss-d-specs">
              {specs.map(([k, v]) => (
                <div className="ss-spec" key={k}>
                  <dt>{k}</dt>
                  <dd title={v}>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
