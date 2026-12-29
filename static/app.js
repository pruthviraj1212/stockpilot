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
    peak = 1 * Math.ceil(Math.max(1, ...points) / 5) * 5;
  const x = (i) => 40 + i * 12,
    y = (v) => 154 - (v / peak) * 135,
    line = (a, b) =>
      points
        .map((v, i) => (i >= a && i <= b ? x(i) + "," + y(v) : ""))
        .join(" ");
  return `<svg class=plot viewBox="0 0 720 185" role=img aria-label="Daily unit demand with two-week forecast">
<defs><linearGradient id=g x2=0 y2=1><stop stop-color="#4986ff" stop-opacity=".26"/><stop offset="1" stop-color="white"/></linearGradient></defs>
<rect x=532 y=15 width=170 height=139 fill="#fff7eb"/>
${[0, 0.25, 0.5, 0.75, 1].map((k) => `<path d="M40 ${y(k * peak)}H702" stroke="#e3e8f3"/><text x=3 y="${y(k * peak) + 4}" font-size=12 fill="#67748c">${k * peak}</text>`).join("")}
<polygon points="40,154 ${line(0, 41)} 532,154" fill="url(#g)"/>
<polyline points="${line(0, 41)}" fill="none" stroke="#285dec" stroke-width=3 stroke-linejoin="round"/>
<polyline points="${line(41, 55)}" fill="none" stroke="#e78719" stroke-width=3 stroke-dasharray="6 4"/>
<circle cx=532 cy="${y(points[41])}" r=5 fill="#285dec"/>
${["−6 weeks", "−4 weeks", "−2 weeks", "Today", "+2 weeks"].map((v, i) => `<text x="${i === 4 ? 702 : 35 + i * 156}" text-anchor="${i === 4 ? "end" : "start"}" y=178 fill="#67748c" font-size=12>${v}</text>`).join("")}${points.map((v, i) => `<rect class=point x="${x(i) - 6}" y="10" width="12" height="145" fill="transparent" data-value="${v}" data-index="${i}"/>`).join("")}<g id="cursor" visibility="hidden" pointer-events="none"><path d="M0 12V154" stroke="#6883bf" stroke-dasharray="4 3"/><circle r="5" fill="#285dec" stroke="white" stroke-width="2"/></g></svg>`;
}
var lastTab;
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
<div class=feature><div class=panel><div class=row><h2>Demand forecast</h2><button class=lab onclick="showLab()"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/></svg>Forecast lab</button><select class=push aria-label=Product onchange="selection=+this.value;render()">${items.map((a) => `<option value=${a.id} ${selection === a.id ? "selected" : ""}>${a.name}</option>`).join("")}</select></div><div class=graph>${chart(t)}<output id=tip hidden></output></div><div class=row><small style="color:#285dec">━　Actual units</small><small style="color:#a65a0d">┄　Forecast</small><small class=push>${t.model} · MAE ${t.mae.toFixed(2)}</small></div></div>
<article class=dark><div class=row><small><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z"/></svg>ORDER PLAN</small><em class="push ${t.status}">${t.status}</em></div><div class=product><h2>${t.name}</h2><small>${t.supplier}</small></div><b>${t.quantity} <span>units to order</span></b><div class=meter><div style="width:${Math.min(100, (100 * t.stock) / Math.max(1, t.target))}%"></div><i style="left:${Math.min(100, (100 * t.reorder) / Math.max(1, t.target))}%"></i></div><div class="row labels"><span>${t.stock} on hand</span><span class=push>Target ${t.target}</span></div><p>${t.cover ?? "∞"} days of cover · ${t.lead} days lead time<br>Reorder at ${t.reorder} units including ${t.buffer} safety units.</p><button class=primary onclick="edit('Purchase',${t.id})">${t.quantity ? "Create order　·　" + money(t.quantity * t.cost) : "Custom order"}　↗</button></article></div>`;
  const query = $("query")?.value || "",
    status = $("status")?.value;
  $("controls").innerHTML =
    `<h2>${["Product inventory", "Order register", "Activity"][tab]}</h2><input class=push type=search placeholder="Search products" id=query aria-label="Search products" oninput="table()">${tab ? "" : '<select aria-label="Stock status" id=status onchange="table()"><option>All statuses</option><option>Reorder</option><option>Healthy</option><option>Inbound</option></select>'}`;
  if (lastTab === tab) {
    $("query").value = query;
    if ($("status") && status) $("status").value = status;
  }
  lastTab = tab;
  table();
  const plot = document.querySelector(".plot");
  if (plot) {
    plot.onpointermove = (e) => {
      const i = Number(e.target.dataset.index);
      if (!Number.isInteger(i)) return;
      const cursor = $("cursor"),
        value = Number(e.target.dataset.value),
        peak =
          Math.ceil(
            Math.max(1, ...t.history.slice(-42), ...t.forecast.slice(0, 14)) /
              5,
          ) * 5;
      cursor.setAttribute("visibility", "visible");
      cursor.setAttribute("transform", "translate(" + (40 + i * 12) + " 0)");
      cursor
        .querySelector("circle")
        .setAttribute("cy", 154 - (value / peak) * 135);
      $("tip").hidden = false;
      $("tip").style.left =
        Math.min(78, Math.max(22, (40 + i * 12) / 7.2)) + "%";
      $("tip").textContent =
        (i === 41
          ? "Today"
          : i < 41
            ? 41 - i + "d ago"
            : "Forecast +" + (i - 41) + "d") +
        " · " +
        value +
        " units";
    };
    plot.onpointerleave = () => {
      $("tip").hidden = true;
      $("cursor").setAttribute("visibility", "hidden");
    };
  }
}
const products = [
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12v6"/><path d="M4.077 10.615A1 1 0 0 0 5 12h14a1 1 0 0 0 .923-1.385l-3.077-7.384A2 2 0 0 0 15 2H9a2 2 0 0 0-1.846 1.23Z"/><path d="M8 20a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M8 10h8"/><path d="M8 18h8"/><path d="M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 6h.01"/><circle cx="12" cy="14" r="4"/><path d="M12 14h.01"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"/><path d="M20.054 15.987H3.946"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"/><path d="M15 8V2"/><path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z"/><path d="M9 8V2"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="7" r="1"/><circle cx="4" cy="20" r="1"/><path d="M4.7 19.3 19 5"/><path d="m21 3-3 1 2 2Z"/><path d="M9.26 7.68 5 12l2 5"/><path d="m10 14 5 2 3.5-3.5"/><path d="m18 12 1-1 1 1-1 1Z"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 14v-4"/><rect x="2" y="6" width="16" height="12" rx="2"/></svg>',
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 19a1 1 0 0 1-1-1v-2a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2a1 1 0 0 1-1 1z"/><path d="M17 21v-2"/><path d="M19 14V6.5a1 1 0 0 0-7 0v11a1 1 0 0 1-7 0V10"/><path d="M21 21v-2"/><path d="M3 5V3"/><path d="M4 10a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2a2 2 0 0 1-2 2z"/><path d="M7 5V3"/></svg>',
];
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
            `<button onclick="selection=${a.id};render();window.scrollTo(0,0)"><span class=sku>${products[a.id - 1]}</span>${a.name}</button>`,
            a.supplier,
            a.stock,
            a.incoming,
            a.cover ?? "∞",
            `<em class=${a.status}>${a.status}</em>`,
            btn("Issue", a.id) + " " + btn("Return", a.id),
          ],
  );
  $("tableBox").innerHTML =
    `<table><thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((row, i) => `<tr class="${!tab && source[i].id === selection ? "selected" : ""}">${row.map((v, i) => "<td data-label='" + headers[i] + "'>" + v + "</td>").join("")}</tr>`).join("")}</tbody></table>${rows.length ? "" : "<p>No records to display.</p>"}`;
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
