import { clamp, hhmm, t } from './core';

export type ChartPoint = [number, number | null];

export interface ChartSeries {
  name: string;
  label: string;
  color: string;
  points: ChartPoint[];
}

export interface ChartOptions {
  max?: number;
  yFmt?: (v: number) => string;
  tipFmt?: (v: number) => string;
}

export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function niceMax(v: number): number {
  if (!isFinite(v) || v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * exp;
}

function escHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  );
}

function nearest(points: ChartPoint[], target: number): ChartPoint | null {
  if (!points.length) return null;
  let lo = 0, hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] < target) lo = mid; else hi = mid;
  }
  return Math.abs(points[lo][0] - target) <= Math.abs(points[hi][0] - target) ? points[lo] : points[hi];
}

function hslToRgb(h: number, s: number, l: number): number[] {
  h = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  function hue(x: number): number {
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  }
  return [
    Math.round(hue(h + 1 / 3) * 255),
    Math.round(hue(h) * 255),
    Math.round(hue(h - 1 / 3) * 255)
  ];
}

export function withAlpha(color: string, alpha: number): string {
  const c = String(color || '').trim();
  if (c.charAt(0) === '#') {
    let hex = c.slice(1);
    if (hex.length === 3) hex = hex.split('').map((ch) => ch + ch).join('');
    return 'rgba(' + parseInt(hex.slice(0, 2), 16) + ',' + parseInt(hex.slice(2, 4), 16) + ',' + parseInt(hex.slice(4, 6), 16) + ',' + alpha + ')';
  }
  let m = /^rgba?\(([^)]+)\)/.exec(c);
  if (m) {
    const rgb = m[1].replace(/\//g, ' ').split(/[\s,]+/).filter(Boolean).slice(0, 3);
    return 'rgba(' + rgb.join(',') + ',' + alpha + ')';
  }
  m = /^hsla?\(([^)]+)\)/.exec(c);
  if (m) {
    const p = m[1].replace(/\//g, ' ').split(/[\s,]+/).filter(Boolean);
    const rgb = hslToRgb(parseFloat(p[0]), parseFloat(p[1]) / 100, parseFloat(p[2]) / 100);
    return 'rgba(' + rgb.join(',') + ',' + alpha + ')';
  }
  return c;
}

export function makeChart(
  plot: HTMLElement,
  canvas: HTMLCanvasElement,
  tip: HTMLElement,
  series: ChartSeries[],
  opts: ChartOptions = {}
): () => void {
  const ctx = canvas.getContext('2d')!;
  let hoverT: number | null = null;
  let raf = 0;

  let xMin = Infinity, xMax = -Infinity, dataMax = 0, hasValidY = false;
  for (let i = 0; i < series.length; i++) {
    const pts = series[i].points;
    for (let j = 0; j < pts.length; j++) {
      const tval = pts[j][0];
      const yval = pts[j][1];
      if (tval < xMin) xMin = tval;
      if (tval > xMax) xMax = tval;
      if (yval != null && isFinite(yval)) {
        hasValidY = true;
        if (yval > dataMax) dataMax = yval;
      }
    }
  }
  const hasData = xMin <= xMax && hasValidY;
  const yMax = opts.max || (hasData ? niceMax(dataMax) : 1) || 1;
  const box = hasData ? { xMin, xMax, yMax } : null;

  const seriesStyles = series.map(() => ({ color: '#0f0', fillTop: 'rgba(0,0,0,0)', fillBot: 'rgba(0,0,0,0)' }));
  let paletteSig = '';
  let lineColor = '#222';
  let line2Color = '#444';
  let textColor = '#888';
  let panel3Color = '#000';
  let fontMono = 'monospace';

  function syncPalette(): void {
    const root = document.documentElement;
    const sig = (root.dataset.theme || '') + '|' + (root.dataset.accent || '');
    if (sig === paletteSig) return;
    paletteSig = sig;
    const cs = getComputedStyle(root);
    const get = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    lineColor = get('--line', '#222');
    line2Color = get('--line-2', '#444');
    textColor = get('--text-3', '#888');
    panel3Color = get('--panel-3', '#000');
    fontMono = get('--font-mono', 'monospace');
    for (let i = 0; i < series.length; i++) {
      const raw = series[i].color;
      const color = raw.startsWith('--') ? get(raw, '#0f0') : raw || '#0f0';
      seriesStyles[i].color = color;
      seriesStyles[i].fillTop = withAlpha(color, 0.26);
      seriesStyles[i].fillBot = withAlpha(color, 0);
    }
  }

  function draw(): void {
    raf = 0;
    syncPalette();
    const w = plot.clientWidth;
    const h = plot.clientHeight || 156;
    const dpr = window.devicePixelRatio || 1;
    if (!w) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pad = { l: 42, r: 6, t: 8, b: 16 };
    const iw = Math.max(10, w - pad.l - pad.r);
    const ih = Math.max(10, h - pad.t - pad.b);

    if (!box) {
      ctx.fillStyle = textColor;
      ctx.font = '11px ' + fontMono;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('noData'), w / 2, h / 2);
      return;
    }

    const X = (v: number) => pad.l + (box.xMax === box.xMin ? 0 : (v - box.xMin) / (box.xMax - box.xMin)) * iw;
    const Y = (v: number) => pad.t + ih - clamp(v / box.yMax, 0, 1) * ih;

    ctx.font = '9px ui-monospace, monospace';
    ctx.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const y = Math.round(pad.t + (ih * i) / 4) + 0.5;
      ctx.strokeStyle = lineColor;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(w - pad.r, y);
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const val = box.yMax * (1 - i / 4);
      ctx.fillText(opts.yFmt ? opts.yFmt(val) : String(Math.round(val)), pad.l - 6, y);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = textColor;
    [0, 0.5, 1].forEach((f) => {
      const tval = box.xMin + (box.xMax - box.xMin) * f;
      const x = clamp(pad.l + iw * f, pad.l + 14, w - pad.r - 14);
      ctx.fillText(hhmm(tval), x, h - pad.b + 4);
    });

    series.forEach((s, si) => {
      const st = seriesStyles[si];
      const pts = s.points;
      const segments: [number, number][][] = [];
      let cur: [number, number][] = [];
      for (let i = 0; i < pts.length; i++) {
        const yv = pts[i][1];
        if (yv != null && isFinite(yv)) {
          cur.push([pts[i][0], yv]);
        } else if (cur.length) {
          segments.push(cur);
          cur = [];
        }
      }
      if (cur.length) segments.push(cur);

      const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + ih);
      grad.addColorStop(0, st.fillTop);
      grad.addColorStop(1, st.fillBot);

      for (let sg = 0; sg < segments.length; sg++) {
        const seg = segments[sg];
        if (seg.length >= 2) {
          ctx.fillStyle = grad;
          ctx.beginPath();
          for (let idx = 0; idx < seg.length; idx++) {
            const px = X(seg[idx][0]), py = Y(seg[idx][1]);
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.lineTo(X(seg[seg.length - 1][0]), pad.t + ih);
          ctx.lineTo(X(seg[0][0]), pad.t + ih);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = st.color;
          ctx.lineWidth = 1.6;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let idx = 0; idx < seg.length; idx++) {
            const px = X(seg[idx][0]), py = Y(seg[idx][1]);
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        } else if (seg.length === 1) {
          ctx.fillStyle = st.color;
          ctx.beginPath();
          ctx.arc(X(seg[0][0]), Y(seg[0][1]), 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    if (hoverT != null && box) {
      const cx = X(hoverT);
      ctx.strokeStyle = line2Color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, pad.t);
      ctx.lineTo(cx, pad.t + ih);
      ctx.stroke();

      const rows: string[] = [];
      series.forEach((s, si) => {
        const p = nearest(s.points, hoverT as number);
        if (!p) return;
        const yv = p[1];
        const color = seriesStyles[si].color;
        let valText: string;
        if (yv != null && isFinite(yv)) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(X(p[0]), Y(yv), 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = panel3Color;
          ctx.beginPath();
          ctx.arc(X(p[0]), Y(yv), 1.1, 0, Math.PI * 2);
          ctx.fill();
          valText = opts.tipFmt ? opts.tipFmt(yv) : yv.toFixed(1);
        } else {
          valText = t('pingLoss');
        }
        rows.push(
          '<div class="ss-chart-tip-row">' +
            '<i class="ss-chart-tip-dot" style="background:' + color + '"></i>' +
            '<span class="ss-chart-tip-name">' + escHtml(s.label) + '</span>' +
            '<b class="ss-chart-tip-val">' + escHtml(valText) + '</b>' +
          '</div>'
        );
      });

      const useCols = rows.length > 6 && w >= 380;
      tip.classList.toggle('is-cols', useCols);
      tip.style.left = '0px';
      tip.style.top = '0px';
      tip.innerHTML =
        '<div class="ss-chart-tip-time">' + hhmm(hoverT) + '</div>' +
        '<div class="ss-chart-tip-list">' + rows.join('') + '</div>';

      const edge = 4;
      const tipW = tip.offsetWidth;
      const tipH = tip.offsetHeight;
      const maxLeft = Math.max(edge, w - tipW - edge);
      let left: number;
      if (cx + 10 + tipW <= w - edge) {
        left = cx + 10;
      } else if (cx - 10 - tipW >= edge) {
        left = cx - 10 - tipW;
      } else {
        left = clamp(cx - tipW / 2, edge, maxLeft);
      }
      const maxTop = Math.max(edge, h - tipH - edge);
      const top = clamp(pad.t + 2, edge, maxTop);

      tip.style.left = Math.round(left) + 'px';
      tip.style.top = Math.round(top) + 'px';
      tip.style.opacity = '1';
    } else {
      tip.style.opacity = '0';
    }
  }

  function schedule(): void {
    if (!raf) raf = requestAnimationFrame(draw);
  }

  function updateHoverClientX(clientX: number): void {
    if (!box) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const padL = 42, padR = 6;
    const iw = Math.max(10, rect.width - padL - padR);
    const f = clamp((x - padL) / iw, 0, 1);
    hoverT = box.xMin + (box.xMax - box.xMin) * f;
    schedule();
  }

  function onMove(ev: MouseEvent): void { updateHoverClientX(ev.clientX); }
  function onTouch(ev: TouchEvent): void {
    if (ev.touches.length) updateHoverClientX(ev.touches[0].clientX);
  }
  function onLeave(): void { hoverT = null; schedule(); }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);
  canvas.addEventListener('touchstart', onTouch, { passive: true });
  canvas.addEventListener('touchmove', onTouch, { passive: true });
  canvas.addEventListener('touchend', onLeave, { passive: true });
  canvas.addEventListener('touchcancel', onLeave, { passive: true });

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(schedule);
    ro.observe(plot);
  } else {
    window.addEventListener('resize', schedule);
  }

  let mo: MutationObserver | null = null;
  if (typeof MutationObserver === 'function') {
    mo = new MutationObserver(schedule);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-accent']
    });
  }

  schedule();

  return function teardown(): void {
    if (ro) ro.disconnect();
    else window.removeEventListener('resize', schedule);
    if (mo) mo.disconnect();
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mouseleave', onLeave);
    canvas.removeEventListener('touchstart', onTouch);
    canvas.removeEventListener('touchmove', onTouch);
    canvas.removeEventListener('touchend', onLeave);
    canvas.removeEventListener('touchcancel', onLeave);
    if (raf) cancelAnimationFrame(raf);
  };
}
