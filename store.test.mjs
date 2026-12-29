import { test } from "node:test";
import assert from "node:assert/strict";
import { openStore } from "./store.mjs";
import { plan } from "./planning.mjs";
function setup(t) {
  const store = openStore(":memory:");
  t.after(store.close);
  return store;
}
test("recognizes repeating weekday cycles", () => {
  const p = plan(
    Array.from({ length: 84 }, (_, i) => i % 7),
    0,
    0,
    7,
  );
  assert.equal(p.mae, 0);
  assert.equal(p.quantity, 63);
  assert.equal(p.model, "Weekly seasonal");
});
test("zero demand needs no order", () =>
  assert.equal(plan(Array(42).fill(0), 0, 0, 7).quantity, 0));
test("insufficient samples", () => assert.throws(() => plan([1], 1, 0, 7)));
test("partial receipt and rollback", (t) => {
  const s = setup(t);
  s.apply({ kind: "Purchase", id: 1, qty: 30 });
  const id = s.snapshot().orders[0].id;
  s.apply({ kind: "Receive", id, qty: 12 });
  assert.throws(() => s.apply({ kind: "Receive", id, qty: 19 }));
  const { items, ledger } = s.snapshot();
  assert.equal(items[0].stock, 50);
  assert.equal(items[0].incoming, 18);
  assert.equal(ledger.length, 2);
  s.apply({ kind: "Receive", id, qty: 18 });
  assert.throws(() => s.apply({ kind: "Receive", id, qty: 1 }));
});
test("rejects invalid movements", (t) => {
  const s = setup(t);
  for (const qty of [-1, 0, 1.2, 39, "2"])
    assert.throws(() => s.apply({ kind: "Issue", id: 1, qty }));
  assert.equal(s.snapshot().ledger.length, 0);
});
test("returns and issues balance", (t) => {
  const s = setup(t);
  for (const kind of ["Issue", "Return"]) s.apply({ kind, id: 1, qty: 10 });
  assert.equal(s.snapshot().items[0].stock, 38);
});
