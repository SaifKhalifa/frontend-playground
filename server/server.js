// A very simple backend: basic CRUD for supplies, data is saved in db.json.
// It also serves the frontend files (index.html, css/, dist/).
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT = path.join(__dirname, "..");
const DB_FILE = path.join(__dirname, "db.json");

// Read and write the "database" file
function readDb() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// Send a JSON response
function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// Read the JSON body of a request
function readBody(req) {
  return new Promise((resolve, reject) => {
    let text = "";
    req.on("data", (chunk) => (text += chunk));
    req.on("end", () => {
      try {
        resolve(text ? JSON.parse(text) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

// Handle /api/supplies and /api/supplies/:id
async function handleApi(req, res, urlPath) {
  const parts = urlPath.split("/").filter(Boolean); // ["api", "supplies", "3"]
  const id = parts[2] ? Number(parts[2]) : null;
  const db = readDb();

  // GET /api/supplies
  if (req.method === "GET" && id === null) {
    return sendJson(res, 200, db.supplies);
  }

  // POST /api/supplies
  if (req.method === "POST" && id === null) {
    const body = await readBody(req);
    const newSupply = { ...body, id: db.nextId };
    db.nextId += 1;
    db.supplies.push(newSupply);
    writeDb(db);
    return sendJson(res, 201, newSupply);
  }

  // The next routes need an existing item
  const index = db.supplies.findIndex((item) => item.id === id);
  if (id === null || index === -1) {
    return sendJson(res, 404, { error: "Supply not found" });
  }

  // GET /api/supplies/:id
  if (req.method === "GET") {
    return sendJson(res, 200, db.supplies[index]);
  }

  // PUT /api/supplies/:id
  if (req.method === "PUT") {
    const body = await readBody(req);
    db.supplies[index] = { ...body, id: id };
    writeDb(db);
    return sendJson(res, 200, db.supplies[index]);
  }

  // DELETE /api/supplies/:id
  if (req.method === "DELETE") {
    db.supplies.splice(index, 1);
    writeDb(db);
    return sendJson(res, 200, {});
  }

  sendJson(res, 405, { error: "Method not allowed" });
}

// Serve the frontend files
const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
};

function serveFile(res, urlPath) {
  if (urlPath === "/") urlPath = "/index.html";

  // Only these places are public
  const allowed = urlPath === "/index.html" || urlPath.startsWith("/css/") || urlPath.startsWith("/dist/");
  const filePath = path.join(ROOT, urlPath);
  if (!allowed || !filePath.startsWith(ROOT) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    return res.end("Not found");
  }

  const type = MIME_TYPES[path.extname(filePath)] || "text/plain";
  res.writeHead(200, { "Content-Type": type });
  res.end(fs.readFileSync(filePath));
}

const server = http.createServer(async (req, res) => {
  const urlPath = new URL(req.url, "http://localhost").pathname;
  try {
    if (urlPath.startsWith("/api/supplies")) {
      await handleApi(req, res, urlPath);
    } else {
      serveFile(res, urlPath);
    }
  } catch (error) {
    sendJson(res, 400, { error: "Bad request" });
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
