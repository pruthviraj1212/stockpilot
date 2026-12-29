import assert from "node:assert/strict";
import { openStore } from "./store.mjs";
import { plan } from "./planning.mjs";

const db = openStore(":memory:");
const cold = () => db.snapshot({ reuse: false });
const warm = () => db.snapshot();
assert.deepEqual(cold(), warm());
const methods = [cold, warm];
const results = new Map(methods.map((fn) => [fn, []]));
console.log(process.version, process.arch);
for (let i = 0; i < 550; i++) {
  for (const fn of methods) {
    const start = performance.now();
    fn();
    const elapsed = performance.now() - start;
    if (i >= 50) results.get(fn).push(elapsed);
  }
  methods.reverse();
}
for (const [fn, times] of results) {
  times.sort((a, b) => a - b);
  console.log(
    fn.name,
    "p50",
    ((times[249] + times[250]) / 2).toFixed(4),
    "ms, p95",
    times[474].toFixed(4),
    "ms",
  );
}
// Hold out the final two weeks. Model selection sees only earlier days.
let count = 0,
  baseline = 0,
  selected = 0;
for (const item of warm().items) {
  const train = item.history.slice(0, -14);
  const { forecast } = plan(train, item.stock, item.incoming, item.lead);
  item.history.slice(-14).forEach((actual, i) => {
    baseline += Math.abs(actual - train.at(-1));
    selected += Math.abs(actual - forecast[i]);
    count++;
  });
}
console.log(
  count,
  "held-out product-days, last value MAE",
  baseline / count,
  "selected MAE",
  selected / count,
);
db.apply({ kind: "Issue", id: 1, qty: 3 });
assert.deepEqual(cold(), warm());
db.close();
