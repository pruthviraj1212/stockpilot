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
import { access } from "./access.mjs";
test("password required in production", () =>
  assert.throws(() => access({ APP_ENV: "production" })));
test("identifies roles and rejects bad credentials", () => {
  const env = {
    OPERATOR_PASSWORD: "example operator value",
    VIEWER_PASSWORD: "example viewer value",
  };
  const role = access(env);
  assert.equal(role(), null);
  for (const name of ["operator", "viewer"]) {
    const header =
      "Basic " +
      Buffer.from(name + ":" + env[name.toUpperCase() + "_PASSWORD"]).toString(
        "base64",
      );
    assert.equal(role(header), name);
    assert.equal(role(header.slice(0, -5)), null);
  }
});
test("replay, conflicting payload and stale write", (t) => {
  const s = setup(t);
  const cmd = {
    kind: "Issue",
    id: 1,
    qty: 5,
    key: "stock-request-0001",
    version: 0,
  };
  s.apply(cmd);
  s.apply(cmd);
  assert.equal(s.snapshot().items[0].stock, 33);
  assert.throws(() => s.apply({ ...cmd, qty: 3 }), /conflict/);
  assert.throws(
    () => s.apply({ ...cmd, key: "stock-request-0002" }),
    /changed/,
  );
  assert.equal(s.snapshot().revision, 1);
});
test("demand replacement recalculates and validates counts", (t) => {
  const s = setup(t);
  const cmd = { kind: "History", id: 1, qty: 60, history: Array(60).fill(8) };
  s.apply(cmd);
  assert.equal(s.snapshot().items[0].forecast[0], 8);
  assert.throws(() => s.apply({ ...cmd, history: Array(60).fill(-1) }));
  assert.equal(s.snapshot().items[0].stock, 38);
});
