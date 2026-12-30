# Lightweight Charts для TradeJS

[English](README.md) · [Marketplace](https://tradejs.dev/marketplace/lightweight-charts) · [lightweight-charts 5.4.0](https://github.com/tradingview/lightweight-charts)

Показывает сделки TradeJS на отдельном графике Lightweight Charts, включая частичные выходы на одной свече. Создайте локальный HTML-файл с TradingView Lightweight Charts™. Переключайтесь между отдельными исполнениями и одной меткой на свечу. При переходе между сделками с клавиатуры сохраняется исходное время с точностью до миллисекунд.

> **[Риски торговли](https://docs.tradejs.dev/ru/introduction/trading-risks)**
>
> Графики отображают переданные данные. Сделки в бэктесте смоделированы и не гарантируют будущую доходность. Графики не являются инвестиционной рекомендацией.

## Установка

Node.js 24 · TradeJS 3.1.30

```sh
npm install --save-exact @tradejs/plugin-lightweight-charts
```

## Пример

Сохраните отчёт Trading Signals под именем trading-signals.json. Откройте полученный replay.html в браузере. Стрелки переключают исполнения, колесо мыши меняет масштаб.

```sh
curl -fLSs https://tradejs.dev/marketplace/reports/trading-signals.json -o trading-signals.json
npx tradejs-replay-chart trading-signals.json replay.html
```

Отдельный просмотрщик принимает отчёт TradeJS Marketplace или JSON для одного инструмента с полями interval в минутах, candles и orders. Храните отчёты с личными сделками локально. TradingView Lightweight Charts™ © 2025 TradingView, Inc.

## Локальная проверка

```sh
corepack enable
yarn install --immutable
yarn checks
```

MIT · [TradeJS](https://tradejs.dev)

## Подключение в браузере

Вызовите `await mountReplay(element, report)` из пакета в приложении для браузера. Полученный объект поддерживает выбор исполнения через `select(index)` и удаление графика через `remove()`. Сохраните подпись и ссылку TradingView. Время свечей и исполнений указывайте в миллисекундах UTC. Для частичных выходов используйте [пример с тремя исполнениями на одной свече](README.md#browser-api).

[TradingView Lightweight Charts™](https://www.tradingview.com/) · Copyright (с) 2025 TradingView, Inc. · [Apache 2.0](LICENSE.tradingview)
