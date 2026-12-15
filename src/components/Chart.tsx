import { memo, useEffect, useRef } from 'react';
import { makeChart, type ChartSeries, type ChartOptions } from '../lib/charts';

interface Props extends ChartOptions {
  chartKey: string;
  title: string;
  legend: { label: string; color: string }[];
  series: ChartSeries[];
}

function Chart({ chartKey, title, legend, series, max, yFmt, tipFmt }: Props) {
  const plotRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!plotRef.current || !canvasRef.current || !tipRef.current) return;
    return makeChart(plotRef.current, canvasRef.current, tipRef.current, series, { max, yFmt, tipFmt });
  }, [series, max, yFmt, tipFmt]);

  return (
    <div className="ss-chart" data-chart={chartKey}>
      <div className="ss-chart-head">
        <span className="ss-chart-title">{title}</span>
        <span className="ss-legend">
          {legend.map((item) => (
            <span key={item.label} style={{ color: 'var(' + item.color + ')' }}>
              <i />{item.label}
            </span>
          ))}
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
