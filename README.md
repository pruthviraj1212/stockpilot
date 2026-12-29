# StockPilot

A purchasing workspace for a small warehouse. Compare projected demand with stock already on the shelf and on order, then follow a purchase through partial deliveries and stock reconciliation.

![Inventory overview with actual demand, forecast and replenishment suggestion](preview.png)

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

GET `/api` returns products, forecasts, orders and the latest 100 ledger entries. POST `/api` accepts JSON such as `{"kind":"Purchase","id":1,"qty":30}`. Purchase, Issue and Return use a product id. Receive uses an order id. All quantities are positive integers. [store.mjs](store.mjs) performs validation, balance changes and ledger writes in one SQLite transaction.

## Scope

Single-user local portfolio simulation. Prices are whole USD. Demand history is fixed for repeatable comparisons. Movements change balances without retraining on new sales. Outstanding orders count toward stock position regardless of delivery date. No supplier messages or payments are sent. A hosted version would need access controls, deduplication of retried orders, dated inbound schedules and a sales feed.
