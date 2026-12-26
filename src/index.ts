import type { Candle, Order, OrderType } from '@tradejs/types';
import type { SeriesMarker, Time, UTCTimestamp } from 'lightweight-charts';

type Fill = Pick<Order, 'timestamp' | 'price'> & {
  type: OrderType;
  qty?: number;
};
type Bar = Pick<Candle, 'timestamp' | 'open' | 'high' | 'low' | 'close'>;
type Row = [number, number, number, number, number];
type RoundTrip = {
  entryAt: number;
  entry: number;
  exitAt: number;
  exit: number;
  side: 'LONG' | 'SHORT';
  reason: OrderType;
  qty?: number;
};
export type Report = {
  symbol: string;
  interval: number | string;
  candles: readonly (Bar | Row)[];
} & (
  | { trades: readonly RoundTrip[]; orders?: never }
  | { orders: readonly Fill[]; trades?: never }
);
export const attribution =
  'TradingView Lightweight Charts™ · Copyright (с) 2025 TradingView, Inc.';
const seconds = (ms: number) => (ms / 1000) as UTCTimestamp;
const price = (v: number) => Number.isFinite(v) && v > 0;
export function prepareReplay(report: Report) {
  const step = Number(report.interval) * 60_000;
  if (
    !Number.isSafeInteger(step) ||
    step < 60000 ||
    step % 60000 ||
    !report.candles.length ||
    typeof report.symbol !== 'string' ||
    !report.symbol.trim()
  )
    throw Error('Expected symbol, candles and interval in minutes');
  let prev = -Infinity;
  const candles = report.candles.map((row) => {
    const [timestamp, open, high, low, close] = Array.isArray(row)
      ? row
      : [row.timestamp, row.open, row.high, row.low, row.close];
    if (
      !Number.isSafeInteger(timestamp) ||
      timestamp % 1000 !== 0 ||
      timestamp - prev < step ||
      ![open, high, low, close].every(price) ||
      low > Math.min(open, close) ||
      high < Math.max(open, close)
    )
      throw Error('Invalid or overlapping candles');
    prev = timestamp;
    return { time: seconds(timestamp), open, high, low, close };
  });
  const source: readonly Fill[] =
    report.orders ??
    report.trades.flatMap((t) => [
      {
        timestamp: t.entryAt,
        price: t.entry,
        type: ('OPEN_' + t.side) as OrderType,
        qty: t.qty,
      },
      { timestamp: t.exitAt, price: t.exit, type: t.reason, qty: t.qty },
    ]);
  if (!source.length) throw Error('No fills');
  let index = 0;
  const fills = [...source]
    .sort((a, b) => a.timestamp - b.timestamp)
    .map((f) => {
      if ('symbol' in f && f.symbol !== report.symbol)
        throw Error('Mixed symbols');
      if (
        !Number.isSafeInteger(f.timestamp) ||
        !price(f.price) ||
        !/^(OPEN|CLOSE|TAKE_PROFIT|STOP_LOSS)_(LONG|SHORT)$/.test(f.type) ||
        (f.qty != null && !price(f.qty))
      )
        throw Error('Invalid fill');
      while (
        index + 1 < candles.length &&
        candles[index + 1]!.time * 1000 <= f.timestamp
      )
        index++;
      const time = candles[index]!.time;
      if (f.timestamp < time * 1000 || f.timestamp >= time * 1000 + step)
        throw Error('Fill outside candle coverage');
      return {
        type: f.type,
        price: f.price,
        qty: f.qty,
        timestamp: f.timestamp,
        time,
        index,
      };
    });
  return {
    symbol: report.symbol,
    interval: Number(report.interval),
    candles,
    fills,
  };
}

type Replay = ReturnType<typeof prepareReplay>;
export function markersFor(
  replay: Replay,
  grouped: boolean,
): SeriesMarker<Time>[] {
  const result: SeriesMarker<Time>[] = [];
  let count = 0;
  for (const f of replay.fills) {
    const last = result.at(-1);
    if (grouped && last?.time === f.time) {
      count++;
      last.text = count + ' fills';
      last.shape = 'circle';
      last.color = '#38bdf8';
      continue;
    }
    count = 1;
    const buy =
      f.type === 'OPEN_LONG' ||
      (f.type.endsWith('_SHORT') && !f.type.startsWith('OPEN'));
    result.push({
      time: f.time,
      position: buy ? 'belowBar' : 'aboveBar',
      shape: buy ? 'arrowUp' : 'arrowDown',
      color: buy ? '#2dd4bf' : '#fb7185',
      text: f.type.startsWith('OPEN') ? 'Entry' : 'Exit',
    });
  }
  return result;
}

export async function mountReplay(container: HTMLElement, report: Report) {
  const replay = prepareReplay(report);
  const { createChart, CandlestickSeries, createSeriesMarkers, ColorType } =
    await import('lightweight-charts');
  const controls = document.createElement('div');
  const plot = document.createElement('div');
  plot.style.height = 'clamp(280px, 60vh, 640px)';
  const info = document.createElement('output');
  info.setAttribute('aria-live', 'polite');
  const credit = document.createElement('a');
  credit.href = 'https://www.tradingview.com/';
  credit.textContent = attribution;
  const group = document.createElement('button');
  const prev = document.createElement('button');
  const next = document.createElement('button');
  const reset = document.createElement('button');
  prev.textContent = '← Previous';
  next.textContent = 'Next →';
  reset.textContent = 'Fit chart';
  controls.append(prev, next, group, reset);
  const root = document.createElement('section');
  root.tabIndex = 0;
  root.setAttribute(
    'aria-label',
    'TradeJS replay. Use left and right arrows to inspect fills.',
  );
  root.append(controls, plot, info, document.createElement('br'), credit);
  container.append(root);
  const chart = createChart(plot, {
    autoSize: true,
    layout: {
      background: { type: ColorType.Solid, color: '#101b29' },
      textColor: '#cbd5e1',
      attributionLogo: true,
    },
    grid: { vertLines: { color: '#1e3045' }, horzLines: { color: '#1e3045' } },
    timeScale: { timeVisible: true, secondsVisible: false },
  });
  const series = chart.addSeries(CandlestickSeries);
  series.setData(replay.candles);
  const markers = createSeriesMarkers(series, []);
  let current = 0,
    grouped = true;
  let compact = false;
  chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
    const nextCompact =
      !!range && (range.to - range.from) * 9 > plot.clientWidth;
    if (nextCompact !== compact) {
      compact = nextCompact;
      renderMarkers();
    }
  });
  function renderMarkers() {
    const points = markersFor(replay, grouped);
    markers.setMarkers(
      compact ? points.map((p) => ({ ...p, text: '', size: 0.6 })) : points,
    );
    group.setAttribute('aria-pressed', String(grouped));
    group.textContent = grouped ? 'Show each fill' : 'Group by candle';
  }
  function select(i: number) {
    current = Math.max(0, Math.min(i, replay.fills.length - 1));
    const f = replay.fills[current]!;
    info.textContent = [
      replay.symbol,
      replay.interval + 'm',
      current + 1 + ' / ' + replay.fills.length,
      new Date(f.timestamp).toISOString(),
      f.type,
      Number(f.price.toPrecision(11)),
      f.qty == null ? '' : '× ' + Number(f.qty.toPrecision(8)),
    ]
      .filter(Boolean)
      .join(' · ');
    prev.disabled = current === 0;
    next.disabled = current === replay.fills.length - 1;
    const scale = chart.timeScale();
    const span = Math.min(60, replay.candles.length);
    const left = Math.max(
      0,
      Math.min(f.index - Math.floor(span / 2), replay.candles.length - span),
    );
    scale.setVisibleLogicalRange({ from: left - 1, to: left + span });
  }
  group.onclick = () => {
    grouped = !grouped;
    renderMarkers();
  };
  prev.onclick = () => select(current - 1);
  next.onclick = () => select(current + 1);
  reset.onclick = () => chart.timeScale().fitContent();
  root.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      select(current + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
  renderMarkers();
  select(0);
  return {
    select,
    remove() {
      chart.remove();
      root.remove();
    },
  };
}
