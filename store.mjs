import { DatabaseSync } from "node:sqlite";
import { plan } from "./planning.mjs";
const products = [
  "Studio headphones",
  "Arc desk lamp",
  "Canvas backpack",
  "Mechanical keyboard",
  "Portable speaker",
  "Aluminium stand",
  "Travel adapter",
  "Wireless mouse",
  "USB-C dock",
  "Monitor arm",
  "Power bank",
  "Cable organizer",
];
export function openStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS requests(key TEXT PRIMARY KEY, payload TEXT);
CREATE TABLE IF NOT EXISTS items(id INTEGER PRIMARY KEY,name TEXT, supplier TEXT, stock INTEGER CHECK(stock>=0), cost INTEGER, lead INTEGER, history TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,item INTEGER REFERENCES items,qty INTEGER,received INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY,item INTEGER REFERENCES items,kind TEXT,delta INTEGER,ref TEXT,stamp TEXT DEFAULT CURRENT_TIMESTAMP);`);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  if (!all("select id from items").length) {
    products.forEach((name, i) => {
      const history = Array.from({ length: 84 }, (_, d) =>
        Math.round(
          (8 + (i % 5) * 2) *
            (1 + d / 300) *
            (1 + 0.26 * Math.sin((d * 2 * Math.PI) / 7)) +
            3 * Math.sin(d * 12.47 + i * 4) +
            2 * Math.cos(d * 7.81),
        ),
      );
      run(
        "insert into items values(?,?,?,?,?,?,?)",
        i + 1,
        name,
        ["Vale Audio", "Eastline", "North Goods"][i % 3],
        [38, 77, 281, 110, 320, 311, 39, 302, 244, 181, 21, 190][i],
        [89, 42, 36, 74, 52, 24, 18, 23, 56, 38, 39, 8][i],
        5 + (i % 7),
        JSON.stringify(history),
      );
    });
    run("insert into orders(item,qty) values(4,220),(10,160)");
  }
  const revision = () =>
    all("select coalesce(max(id),0) as n from ledger")[0].n;
  // One entry per product. History imports, receipts and order changes
  // invalidate only products whose planning inputs actually changed.
  const plans = new Map();
  function snapshot({ reuse = true } = {}) {
    const orders = all(
      "select orders.*,items.name,items.cost,items.supplier from orders join items on item=items.id order by orders.id desc",
    );
    const items = all("select * from items").map((item) => {
      const history = JSON.parse(item.history);
      const incoming = orders
        .filter((o) => o.item === item.id)
        .reduce((s, o) => s + o.qty - o.received, 0);
      const key = JSON.stringify([
        item.history,
        item.stock,
        incoming,
        item.lead,
      ]);
      let entry = plans.get(item.id);
      if (!reuse || entry?.key !== key) {
        entry = { key, value: plan(history, item.stock, incoming, item.lead) };
        if (reuse) plans.set(item.id, entry);
      }
      return {
        ...item,
        history,
        incoming,
        ...structuredClone(entry.value),
      };
    });
    return {
      revision: revision(),
      items,
      orders,
      ledger: all(
        "select ledger.*,items.name from ledger join items on item=items.id order by ledger.id desc limit 100",
      ),
    };
  }
  function apply({ kind, id, qty, key, version, history }) {
    if (
      !Number.isInteger(id) ||
      !Number.isInteger(qty) ||
      qty <= 0 ||
      qty > 100000
    )
      throw Error("Enter a whole quantity from 1 to 100000");
    db.exec("BEGIN IMMEDIATE");
    try {
      if (key !== undefined) {
        if (typeof key !== "string" || !/^[-a-zA-Z0-9]{16,64}$/.test(key))
          throw Error("Invalid request key");
        const payload = JSON.stringify([kind, id, qty, history]);
        const previous = all(
          "select payload from requests where key=?",
          key,
        )[0];
        if (previous) {
          if (previous.payload !== payload) throw Error("Request key conflict");
          db.exec("COMMIT");
          return;
        }
        run("insert into requests values(?,?)", key, payload);
      }
      if (version !== undefined && version !== revision())
        throw Error("Inventory changed. Refresh before retrying.");
      let item = id,
        delta = 0,
        ref = "";
      if (kind === "Receive") {
        const order = all("select * from orders where id=?", id)[0];
        if (!order || qty > order.qty - order.received)
          throw Error("Receipt exceeds remaining units");
        item = order.item;
        delta = qty;
        ref = "PO-" + id;
        run("update orders set received=received+? where id=?", qty, id);
      } else {
        const product = all("select * from items where id=?", id)[0];
        if (!product) throw Error("Unknown product");
        if (kind === "History") {
          if (
            !Array.isArray(history) ||
            history.length !== qty ||
            history.length < 42 ||
            history.length > 365 ||
            history.some((n) => !Number.isSafeInteger(n) || n < 0 || n > 100000)
          )
            throw Error("Expected 42 to 365 daily unit counts");
          run(
            "update items set history=? where id=?",
            JSON.stringify(history),
            id,
          );
          ref = history.length + " days imported";
        } else if (kind === "Purchase") {
          ref =
            "PO-" +
            run("insert into orders(item,qty) values(?,?)", id, qty)
              .lastInsertRowid +
            " · " +
            qty +
            " units";
        } else if (kind === "Issue") {
          if (product.stock < qty) throw Error("Insufficient stock");
          delta = -qty;
        } else if (kind === "Return") delta = qty;
        else throw Error("Unknown operation");
      }
      run("update items set stock=stock+? where id=?", delta, item);
      run(
        "insert into ledger(item,kind,delta,ref) values(?,?,?,?)",
        item,
        kind,
        delta,
        ref,
      );
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return { snapshot, apply, close: () => db.close() };
}
