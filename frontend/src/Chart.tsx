import { ColorType, createChart, LineSeries, LineStyle } from 'lightweight-charts';
import type { Time, UTCTimestamp } from 'lightweight-charts';
import { useEffect, useRef } from 'react';
import { clockTime, number, time } from './market';
import type { Point } from './market';

type Line = { color: string; points: Point[]; estimated?: boolean };
const timestamp = (date: string) => Math.floor(Date.parse(date) / 1000) as UTCTimestamp;

export function Chart({ label, lines, detailTime = false }: {
  label: string; lines: Line[]; detailTime?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!container.current || lines.every((line) => !line.points.length)) return;
    const chart = createChart(container.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: '#fff' }, textColor: '#526176' },
      grid: { vertLines: { visible: false }, horzLines: { color: '#edf0f4' } },
      rightPriceScale: { borderColor: '#e2e8ef' },
      timeScale: {
        borderColor: '#e2e8ef',
        timeVisible: true,
        tickMarkFormatter: (value: Time) => {
          const date = new Date(Number(value) * 1000).toISOString();
          return detailTime ? time(date) : clockTime(date);
        },
      },
      localization: {
        locale: 'ko-KR',
        priceFormatter: (value: number) => number.format(value),
        timeFormatter: (value: Time) => time(new Date(Number(value) * 1000).toISOString()),
      },
    });
    for (const line of lines) {
      if (!line.points.length) continue;
      chart.addSeries(LineSeries, {
        color: line.color,
        lineWidth: 2,
        lineStyle: line.estimated ? LineStyle.Dashed : LineStyle.Solid,
        priceLineVisible: false,
        lastValueVisible: false,
      }).setData(line.points.map(({ at, value }) => ({ time: timestamp(at), value })));
    }
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [lines, detailTime]);

  if (lines.every((line) => !line.points.length)) return <p className="empty">차트 자료 없음</p>;
  return <div className="chart" ref={container} role="img" aria-label={label} />;
}
