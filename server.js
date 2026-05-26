const http = require("http");
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const port = Number(process.env.PORT || 8080);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml; charset=utf-8",
  ".webp": "image/webp",
};

function send(res, code, body, contentType) {
  res.writeHead(code, { "Content-Type": contentType || "text/plain; charset=utf-8" });
  res.end(body);
}

function safeJoin(baseDir, reqPath) {
  const normalized = reqPath.replace(/^\/+/, "");
  const fp = path.join(baseDir, normalized);
  const rel = path.relative(baseDir, fp);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return fp;
}

const server = http.createServer((req, res) => {
  try {
    let urlPath = (req.url || "/").split("?")[0];
    if (urlPath === "/" || urlPath === "") urlPath = "/index.html";

    const fp = safeJoin(root, urlPath);
    if (!fp) return send(res, 403, "Forbidden");

    fs.stat(fp, (err, st) => {
      if (err || !st.isFile()) return send(res, 404, "Not found");

      const ext = path.extname(fp).toLowerCase();
      const contentType = mime[ext] || "application/octet-stream";
      fs.readFile(fp, (readErr, data) => {
        if (readErr) return send(res, 500, "Read error");
        res.writeHead(200, { "Content-Type": contentType });
        res.end(data);
      });
    });
  } catch (e) {
    send(res, 500, "Server error");
  }
});

server.listen(port, "127.0.0.1", () => {
  // eslint-disable-next-line no-console
  console.log(`Open: http://localhost:${port}`);
});

