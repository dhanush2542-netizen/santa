// Local dev server: serves public/ and runs the same API handlers Vercel uses.
// Usage: npm start   (PORT env var optional, default 3000)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { participantsHandler, revealHandler, problems } = require("./lib/santa");

if (problems.length) {
  console.error("⚠️  Please fix participants.json:\n - " + problems.join("\n - "));
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
};

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = path.normalize(path.join(PUBLIC, urlPath === "/" ? "index.html" : urlPath));
  if (!file.startsWith(PUBLIC + path.sep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}

http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  if (pathname === "/api/participants") return participantsHandler(req, res);
  if (pathname === "/api/reveal") return revealHandler(req, res);
  if (req.method === "GET") return serveStatic(req, res);
  res.writeHead(405);
  res.end("Method not allowed");
}).listen(PORT, () => {
  console.log(`🎄 Secret Santa running at http://localhost:${PORT}`);
});
