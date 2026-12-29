const navIcons = [
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5h13"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="M3 10a2 2 0 0 0 2 2h3"/><path d="M3 5v12a2 2 0 0 0 2 2h3"/></svg>',
];
const kpiIcons = [
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
];
let busy = false,
  timer,
  pending = new Map();
function notice(text) {
  clearTimeout(timer);
  $("toast").textContent = text;
  timer = setTimeout(() => ($("toast").textContent = ""), 3200);
}
function requestBody(payload) {
  const signature = JSON.stringify(payload);
  if (!pending.has(signature)) pending.set(signature, crypto.randomUUID());
  return JSON.stringify({ ...payload, key: pending.get(signature) });
}

const $ = (s) => document.getElementById(s),
  money = (v) =>
    v.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }),
  sum = (a) => a.reduce((a, b) => a + b, 0);
let tab = 0,
  selection = 1,
  data,
  rows,
  headers;
async function refresh(payload) {
  if (busy) return;
  if (payload && data.role === "viewer")
    return alert("Viewer access is read only");
  busy = true;
  try {
    let response = await fetch(
      "/api",
      payload
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: requestBody({ ...payload, version: data.revision }),
          }
        : {},
    );
    let result = await response.json();
    if (!response.ok) throw Error(result.error);
    data = result;
    $("role").textContent = result.role + " workspace";
    if (payload) {
      pending.clear();
      notice("Changes saved");
    }
    $("dlg").close();
    $("lab").close();
    render();
  } catch (e) {
    alert(e.message);
  } finally {
    busy = false;
  }
}
function chart(t) {
  const points = [...t.history.slice(-42), ...t.forecast.slice(0, 14)],
    peak = Math.ceil(Math.max(...points) / 5) * 5;
  const x = (i) => 40 + i * 12,
    y = (v) => 154 - (v / peak) * 135,
    line = (a, b) =>
      points
        .map((v, i) => (i >= a && i <= b ? x(i) + "," + y(v) : ""))
        .join(" ");
  return `<svg viewBox="0 0 720 185" role=img aria-label="Daily unit demand with two-week forecast">
<defs><linearGradient id=g x2=0 y2=1><stop stop-color="#22b189" stop-opacity=".26"/><stop offset="1" stop-color="white"/></linearGradient></defs>
<rect x=532 y=15 width=170 height=139 fill="#f3f8e9"/>
${[0, 0.5, 1].map((k) => `<path d="M40 ${y(k * peak)}H702" stroke="#e1e9e6"/><text x=3 y="${y(k * peak) + 4}" font-size=12 fill="#657972">${k * peak}</text>`).join("")}
<polygon points="40,154 ${line(0, 41)} 532,154" fill="url(#g)"/>
<polyline points="${line(0, 41)}" fill="none" stroke="#03866b" stroke-width=3 stroke-linejoin="round"/>
<polyline points="${line(41, 55)}" fill="none" stroke="#79a02c" stroke-width=3 stroke-dasharray="6 4"/>
<circle cx=532 cy="${y(points[41])}" r=5 fill="#008567"/>
${["−6 weeks", "−4 weeks", "−2 weeks", "Today", "+2 weeks"].map((v, i) => `<text x="${35 + i * 156}" y=178 fill="#607671" font-size=12>${v}</text>`).join("")}</svg>`;
}
function render() {
  const { items, orders } = data,
    t = items.find((a) => a.id === selection);
  $("nav").innerHTML = ["Overview", "Purchase orders", "Stock ledger"]
    .map(
      (v, i) =>
        `<button class="${i === tab ? "active" : ""}" onclick="tab=${i};render()">${navIcons[i]}${v}</button>`,
    )
    .join("");
  $("title").textContent = [
    "Inventory overview",
    "Purchase orders",
    "Stock ledger",
  ][tab];
  $("subtitle").textContent = [
    "Demand planning and replenishment · USD",
    "Receive full or partial deliveries",
    "Latest 100 movements · UTC",
  ][tab];
  $("summary").innerHTML = tab
    ? "<br>"
    : `<div class=grid>${[
        ["Inventory value", money(sum(items.map((a) => a.stock * a.cost)))],
        ["Units on hand", sum(items.map((a) => a.stock)).toLocaleString()],
        [
          "Reorder alerts",
          items.filter((a) => a.quantity).length + " / " + items.length,
        ],
        ["Inbound units", sum(items.map((a) => a.incoming))],
      ]
        .map(
          ([k, v], i) =>
            `<article class=metric>${kpiIcons[i]}<small>${k}</small><b>${v}</b></article>`,
        )
        .join("")}</div>
<div class=feature><div class=panel><div class=row><h2>Demand forecast</h2><button class=lab onclick="showLab()"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/></svg>Forecast lab</button><select class=push aria-label=Product onchange="selection=+this.value;render()">${items.map((a) => `<option value=${a.id} ${selection === a.id ? "selected" : ""}>${a.name}</option>`).join("")}</select></div>${chart(t)}<div class=row><small style="color:#008567">━　Actual units</small><small style="color:#65871e">┄　Forecast</small><small class=push>${t.model} · MAE ${t.mae.toFixed(2)}</small></div></div>
<article class=dark><div class=row><small><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/></svg>REPLENISHMENT</small><em class="push ${t.status}">${t.status}</em></div><h2>${t.name}</h2><b>${t.quantity} units</b><p>${t.cover ?? "∞"} days on hand · ${t.lead} days lead time<br>Reorder at ${t.reorder} units including ${t.buffer} safety units. Target stock is ${t.target}.</p><button class=primary onclick="edit('Purchase',${t.id})">${t.quantity ? "Create order　·　" + money(t.quantity * t.cost) : "Custom order"}　↗</button></article></div>`;
  $("controls").innerHTML =
    `<h2>${["Product inventory", "Order register", "Activity"][tab]}</h2><input class=push type=search placeholder="Search products" id=query oninput="table()">${tab ? "" : '<select aria-label="Stock status" id=status onchange="table()"><option>All statuses</option><option>Reorder</option><option>Healthy</option><option>Inbound</option></select>'}`;
  table();
}
function table() {
  headers = [
    [
      "Product",
      "Supplier",
      "On hand",
      "Inbound",
      "Cover (days)",
      "Status",
      "Actions",
    ],
    ["Order", "Product", "Ordered", "Received", "Value", "Status"],
    ["UTC", "Product", "Action", "Stock change", "Reference"],
  ][tab];
  const source = [data.items, data.orders, data.ledger][tab].filter(
    (a) =>
      a.name.toLowerCase().includes($("query").value.toLowerCase()) &&
      (tab || !$("status").selectedIndex || a.status === $("status").value),
  );
  const btn = (kind, id) =>
    `<button onclick="edit('${kind}',${id})">${kind}</button>`;
  rows = source.map((a) =>
    tab === 2
      ? [a.stamp, a.name, a.kind, a.delta, a.ref]
      : tab === 1
        ? [
            "PO-" + a.id,
            a.name,
            a.qty,
            a.received,
            money(a.qty * a.cost),
            a.qty === a.received ? "Complete" : btn("Receive", a.id),
          ]
        : [
            `<button onclick="selection=${a.id};render();window.scrollTo(0,0)">${a.name}</button>`,
            a.supplier,
            a.stock,
            a.incoming,
            a.cover ?? "∞",
            `<em class=${a.status}>${a.status}</em>`,
            btn("Issue", a.id) + " " + btn("Return", a.id),
          ],
  );
  $("tableBox").innerHTML =
    `<table><thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((row, i) => `<tr class="${!tab && source[i].id === selection ? "selected" : ""}">${row.map((v) => "<td>" + v + "</td>").join("")}</tr>`).join("")}</tbody></table>${rows.length ? "" : "<p>No records to display.</p>"}`;
}
function edit(kind, id) {
  const a = (kind === "Receive" ? data.orders : data.items).find(
      (x) => x.id === id,
    ),
    u = $("units");
  $("operation").textContent = kind + " · " + a.name;
  $("details").textContent = a.supplier + " · " + money(a.cost) + " per unit";
  u.max =
    kind === "Receive"
      ? a.qty - a.received
      : kind === "Issue"
        ? a.stock
        : 100000;
  u.value =
    kind === "Purchase" ? a.quantity || 1 : kind === "Receive" ? u.max : 1;
  u.oninput = () =>
    ($("cost").textContent = "Total value　" + money(u.value * a.cost));
  u.oninput();
  $("form").onsubmit = (e) => {
    e.preventDefault();
    refresh({ kind, id, qty: +u.value });
  };
  $("dlg").showModal();
}
function downloadCSV() {
  let csv = [headers, ...rows]
    .map((row) =>
      row
        .slice(0, tab ? undefined : -1)
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/<[^>]+>/g, "")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\n");
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = ["stock", "orders", "ledger"][tab] + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
refresh();

function showLab() {
  const t = data.items.find((i) => i.id === selection);
  $("models").innerHTML =
    `<h3>${t.name}</h3><p>Mean absolute error over 14 one-day forecasts. Lower is better.</p>${t.scores.map(({ model, mae }, i) => `<div class=score><div class=row>${model} ${i === 0 ? "<em>Selected</em>" : ""}<b class=push>${mae.toFixed(2)}</b></div><progress max="${t.scores.at(-1).mae || 1}" value="${mae}"></progress></div>`).join("")}<p>Next 14 days · ${Math.round(sum(t.forecast.slice(0, 14)))} units expected</p>`;
  $("file").value = "";
  $("lab").showModal();
}
$("importer").onsubmit = async (e) => {
  e.preventDefault();
  const f = $("file").files[0];
  if (f.size > 8192) return alert("File too large");
  const values = (await f.text())
    .trim()
    .split(/,|\r?\n/)
    .map((v) => v.trim());
  if (
    values.some((v) => !/^\d+$/.test(v)) ||
    values.length < 42 ||
    values.length > 365
  )
    return alert("Expected 42–365 daily counts");
  if (
    confirm(
      "Replace the selected product’s history with " + values.length + " days?",
    )
  )
    refresh({
      kind: "History",
      qty: values.length,
      id: selection,
      history: values.map(Number),
    });
};
