# StockPilot

![Compare forecasts, order inventory and reconcile a partial delivery under concurrent API load](demo.gif)

**30-second walkthrough** · Compare forecasts, order inventory and reconcile a partial delivery. The counter tracks a separate local load driver sending four concurrent GET requests to `/api` every 200 ms. It recorded **600 successful reads and 0 errors** while the browser performed the workflow. This is a demonstration with seeded in-memory data, not a capacity test.

A purchasing workspace for a small warehouse. Compare projected demand with stock already on the shelf and on order, then follow a purchase through partial deliveries and stock reconciliation.

## Start in one command

From the repository root, use Node.js 22.17+ with built-in SQLite and npm. No package installation is needed.

```sh
npm start
```

Open [the local workspace](http://127.0.0.1:8102). The demo binds to loopback. For authenticated deployment, see the [Dockerfile](Dockerfile) and [operations guide](OPERATIONS.md).

## Architecture

```mermaid
flowchart LR
    H[Daily demand CSV] --> B[Browser validation]
    B --> A[Node.js JSON API]
    O[Orders and receipts] --> A
    A --> V[Roles, revision and retry checks]
    V --> D[(SQLite WAL)]
    D --> P{Planning inputs changed?}
    P -->|Yes| F[Backtest three models]
    F --> R[Forecast and reorder rules]
    R --> C[Per-product plan cache]
    P -->|No| C
    C --> S[Inventory snapshot]
    D -->|Orders and ledger| S
    S --> U[Dashboard and CSV export]
```

## Benchmarks

| Snapshot for 12 products | Median | p95 |
| --- | ---: | ---: |
| Recompute every plan | 0.3275 ms | 0.4145 ms |
| Reuse unchanged plans | 0.1038 ms | 0.1226 ms |

Warm reuse cut median snapshot time by **68%**. Both paths read the same in-memory SQLite data and return equal snapshots. The script rechecks equality after a stock issue. Timing excludes JSON encoding, HTTP and rendering. Imports and stock changes can reduce the cache hit rate.

| Forecast on held-out days | Mean absolute error in units |
| --- | ---: |
| Repeat the last observed value | 3.7381 |
| Select by rolling validation error | 3.1357 |

The forecast comparison is independent of caching. For each of 12 synthetic products, only the first 70 days feed model selection. The final 14 days provide 168 unseen product-days for scoring. This sample does not establish performance on real sales data.

Run [benchmark.mjs](benchmark.mjs) with `node benchmark.mjs`. Measured on Node.js 22.17.0.

**Method** · Apple M1, macOS ARM64, CPU only. No GPU or VRAM required. Each path runs 50 warm-ups and 500 timed samples in alternating order. The p95 is the 475th sorted observation. Results vary by host.

## Interface

![Inventory overview with actual demand, forecast and replenishment suggestion](preview.png)

[Mobile preview](mobile.png)

Inspect daily values on the chart and compare on-hand units with the target. The gold marker shows the reorder point. At phone widths the inventory table becomes a list of product cards.

## Run locally

Use Node.js 22.17+ with built-in SQLite. No npm dependencies. Some Node releases print an experimental SQLite warning.

```sh
npm test
npm start
```

Open [the warehouse](http://127.0.0.1:8102). The first run seeds 12 fictional products with 84 daily observations each and two open orders. The database defaults to `inventory.db`. Set `DB=:memory:` for a temporary run or `PORT` to change the port.

## Try a partial delivery

1. Open Studio headphones. Review the proposed order and confirm the quantity. The order increases inbound units immediately.
2. In Purchase orders, receive four units. On-hand stock rises from 38 to 42 while outstanding units fall by four.
3. Check Stock ledger, issue a unit and export the filtered inventory as CSV. Try receiving more than the remaining quantity through the API to see the transaction roll back.

## Forecasting and replenishment

[planning.mjs](planning.mjs) evaluates three statistical models separately for each SKU. A four-week weekday average captures seasonality, a 14-day mean smooths noise and exponential smoothing gives more weight to recent sales. Each model predicts the last 14 days one day at a time using only earlier observations. Lowest mean absolute error (MAE, in units) wins. The displayed error measures model selection performance on the sample, not expected live accuracy.

The chart shows 42 observed days and 14 projected days. The planner calculates 28 days internally for lead times up to 14 days.

- Safety stock is the ceiling of 1.5 × MAE × square root of lead days, a planning heuristic.
- Reorder point covers expected lead-time demand plus safety stock.
- Target adds another 14 days of expected demand.
- When on-hand plus outstanding units reaches or falls below the reorder point, the suggestion fills the gap to target.

## Data contract

GET `/api` returns products, forecasts, orders and the latest 100 ledger entries. POST `/api` accepts JSON such as `{"kind":"Purchase","id":1,"qty":30,"key":"demo-purchase-0001","version":0}`. Purchase, Issue and Return use a product id. Receive uses an order id. All quantities are positive integers. [store.mjs](store.mjs) performs validation, balance changes and ledger writes in one SQLite transaction.

## Forecast lab

Open Forecast lab beside the chart to compare model errors. Import 42–365 daily whole-unit counts (0–100000 each) from CSV or text, oldest first, without headers or missing dates. Confirm replacement to recalculate forecasts and record the import. Historical demand is separate from stock movements. The catalog is seeded, and purchase orders stay internal.

Every POST must carry the current snapshot revision in version and a unique key such as a UUID. Reuse the same payload and key on retry. Stale writes or conflicting keys return HTTP 409. History imports use kind History, the product id, an array named history and qty equal to the number of observations.

## Deployment

[Operations guide](OPERATIONS.md) · [Container build](Dockerfile) · [Compose service](compose.yaml)

The default local demo runs on loopback without credentials. The container requires an operator password and supports a read-only viewer. Both modes seed fictional data. This project has no hosted service attached.
