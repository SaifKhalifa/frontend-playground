// Everything that draws on the page (renders HTML) or reads the form.
import {
  Vehicle, VehicleInput, ViewState, Totals, FormResult,
  BRANDS, VEHICLE_STATUSES, TRANSMISSIONS, FUEL_TYPES, SORT_OPTIONS,
} from "./types.js";
import { isBrand, isVehicleStatus, isTransmission, isFuelType, assertNever } from "./guards.js";
import { escapeHtml, formatPrice, statusColor, vehicleName } from "./vehicleUtils.js";
import { getEl } from "./dom.js";

// A grey picture shown when a vehicle has no image (or the image fails to load)
export const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="220">' +
      '<rect width="100%" height="100%" fill="#dee2e6"/>' +
      '<text x="50%" y="50%" fill="#6c757d" font-family="Arial" font-size="20" ' +
      'text-anchor="middle" dominant-baseline="middle">No image</text></svg>'
  );

// ---------- Dropdowns (filled once when the app starts) ----------

// Turn a list of values into <option> tags
function optionsHtml(values: readonly string[]): string {
  return values.map((v) => `<option value="${v}">${v}</option>`).join("");
}

export function fillDropdowns(): void {
  getEl("brandFilter", HTMLSelectElement).innerHTML =
    `<option value="All">All brands</option>` + optionsHtml(BRANDS);
  getEl("statusFilter", HTMLSelectElement).innerHTML =
    `<option value="All">All statuses</option>` + optionsHtml(VEHICLE_STATUSES);

  // Sort dropdown: the value is the key, the text is the label
  getEl("sortSelect", HTMLSelectElement).innerHTML = Object.entries(SORT_OPTIONS)
    .map(([key, setting]) => `<option value="${key}">${setting.label}</option>`)
    .join("");

  // Dropdowns inside the form
  getEl("brandInput", HTMLSelectElement).innerHTML = optionsHtml(BRANDS);
  getEl("statusInput", HTMLSelectElement).innerHTML = optionsHtml(VEHICLE_STATUSES);
  getEl("transmissionInput", HTMLSelectElement).innerHTML = optionsHtml(TRANSMISSIONS);
  getEl("fuelInput", HTMLSelectElement).innerHTML = optionsHtml(FUEL_TYPES);
}

// ---------- Messages ----------

export function showMessage(text: string, type: "success" | "danger"): void {
  getEl("message", HTMLDivElement).innerHTML =
    `<div class="alert alert-${type} py-2">${escapeHtml(text)}</div>`;
}

export function clearMessage(): void {
  getEl("message", HTMLDivElement).innerHTML = "";
}

// ---------- Dashboard ----------

export function renderTotals(totals: Totals): void {
  const cards: { label: string; value: number; color: string }[] = [
    { label: "Total", value: totals.total, color: "dark" },
    { label: "Available", value: totals.Available, color: statusColor("Available") },
    { label: "Reserved", value: totals.Reserved, color: statusColor("Reserved") },
    { label: "Sold", value: totals.Sold, color: statusColor("Sold") },
  ];

  getEl("totals", HTMLDivElement).innerHTML = cards
    .map(
      (card) => `
        <div class="col-6 col-md-3">
          <div class="card summary-card">
            <div class="number text-${card.color}">${card.value}</div>
            <div class="text-muted">${card.label}</div>
          </div>
        </div>`
    )
    .join("");
}

// ---------- Loading / error / list ----------

// Draws the page for the current state. "shown" = the vehicles after filtering/sorting.
export function renderState(state: ViewState, shown: Vehicle[]): void {
  const stateArea = getEl("stateArea", HTMLDivElement);
  const grid = getEl("vehicleGrid", HTMLDivElement);

  // switch on "kind": TypeScript knows which fields exist in each case
  switch (state.kind) {
    case "loading":
      stateArea.innerHTML = `
        <div class="text-center p-5">
          <div class="spinner-border text-primary" role="status"></div>
          <div class="text-muted mt-2">Loading vehicles...</div>
        </div>`;
      grid.innerHTML = "";
      break;

    case "error":
      stateArea.innerHTML = `
        <div class="alert alert-danger d-flex justify-content-between align-items-center">
          <span>${escapeHtml(state.message)}</span>
          <button class="btn btn-sm btn-outline-danger" data-action="retry">Try again</button>
        </div>`;
      grid.innerHTML = "";
      break;

    case "ready":
      stateArea.innerHTML =
        shown.length === 0 ? `<div class="text-center text-muted p-5">No vehicles found.</div>` : "";
      grid.innerHTML = shown.map(vehicleCardHtml).join("");
      break;

    default:
      assertNever(state); // makes sure we handled every kind
  }
}

function vehicleCardHtml(vehicle: Vehicle): string {
  const name = escapeHtml(vehicleName(vehicle));
  const image = vehicle.imageUrl ? escapeHtml(vehicle.imageUrl) : PLACEHOLDER_IMAGE;

  return `
    <div class="col-sm-6 col-xl-4">
      <div class="card h-100">
        <img src="${image}" class="card-img-top vehicle-img" alt="${name}" />
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start">
            <h5 class="card-title mb-1">${escapeHtml(vehicle.brand)} ${escapeHtml(vehicle.model)}</h5>
            <span class="badge bg-${statusColor(vehicle.status)}">${vehicle.status}</span>
          </div>
          <div class="text-muted small">
            ${vehicle.year} &bull; ${vehicle.specs.transmission} &bull; ${vehicle.specs.fuelType} &bull; ${escapeHtml(vehicle.specs.color)}
          </div>
          <div class="fs-5 fw-bold mt-2">${formatPrice(vehicle.price)}</div>
        </div>
        <div class="card-footer bg-white">
          <button class="btn btn-sm btn-outline-secondary" data-action="view" data-id="${vehicle.id}">Details</button>
          <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${vehicle.id}">Edit</button>
          <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${vehicle.id}">Delete</button>
        </div>
      </div>
    </div>`;
}

// ---------- Details pop-up ----------

export function openDetails(vehicle: Vehicle): void {
  // One button for each status; the current status is filled
  const statusButtons = VEHICLE_STATUSES.map((status) => {
    const style = status === vehicle.status ? "btn-" : "btn-outline-";
    return `<button class="btn btn-sm ${style}${statusColor(status)} me-1" data-status="${status}">${status}</button>`;
  }).join("");

  const image = vehicle.imageUrl ? escapeHtml(vehicle.imageUrl) : PLACEHOLDER_IMAGE;

  getEl("detailsContent", HTMLDivElement).innerHTML = `
    <img src="${image}" class="dialog-img" alt="${escapeHtml(vehicleName(vehicle))}" />
    <div class="dialog-body">
      <h4 class="mb-0">${escapeHtml(vehicle.brand)} ${escapeHtml(vehicle.model)}</h4>
      <div class="text-muted mb-2">${vehicle.year}</div>
      <div class="fs-4 fw-bold mb-3">${formatPrice(vehicle.price)}</div>
      <table class="table table-sm">
        <tr><th>Color</th><td>${escapeHtml(vehicle.specs.color)}</td></tr>
        <tr><th>Transmission</th><td>${vehicle.specs.transmission}</td></tr>
        <tr><th>Fuel type</th><td>${vehicle.specs.fuelType}</td></tr>
        <tr><th>Status</th><td><span class="badge bg-${statusColor(vehicle.status)}">${vehicle.status}</span></td></tr>
      </table>
      <div class="small text-muted mb-1">Change status:</div>
      <div class="mb-3">${statusButtons}</div>
      <div class="text-end">
        <button class="btn btn-secondary" data-action="close">Close</button>
      </div>
    </div>`;

  const dialog = getEl("detailsDialog", HTMLDialogElement);
  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeDetails(): void {
  getEl("detailsDialog", HTMLDialogElement).close();
}

// ---------- Add / Edit form ----------

// Open the form. Pass a vehicle to edit it, or null to add a new one.
export function openForm(vehicle: Vehicle | null): void {
  const form = getEl("vehicleForm", HTMLFormElement);
  form.reset();
  showFormErrors([]);

  if (vehicle !== null) {
    getEl("modelInput", HTMLInputElement).value = vehicle.model;
    getEl("brandInput", HTMLSelectElement).value = vehicle.brand;
    getEl("yearInput", HTMLInputElement).value = String(vehicle.year);
    getEl("priceInput", HTMLInputElement).value = String(vehicle.price);
    getEl("colorInput", HTMLInputElement).value = vehicle.specs.color;
    getEl("statusInput", HTMLSelectElement).value = vehicle.status;
    getEl("transmissionInput", HTMLSelectElement).value = vehicle.specs.transmission;
    getEl("fuelInput", HTMLSelectElement).value = vehicle.specs.fuelType;
    getEl("imageInput", HTMLInputElement).value = vehicle.imageUrl ?? "";
  } else {
    getEl("yearInput", HTMLInputElement).value = String(new Date().getFullYear());
  }

  getEl("formTitle", HTMLHeadingElement).textContent = vehicle === null ? "Add Vehicle" : "Edit Vehicle";
  getEl("formDialog", HTMLDialogElement).showModal();
}

export function closeForm(): void {
  getEl("formDialog", HTMLDialogElement).close();
}

export function showFormErrors(errors: string[]): void {
  getEl("formErrors", HTMLDivElement).innerHTML = errors.map((e) => `<div>${escapeHtml(e)}</div>`).join("");
}

// Disable the save button while we wait for the server
export function setSaving(isSaving: boolean): void {
  const button = getEl("saveButton", HTMLButtonElement);
  button.disabled = isSaving;
  button.textContent = isSaving ? "Saving..." : "Save";
}

// Read and check the form values.
export function readForm(): FormResult {
  const brand = getEl("brandInput", HTMLSelectElement).value;
  const model = getEl("modelInput", HTMLInputElement).value.trim();
  const year = Number(getEl("yearInput", HTMLInputElement).value);
  const price = Number(getEl("priceInput", HTMLInputElement).value);
  const color = getEl("colorInput", HTMLInputElement).value.trim();
  const status = getEl("statusInput", HTMLSelectElement).value;
  const transmission = getEl("transmissionInput", HTMLSelectElement).value;
  const fuelType = getEl("fuelInput", HTMLSelectElement).value;
  const imageUrl = getEl("imageInput", HTMLInputElement).value.trim();

  // Collect all the problems so the user can fix them together
  const errors: string[] = [];
  const maxYear = new Date().getFullYear() + 1;

  if (model === "") errors.push("Model is required.");
  if (color === "") errors.push("Color is required.");
  if (!Number.isInteger(year) || year < 1990 || year > maxYear) {
    errors.push(`Year must be between 1990 and ${maxYear}.`);
  }
  if (Number.isNaN(price) || price <= 0) errors.push("Price must be more than 0.");

  // The type guards make TypeScript sure these are valid values
  if (!isBrand(brand) || !isVehicleStatus(status) || !isTransmission(transmission) || !isFuelType(fuelType)) {
    errors.push("Please choose valid options from the lists.");
    return { ok: false, errors: errors };
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors };
  }

  const value: VehicleInput = {
    brand: brand,
    model: model,
    year: year,
    price: price,
    specs: { color: color, transmission: transmission, fuelType: fuelType },
    status: status,
  };
  // Only add the image if the user wrote one
  if (imageUrl !== "") {
    value.imageUrl = imageUrl;
  }
  return { ok: true, value: value };
}
