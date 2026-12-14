import { clamp, hhmm, t } from './core';

export interface ChartSeries {
  name: string;
  label: string;
  color: string;
  points: [number, number][];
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

function nearest(points: [number, number][], target: number): [number, number] | null {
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

  function collect(): { xMin: number; xMax: number; yMax: number } | null {
    const xs: number[] = [];
    series.forEach((s) => s.points.forEach((p) => xs.push(p[0])));
    if (!xs.length) return null;
    const xMin = Math.min.apply(null, xs), xMax = Math.max.apply(null, xs);
    let yMax = opts.max || 0;
    if (!yMax) {
      let m = 0;
      series.forEach((s) => s.points.forEach((p) => { if (p[1] > m) m = p[1]; }));
      yMax = niceMax(m);
    }
    return { xMin, xMax, yMax: yMax || 1 };
  }

  function draw(): void {
    raf = 0;
    const box = collect();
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
    const lineColor = cssVar('--line') || '#222';
    const textColor = cssVar('--text-3') || '#888';

    if (!box) {
      ctx.fillStyle = textColor;
      ctx.font = '11px ' + (cssVar('--font-mono') || 'monospace');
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

    series.forEach((s) => {
      const color = cssVar(s.color) || '#0f0';
      if (s.points.length) {
        const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + ih);
        grad.addColorStop(0, withAlpha(color, 0.26));
        grad.addColorStop(1, withAlpha(color, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        s.points.forEach((p, idx) => {
          const px = X(p[0]), py = Y(p[1]);
          if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.lineTo(X(s.points[s.points.length - 1][0]), pad.t + ih);
        ctx.lineTo(X(s.points[0][0]), pad.t + ih);
        ctx.closePath();
        ctx.fill();
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      s.points.forEach((p, idx) => {
        const px = X(p[0]), py = Y(p[1]);
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    if (hoverT != null && series[0] && series[0].points.length) {
      const cx = X(hoverT);
      ctx.strokeStyle = cssVar('--line-2') || '#444';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, pad.t);
      ctx.lineTo(cx, pad.t + ih);
      ctx.stroke();

      const rows: string[] = [];
      series.forEach((s) => {
        const p = nearest(s.points, hoverT as number);
        if (!p) return;
        ctx.fillStyle = cssVar(s.color) || '#0f0';
        ctx.beginPath();
        ctx.arc(X(p[0]), Y(p[1]), 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cssVar('--panel-3') || '#000';
        ctx.beginPath();
        ctx.arc(X(p[0]), Y(p[1]), 1.1, 0, Math.PI * 2);
        ctx.fill();
        rows.push('<span>' + s.label + ' <b>' + (opts.tipFmt ? opts.tipFmt(p[1]) : p[1].toFixed(1)) + '</b></span>');
      });

      tip.innerHTML = '<div style="color:var(--text-3)">' + hhmm(hoverT) + '</div>' + rows.join('');
      tip.style.left = clamp(cx, 54, w - 54) + 'px';
      tip.style.top = (pad.t + 6) + 'px';
      tip.style.opacity = '1';
    } else {
      tip.style.opacity = '0';
    }
  }

  function schedule(): void {
    if (!raf) raf = requestAnimationFrame(draw);
  }

  function onMove(ev: MouseEvent): void {
    const box = collect();
    if (!box) return;
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const pad = { l: 42, r: 6 };
    const iw = Math.max(10, rect.width - pad.l - pad.r);
    const f = clamp((x - pad.l) / iw, 0, 1);
    hoverT = box.xMin + (box.xMax - box.xMin) * f;
    schedule();
  }

  function onLeave(): void { hoverT = null; schedule(); }

  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mouseleave', onLeave);

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(schedule);
    ro.observe(plot);
  } else {
    window.addEventListener('resize', schedule);
  }

  schedule();

  return function teardown(): void {
    if (ro) ro.disconnect();
    else window.removeEventListener('resize', schedule);
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mouseleave', onLeave);
    if (raf) cancelAnimationFrame(raf);
  };
}
