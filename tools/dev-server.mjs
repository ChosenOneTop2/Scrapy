import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleRequest } from "../lib/router.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const PORT = Number.parseInt(process.env.PORT || "8787", 10);

process.env.SCRAPY_DATA_FILE = process.env.SCRAPY_DATA_FILE || path.join(ROOT, ".data", "dev-store.json");
process.env.SCRAPY_SECRET = process.env.SCRAPY_SECRET || "scrapy-local-development-secret";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8"
};

function sendStatic(res, status, headers, body) {
  res.writeHead(status, headers);
  res.end(body);
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) {
      throw new Error("Request body too large");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function handleApi(req, res, url) {
  let bodyText;
  try {
    const buffer = await readBody(req);
    bodyText = buffer.length ? buffer.toString("utf8") : undefined;
  } catch (error) {
    sendStatic(res, 413, { "Content-Type": MIME[".json"] }, JSON.stringify({ error: "The request body is too large." }));
    return;
  }
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) headers.set(key, value.join(", "));
    else headers.set(key, value);
  }
  const method = (req.method || "GET").toUpperCase();
  const request = new Request(url.toString(), {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : bodyText
  });
  try {
    const response = await handleRequest(request, {});
    const output = Buffer.from(await response.arrayBuffer());
    const responseHeaders = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });
    sendStatic(res, response.status, responseHeaders, method === "HEAD" ? undefined : output);
  } catch (error) {
    sendStatic(
      res,
      500,
      { "Content-Type": MIME[".json"], "Cache-Control": "no-store" },
      JSON.stringify({ error: "Something went wrong on our side. Try again." })
    );
  }
}

async function handleStatic(req, res, url) {
  const method = (req.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD") {
    sendStatic(res, 405, { "Content-Type": "text/plain; charset=utf-8" }, "Method not allowed");
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (error) {
    pathname = "/";
  }
  if (pathname === "/") pathname = "/index.html";
  const relative = path.normalize(pathname).replace(/^([/\\])+/, "");
  const filePath = path.resolve(PUBLIC_DIR, relative);
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    sendStatic(res, 403, { "Content-Type": "text/plain; charset=utf-8" }, "Forbidden");
    return;
  }
  let data;
  let status = 200;
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) throw Object.assign(new Error("Not a file"), { code: "ENOENT" });
    data = await fs.readFile(filePath);
  } catch (error) {
    status = 404;
    try {
      data = await fs.readFile(path.join(PUBLIC_DIR, "404.html"));
    } catch (readError) {
      data = Buffer.from("Not found");
    }
  }
  const ext = path.extname(status === 404 ? "404.html" : filePath).toLowerCase();
  const type = status === 404 ? MIME[".html"] : MIME[ext] || "application/octet-stream";
  const cache = ext === ".woff2" || ext === ".png" || ext === ".jpg" || ext === ".svg" || ext === ".webp"
    ? "public, max-age=3600"
    : "no-cache";
  sendStatic(
    res,
    status,
    { "Content-Type": type, "Content-Length": data.length, "Cache-Control": cache },
    method === "HEAD" ? undefined : data
  );
}

const server = http.createServer(async (req, res) => {
  const host = req.headers.host || "localhost:" + PORT;
  const url = new URL(req.url || "/", "http://" + host);
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
    await handleApi(req, res, url);
    return;
  }
  await handleStatic(req, res, url);
});

server.listen(PORT, () => {
  console.log("Scrapy running at http://localhost:" + PORT);
});
