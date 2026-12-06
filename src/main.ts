// Entry point: keeps the app state and connects the page, the API and the helpers.
import {
  Vehicle, ViewState, VehicleFilters, SortOption, ApiResponse, BrandFilter, StatusFilter,
} from "./types.js";
import { getVehicles, createVehicle, updateVehicle, patchVehicle, deleteVehicle } from "./api.js";
import { isBrand, isVehicleStatus, isSortOption } from "./guards.js";
import {
  filterVehicles, sortVehicles, calculateTotals, parseOptionalNumber, vehicleName,
} from "./vehicleUtils.js";
import { getEl } from "./dom.js";
import {
  fillDropdowns, showMessage, clearMessage, renderTotals, renderState, openDetails, closeDetails,
  openForm, closeForm, showFormErrors, setSaving, readForm, PLACEHOLDER_IMAGE,
} from "./views.js";

// ---------- App state ----------
let viewState: ViewState = { kind: "loading" };
let editingId: number | null = null; // id of the vehicle in the form (null = adding)
let detailsId: number | null = null; // id of the vehicle in the details pop-up

// ---------- Reading the filters from the page ----------

function readFilters(): VehicleFilters {
  const brandValue = getEl("brandFilter", HTMLSelectElement).value;
  const statusValue = getEl("statusFilter", HTMLSelectElement).value;

  const brand: BrandFilter = isBrand(brandValue) ? brandValue : "All";
  const status: StatusFilter = isVehicleStatus(statusValue) ? statusValue : "All";

  return {
    search: getEl("searchInput", HTMLInputElement).value,
    brand: brand,
    status: status,
    minPrice: parseOptionalNumber(getEl("minPrice", HTMLInputElement).value),
    maxPrice: parseOptionalNumber(getEl("maxPrice", HTMLInputElement).value),
  };
}

function readSortOption(): SortOption {
  const value = getEl("sortSelect", HTMLSelectElement).value;
  return isSortOption(value) ? value : "year-desc";
}

// ---------- Drawing the page ----------

function refresh(): void {
  // Only the "ready" state has vehicles
  if (viewState.kind !== "ready") {
    renderState(viewState, []);
    return;
  }

  const filtered = filterVehicles(viewState.vehicles, readFilters());
  renderState(viewState, sortVehicles(filtered, readSortOption()));
  renderTotals(calculateTotals(viewState.vehicles));

  // If the details pop-up is open, update it too (for example after a status change)
  const detailsVehicle = viewState.vehicles.find((v) => v.id === detailsId);
  if (detailsVehicle !== undefined) {
    openDetails(detailsVehicle);
  }
}

// Replace the list of vehicles and redraw
function setVehicles(vehicles: Vehicle[]): void {
  viewState = { kind: "ready", vehicles: vehicles };
  refresh();
}

// The current vehicles (empty list if we are still loading)
function currentVehicles(): Vehicle[] {
  return viewState.kind === "ready" ? viewState.vehicles : [];
}

// ---------- Talking to the API ----------

// Generic helper: if the request worked run onSuccess, otherwise show the error.
// "onSuccess" is a callback that receives the data (type T).
function handleResult<T>(result: ApiResponse<T>, onSuccess: (data: T) => void, errorText: string): void {
  if (result.success) {
    onSuccess(result.data);
  } else {
    showMessage(`${errorText}: ${result.error}`, "danger");
  }
}

async function loadVehicles(): Promise<void> {
  viewState = { kind: "loading" };
  refresh();

  const result = await getVehicles();
  if (result.success) {
    setVehicles(result.data);
  } else {
    viewState = { kind: "error", message: "Could not load vehicles: " + result.error };
    refresh();
  }
}

// Add or edit a vehicle
async function handleFormSubmit(event: Event): Promise<void> {
  event.preventDefault();
  clearMessage();

  const form = readForm();
  if (!form.ok) {
    showFormErrors(form.errors); // here TypeScript knows "errors" exists
    return;
  }

  setSaving(true);
  const id = editingId;
  const result = id === null ? await createVehicle(form.value) : await updateVehicle(id, form.value);
  setSaving(false);

  if (!result.success) {
    showFormErrors([result.error]);
    return;
  }

  const saved = result.data;
  if (id === null) {
    setVehicles([...currentVehicles(), saved]);
    showMessage(`${vehicleName(saved)} was added.`, "success");
  } else {
    setVehicles(currentVehicles().map((v) => (v.id === id ? saved : v)));
    showMessage(`${vehicleName(saved)} was updated.`, "success");
  }
  closeForm();
}

// Change only the status of a vehicle
async function changeStatus(id: number, status: Vehicle["status"]): Promise<void> {
  const result = await patchVehicle(id, { status: status });

  handleResult(
    result,
    (updated) => setVehicles(currentVehicles().map((v) => (v.id === id ? updated : v))),
    "Could not change the status"
  );
}

async function removeVehicle(vehicle: Vehicle): Promise<void> {
  if (!confirm(`Delete ${vehicleName(vehicle)}?`)) return;

  const result = await deleteVehicle(vehicle.id);

  handleResult(
    result,
    () => {
      setVehicles(currentVehicles().filter((v) => v.id !== vehicle.id));
      showMessage(`${vehicleName(vehicle)} was deleted.`, "success");
    },
    "Could not delete the vehicle"
  );
}

// ---------- Events ----------

// Clicks on the vehicle cards (Details / Edit / Delete) and the "Try again" button
async function handlePageClick(event: Event): Promise<void> {
  if (!(event.target instanceof HTMLElement)) return;

  const button = event.target.closest<HTMLButtonElement>("button[data-action]");
  if (button === null) return;

  if (button.dataset.action === "retry") {
    await loadVehicles();
    return;
  }

  const vehicle = currentVehicles().find((v) => v.id === Number(button.dataset.id));
  if (vehicle === undefined) return;

  clearMessage();

  switch (button.dataset.action) {
    case "view":
      detailsId = vehicle.id;
      openDetails(vehicle);
      break;
    case "edit":
      editingId = vehicle.id;
      openForm(vehicle);
      break;
    case "delete":
      await removeVehicle(vehicle);
      break;
  }
}

// Clicks inside the details pop-up (status buttons and Close)
async function handleDetailsClick(event: Event): Promise<void> {
  if (!(event.target instanceof HTMLElement)) return;

  const button = event.target.closest<HTMLButtonElement>("button");
  if (button === null) return;

  if (button.dataset.action === "close") {
    closeDetails();
    return;
  }

  const status = button.dataset.status;
  if (status !== undefined && isVehicleStatus(status) && detailsId !== null) {
    clearMessage();
    await changeStatus(detailsId, status);
  }
}

// If an image can not be loaded, show the placeholder instead
function handleImageError(event: Event): void {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.src !== PLACEHOLDER_IMAGE) {
    image.src = PLACEHOLDER_IMAGE;
  }
}

function resetFilters(): void {
  getEl("searchInput", HTMLInputElement).value = "";
  getEl("brandFilter", HTMLSelectElement).value = "All";
  getEl("statusFilter", HTMLSelectElement).value = "All";
  getEl("minPrice", HTMLInputElement).value = "";
  getEl("maxPrice", HTMLInputElement).value = "";
  getEl("sortSelect", HTMLSelectElement).value = "year-desc";
  refresh();
}

function init(): void {
  fillDropdowns();

  // Buttons
  getEl("addButton", HTMLButtonElement).addEventListener("click", () => {
    editingId = null;
    openForm(null);
  });
  getEl("cancelButton", HTMLButtonElement).addEventListener("click", closeForm);
  getEl("resetButton", HTMLButtonElement).addEventListener("click", resetFilters);

  // Form
  getEl("vehicleForm", HTMLFormElement).addEventListener("submit", handleFormSubmit);

  // Page clicks
  getEl("vehicleGrid", HTMLDivElement).addEventListener("click", handlePageClick);
  getEl("stateArea", HTMLDivElement).addEventListener("click", handlePageClick);
  getEl("detailsContent", HTMLDivElement).addEventListener("click", handleDetailsClick);

  // The "error" event of images does not bubble, so we listen in the capture phase
  document.addEventListener("error", handleImageError, true);

  // When the details pop-up closes, forget which vehicle it showed
  getEl("detailsDialog", HTMLDialogElement).addEventListener("close", () => {
    detailsId = null;
  });

  // Filters and sorting: redraw when something changes
  for (const id of ["searchInput", "minPrice", "maxPrice"]) {
    getEl(id, HTMLInputElement).addEventListener("input", refresh);
  }
  for (const id of ["brandFilter", "statusFilter", "sortSelect"]) {
    getEl(id, HTMLSelectElement).addEventListener("change", refresh);
  }

  loadVehicles();
}

init();
