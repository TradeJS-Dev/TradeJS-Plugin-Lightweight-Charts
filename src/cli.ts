#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { prepareReplay, type Report } from './index.js';
const [input, output] = process.argv.slice(2);
if (!input || !output)
  throw Error('Usage: tradejs-replay-chart report.json replay.html');
const report: Report = JSON.parse(readFileSync(input, 'utf8'));
const { symbol, interval, candles, fills } = prepareReplay(report);
// Only the fields displayed in the replay enter the output, never the source
// order log, private metadata, signals, identifiers or unrelated configuration.
const safe = {
  symbol,
  interval,
  candles: candles.map((c) => [c.time * 1000, c.open, c.high, c.low, c.close]),
  orders: fills.map(({ type, price, qty, timestamp }) => ({
    type,
    price,
    qty,
    timestamp,
  })),
};
const data = JSON.stringify(safe).replaceAll('<', '\\u003c');
const script = readFileSync(
  new URL('./browser.js', import.meta.url),
  'utf8',
).replace(/<\/script/gi, '<\\/script');
const license = readFileSync(
  new URL('../LICENSE.tradingview', import.meta.url),
  'utf8',
)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;');
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>TradeJS · Trade replay</title>
<style>body{margin:4vw auto;max-width:1180px;padding:0 16px;background:#101b29;color:#e3edf8;font:16px/1.6 system-ui}h1{font-size:1.55rem}button{padding:.65rem .85rem;margin:0 .4rem .8rem 0;background:#163447;border:1px solid #358398;border-radius:.5rem;color:white;cursor:pointer}button:disabled{opacity:.55}output{display:block;color:#62e1cd;margin-top:1rem}a,summary{color:#a4b9cb;font-size:.81rem}pre{white-space:pre-wrap}</style>
<h1>TradeJS · Trade replay</h1><main id="chart"></main><details><summary>Lightweight Charts license</summary><pre>${license}</pre></details>
<script id="report" type="application/json">${data}</script><script>${script}</script></html>`;
writeFileSync(output, html, { flag: 'wx' });
