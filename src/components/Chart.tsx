import { memo, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { makeChart, type ChartSeries, type ChartOptions } from '../lib/charts';

interface LegendItem {
  name?: string;
  label: string;
  color: string;
}

interface Props extends ChartOptions {
  chartKey: string;
  title: string;
  actions?: ReactNode;
  legend: LegendItem[];
  series: ChartSeries[];
  hidden?: ReadonlySet<string>;
  onToggle?: (name: string) => void;
}

function Chart({ chartKey, title, actions, legend, series, hidden, onToggle, max, yFmt, tipFmt }: Props) {
  const plotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const visibleSeries = useMemo(
    () => (hidden && hidden.size ? series.filter((s) => !hidden.has(s.name)) : series),
    [series, hidden]
  );

  useEffect(() => {
    if (!plotRef.current || !canvasRef.current || !tipRef.current) return;
    return makeChart(plotRef.current, canvasRef.current, tipRef.current, visibleSeries, { max, yFmt, tipFmt });
  }, [visibleSeries, max, yFmt, tipFmt]);

  return (
    <div className="ss-chart" data-chart={chartKey}>
      <div className="ss-chart-head">
        <div className="ss-chart-title-wrap">
          <span className="ss-chart-title">{title}</span>
          {actions}
        </div>
        <span className="ss-legend">
          {legend.map((item) => {
            const key = item.name || item.label;
            const color = item.color.startsWith('--') ? 'var(' + item.color + ')' : item.color;
            const isOff = !!(hidden && hidden.has(key));
            if (onToggle) {
              return (
                <button
                  key={key}
                  type="button"
                  className={'ss-legend-btn' + (isOff ? ' is-off' : '')}
                  style={{ color }}
                  aria-pressed={!isOff}
                  onClick={() => onToggle(key)}
                >
                  <i />{item.label}
                </button>
              );
            }
            return (
              <span key={key} style={{ color }}>
                <i />{item.label}
              </span>
            );
          })}
        </span>
      </div>
      <div className="ss-chart-plot" ref={plotRef}>
        <canvas ref={canvasRef} />
        <div className="ss-chart-tip" ref={tipRef} />
      </div>
    </div>
  );
}

export default memo(Chart);
