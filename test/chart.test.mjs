import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { prepareReplay, markersFor } from '@tradejs/plugin-lightweight-charts';
const t = 1700000100000;
const report = {
  symbol: 'BTCUSDT',
  interval: '15',
  candles: [
    [t, 100, 115, 98, 110],
    [t + 900000, 110, 111, 100, 105],
  ],
  orders: [
    {
      timestamp: t + 60,
      price: 101,
      type: 'OPEN_LONG',
      qty: 1,
      signal: 'not-exported',
    },
    { timestamp: t + 1000, price: 105, type: 'TAKE_PROFIT_LONG', qty: 0.4 },
    { timestamp: t + 2900, price: 110, type: 'TAKE_PROFIT_LONG', qty: 0.6 },
  ],
};
test('three executions on one bar retain the exact fill times and quantities', () => {
  const replay = prepareReplay(report);
  assert.deepEqual(
    replay.fills.map((x) => x.timestamp),
    report.orders.map((x) => x.timestamp),
  );
  assert.deepEqual(
    replay.fills.map((x) => x.qty),
    [1, 0.4, 0.6],
  );
  assert.equal(markersFor(replay, true)[0].text, '3 fills');
  assert.deepEqual(
    markersFor(replay, false).map((x) => x.time),
    [t / 1000, t / 1000, t / 1000],
  );
  assert.equal(
    createRequire(import.meta.url)(
      '@tradejs/plugin-lightweight-charts',
    ).prepareReplay(report).fills.length,
    3,
  );
});
test('converts marketplace rows, rejects gaps and wrong symbols', () => {
  const trades = [
    {
      side: 'SHORT',
      entryAt: t,
      entry: 110,
      exitAt: t + 900000,
      exit: 106,
      reason: 'TAKE_PROFIT_SHORT',
    },
  ];
  assert.deepEqual(
    prepareReplay({ ...report, orders: undefined, trades }).fills.map(
      (f) => f.index,
    ),
    [0, 1],
  );
  for (const timestamp of [t - 1, t + 1800000, NaN])
    assert.throws(() =>
      prepareReplay({
        ...report,
        orders: [{ ...report.orders[0], timestamp }],
      }),
    );
  assert.throws(
    () =>
      prepareReplay({
        ...report,
        orders: [{ ...report.orders[0], symbol: 'ETHUSDT' }],
      }),
    /Mixed/,
  );
});
test('CLI makes a local chart and excludes extra fields', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tradejs-replay-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'in.json'),
    html = join(dir, 'out.html');
  writeFileSync(
    file,
    JSON.stringify({ ...report, symbol: '</script><script>unexpected()' }),
  );
  execFileSync(process.execPath, ['dist/cli.js', file, html]);
  const out = readFileSync(html, 'utf8');
  assert.ok(
    !out.includes('not-exported') && !out.includes('<script>unexpected()'),
  );
  assert.match(out, /TradingView/);
  assert.match(out, /Apache License/);
});
