import http from "node:http";
import { readFileSync } from "node:fs";
import { openStore } from "./store.mjs";
const store = openStore(process.env.DB || "inventory.db");
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (req.url === "/" && req.method === "GET") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.end(readFileSync(new URL("index.html", import.meta.url)));
    }
    res.setHeader("Content-Type", "application/json");
    if (req.url !== "/api") {
      res.writeHead(404);
      return res.end("{}");
    }
    try {
      if (
        req.method === "POST" &&
        req.headers["content-type"] === "application/json"
      ) {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 2048) throw Error("Request too large");
        }
        store.apply(JSON.parse(body));
      } else if (req.method !== "GET") throw Error("Unsupported request");
      res.end(JSON.stringify(store.snapshot()));
    } catch (error) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: error.message }));
    }
  })
  .listen(Number(process.env.PORT || 8102), "127.0.0.1");
