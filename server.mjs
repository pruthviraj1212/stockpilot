import http from "node:http";
import { readFileSync } from "node:fs";
import { access } from "./access.mjs";
import { openStore } from "./store.mjs";
const roleFor = access(process.env);
const store = openStore(process.env.DB || "inventory.db");
const assets = new Map(
  ["index.html", "app.js", "style.css", "inter.woff2"].map((file, i) => [
    i ? "/static/" + file : "/",
    [
      readFileSync(new URL("./static/" + file, import.meta.url)),
      ["text/html; charset=utf-8", "text/javascript", "text/css", "font/woff2"][
        i
      ],
    ],
  ]),
);
const server = http.createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'",
  );
  function send(status, body) {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  }
  if (req.url === "/healthz") return send(200, { ok: true });
  const role = roleFor(req.headers.authorization);
  if (!role) {
    res.setHeader("WWW-Authenticate", 'Basic realm="StockPilot"');
    return send(401, { error: "Sign in required" });
  }
  if (assets.has(req.url) && req.method === "GET") {
    const [body, type] = assets.get(req.url);
    res.writeHead(200, { "Content-Type": type });
    return res.end(body);
  }
  if (req.url !== "/api") return send(404, { error: "Not found" });
  try {
    if (req.method === "POST") {
      if (role === "viewer") return send(403, { error: "Read-only account" });
      if (
        req.headers["content-type"] !== "application/json" ||
        req.headers["sec-fetch-site"] === "cross-site"
      )
        return send(415, { error: "Use same-origin JSON" });
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 8192)
          return send(413, { error: "Payload too large" });
      }
      const data = JSON.parse(body);
      if (!data?.key || !Number.isSafeInteger(data.version))
        return send(400, { error: "Request key and version required" });
      store.apply(data);
    } else if (req.method !== "GET")
      return send(405, { error: "Unsupported method" });
    send(200, { ...store.snapshot(), role });
  } catch (e) {
    if (e.code?.startsWith("ERR_SQLITE")) {
      console.error(e);
      return send(500, { error: "Database failure" });
    }
    send(
      e.message.includes("changed") || e.message.includes("conflict")
        ? 409
        : 400,
      { error: e instanceof SyntaxError ? "Invalid JSON" : e.message },
    );
  }
});
server.listen(
  Number(process.env.PORT || 8102),
  process.env.APP_ENV === "production" ? "0.0.0.0" : "127.0.0.1",
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.close(() => store.close()));
