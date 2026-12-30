# Lightweight Charts for TradeJS

[По-русски](README.ru.md) · [Marketplace](https://tradejs.dev/marketplace/lightweight-charts) · [lightweight-charts 5.4.0](https://github.com/tradingview/lightweight-charts)

Replay TradeJS fills on a separate Lightweight Charts candlestick chart, including partial exits on the same candle. Generate a local HTML file with TradingView Lightweight Charts™. Switch between individual fills and one marker per candle. Keyboard navigation preserves the original millisecond timestamps, including multiple exits on one bar.

> **[Trading risks](https://docs.tradejs.dev/introduction/trading-risks)**
>
> Charts illustrate the supplied data. Backtest trades are simulated and do not guarantee future returns. Charts do not constitute investment advice.

## Installation

Node.js 24 · TradeJS 3.1.30

```sh
npm install --save-exact @tradejs/plugin-lightweight-charts
```

## Example

Save the Trading Signals report as trading-signals.json. Open the generated replay.html in your browser. Use the arrow keys to inspect fills and the mouse wheel to zoom.

```sh
curl -fLSs https://tradejs.dev/marketplace/reports/trading-signals.json -o trading-signals.json
npx tradejs-replay-chart trading-signals.json replay.html
```

This standalone viewer accepts a TradeJS Marketplace report or a single-symbol JSON file with interval in minutes, candles and orders. Keep the report private if it contains personal trades. TradingView Lightweight Charts™ © 2025 TradingView, Inc.

## Local checks

```sh
corepack enable
yarn install --immutable
yarn checks
```

MIT · [TradeJS](https://tradejs.dev)

## Browser API

Call `await mountReplay(element, report)` from the package in a browser bundle. The returned controller exposes `select(index)` and `remove()`. Keep the TradingView attribution and link visible. Use UTC milliseconds for candles and fills. For partial exits, pass one order per fill in a single-symbol report.

```json
{
  "symbol": "BTCUSDT",
  "interval": "15",
  "candles": [[1700000100000, 100, 115, 98, 110]],
  "orders": [
    { "timestamp": 1700000100060, "price": 101, "type": "OPEN_LONG", "qty": 1 },
    {
      "timestamp": 1700000101000,
      "price": 105,
      "type": "TAKE_PROFIT_LONG",
      "qty": 0.4
    },
    {
      "timestamp": 1700000102900,
      "price": 110,
      "type": "TAKE_PROFIT_LONG",
      "qty": 0.6
    }
  ]
}
```

[TradingView Lightweight Charts™](https://www.tradingview.com/) · Copyright (с) 2025 TradingView, Inc. · [Apache 2.0](LICENSE.tradingview)
