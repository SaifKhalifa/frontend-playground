// A very simple backend: CRUD for vehicles. Data is saved in db.json.
// It also serves the frontend files (index.html, css/, dist/).
// Every API answer has the same shape:
//   success: { success: true,  data: ... }
//   failure: { success: false, error: "message" }
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const ROOT = path.join(__dirname, "..");
const DB_FILE = path.join(__dirname, "db.json");

// Allowed values
const BRANDS = ["Chery", "OMODA", "JAECOO"];
const STATUSES = ["Available", "Reserved", "Sold"];
const TRANSMISSIONS = ["Automatic", "Manual"];
const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric"];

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

// Very basic check of a vehicle. Returns an error text or "" when it is fine.
function checkVehicle(v) {
  if (!BRANDS.includes(v.brand)) return "Invalid brand";
  if (!v.model || typeof v.model !== "string") return "Model is required";
  if (typeof v.year !== "number" || v.year < 1990 || v.year > 2100) return "Invalid year";
  if (typeof v.price !== "number" || v.price <= 0) return "Price must be more than 0";
  if (!STATUSES.includes(v.status)) return "Invalid status";
  if (!v.specs || !v.specs.color) return "Color is required";
  if (!TRANSMISSIONS.includes(v.specs.transmission)) return "Invalid transmission";
  if (!FUEL_TYPES.includes(v.specs.fuelType)) return "Invalid fuel type";
  return "";
}

// Handle /api/vehicles and /api/vehicles/:id
async function handleApi(req, res, urlPath) {
  const parts = urlPath.split("/").filter(Boolean); // ["api", "vehicles", "3"]
  const id = parts[2] ? Number(parts[2]) : null;
  const db = readDb();

  // GET /api/vehicles
  if (req.method === "GET" && id === null) {
    return sendData(res, 200, db.vehicles);
  }

  // POST /api/vehicles
  if (req.method === "POST" && id === null) {
    const body = await readBody(req);
    const problem = checkVehicle(body);
    if (problem) return sendError(res, 400, problem);

    const newVehicle = { ...body, id: db.nextId };
    db.nextId += 1;
    db.vehicles.push(newVehicle);
    writeDb(db);
    return sendData(res, 201, newVehicle);
  }

  // The next routes need an existing vehicle
  const index = db.vehicles.findIndex((item) => item.id === id);
  if (id === null || index === -1) {
    return sendError(res, 404, "Vehicle not found");
  }

  // GET /api/vehicles/:id
  if (req.method === "GET") {
    return sendData(res, 200, db.vehicles[index]);
  }

  // PUT (replace everything) or PATCH (change only some fields)
  if (req.method === "PUT" || req.method === "PATCH") {
    const body = await readBody(req);
    const updated =
      req.method === "PUT"
        ? { ...body, id: id }
        : { ...db.vehicles[index], ...body, id: id };

    const problem = checkVehicle(updated);
    if (problem) return sendError(res, 400, problem);

    db.vehicles[index] = updated;
    writeDb(db);
    return sendData(res, 200, updated);
  }

  // DELETE /api/vehicles/:id
  if (req.method === "DELETE") {
    db.vehicles.splice(index, 1);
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
    if (urlPath.startsWith("/api/vehicles")) {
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
