// A very simple backend: CRUD for candidates + a status update endpoint.
// Data is saved in db.json. It also serves the frontend files (index.html, css/, dist/).
// Every API answer has the same shape:
//   success: { success: true,  data: ... }
//   failure: { success: false, error: "message" }
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT = path.join(__dirname, "..");
const DB_FILE = path.join(__dirname, "db.json");
const STATUSES = ["Submitted", "UnderReview", "Interview", "Accepted", "Rejected"];

// Read and write the "database" file
function readDb() {
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// Send a JSON response
function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}
function sendData(res, status, data) {
  sendJson(res, status, { success: true, data: data });
}
function sendError(res, status, message) {
  sendJson(res, status, { success: false, error: message });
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

// Very basic check of a candidate. Returns an error text or "" when it is fine.
function checkCandidate(body) {
  if (!body.fullName || !body.email || !body.phone || !body.position || !body.appliedDate) {
    return "fullName, email, phone, position and appliedDate are required";
  }
  if (!STATUSES.includes(body.status)) {
    return "Invalid status";
  }
  return "";
}

// Handle /api/candidates, /api/candidates/:id and /api/candidates/:id/status
async function handleApi(req, res, urlPath) {
  const parts = urlPath.split("/").filter(Boolean); // ["api", "candidates", "3", "status"]
  const id = parts[2] ? Number(parts[2]) : null;
  const isStatusUrl = parts[3] === "status";
  const db = readDb();

  // GET /api/candidates
  if (req.method === "GET" && id === null) {
    return sendData(res, 200, db.candidates);
  }

  // POST /api/candidates
  if (req.method === "POST" && id === null) {
    const body = await readBody(req);
    const problem = checkCandidate(body);
    if (problem) return sendError(res, 400, problem);

    const newCandidate = { ...body, id: db.nextId };
    db.nextId += 1;
    db.candidates.push(newCandidate);
    writeDb(db);
    return sendData(res, 201, newCandidate);
  }

  // The next routes need an existing candidate
  const index = db.candidates.findIndex((item) => item.id === id);
  if (id === null || index === -1) {
    return sendError(res, 404, "Candidate not found");
  }

  // PATCH /api/candidates/:id/status  (only changes the status)
  if (req.method === "PATCH" && isStatusUrl) {
    const body = await readBody(req);
    if (!STATUSES.includes(body.status)) return sendError(res, 400, "Invalid status");

    db.candidates[index].status = body.status;
    writeDb(db);
    return sendData(res, 200, db.candidates[index]);
  }

  // GET /api/candidates/:id
  if (req.method === "GET") {
    return sendData(res, 200, db.candidates[index]);
  }

  // PUT /api/candidates/:id
  if (req.method === "PUT") {
    const body = await readBody(req);
    const problem = checkCandidate(body);
    if (problem) return sendError(res, 400, problem);

    db.candidates[index] = { ...body, id: id };
    writeDb(db);
    return sendData(res, 200, db.candidates[index]);
  }

  // DELETE /api/candidates/:id
  if (req.method === "DELETE") {
    db.candidates.splice(index, 1);
    writeDb(db);
    return sendData(res, 200, null);
  }

  sendError(res, 405, "Method not allowed");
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
    if (urlPath.startsWith("/api/candidates")) {
      await handleApi(req, res, urlPath);
    } else {
      serveFile(res, urlPath);
    }
  } catch (error) {
    sendError(res, 400, "Bad request");
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
