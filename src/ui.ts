import { Supply, SupplyInput } from "./types.js";
import { isLowStock, countLowStock, escapeHtml, isCategory, isUnit } from "./helpers.js";

// find  element by id,. If it is missing the system stops with a clear error.
export function getEl<T extends HTMLElement>(id: string): T 
{
  const element = document.getElementById(id);

  if (element === null) 
  {
    throw new Error(`Element with id "${id}" was not found`);
  }

  return element as T;
}

// fill a <select> with options
export function fillSelect(select: HTMLSelectElement, values: string[]): void 
{
  select.innerHTML = values.map((v) => `<option value="${v}">${v}</option>`).join("");
}

// ---------- Messages ----------

export function showMessage(text: string, type: "success" | "danger"): void 
{
  getEl<HTMLDivElement>("message").innerHTML =
    `<div class="alert alert-${type} py-2">${escapeHtml(text)}</div>`;
}

export function clearMessage(): void 
{
  getEl<HTMLDivElement>("message").innerHTML = "";
}

export function setLoading(isLoading: boolean): void 
{
  getEl<HTMLDivElement>("loadingText").classList.toggle("d-none", !isLoading);
}

// ---------- Supplies list ----------

// Build the table rows for the supplies we want to show
export function renderSupplies(supplies: Supply[]): void 
{
  const body = getEl<HTMLTableSectionElement>("suppliesBody");

  body.innerHTML = supplies
    .map((supply) => 
      {
        const low = isLowStock(supply);
        const status = low
          ? '<span class="badge bg-danger">Low stock</span>'
          : '<span class="badge bg-success">OK</span>';

        return `
          <tr class="${low ? "table-warning" : ""}">
            <td>${escapeHtml(supply.name)}</td>
            <td>${supply.category}</td>
            <td class="text-center">
              <button class="btn btn-sm btn-outline-secondary qty-btn" data-action="decrease" data-id="${supply.id}">-</button>
              <span class="qty-number">${supply.stock.quantity}</span>
              <button class="btn btn-sm btn-outline-secondary qty-btn" data-action="increase" data-id="${supply.id}">+</button>
            </td>
            <td>${supply.unit}</td>
            <td>${supply.stock.minQuantity}</td>
            <td>${status}</td>
            <td class="text-end">
              <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${supply.id}">Edit</button>
              <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${supply.id}">Delete</button>
            </td>
          </tr>`;
    })
    .join("");

  // Show a text when there is nothing to display
  getEl<HTMLDivElement>("emptyText").classList.toggle("d-none", supplies.length > 0);
}

// Update the numbers in the header (uses ALL supplies, not the filtered ones)
export function renderCounts(allSupplies: Supply[]): void 
{
  getEl<HTMLElement>("totalCount").textContent = String(allSupplies.length);
  getEl<HTMLElement>("lowCount").textContent = String(countLowStock(allSupplies));
}

// ---------- Add / Edit form ----------

// Put an existing supply into the form so it can be edited
export function fillForm(supply: Supply): void 
{
  getEl<HTMLInputElement>("supplyId").value = String(supply.id);
  getEl<HTMLInputElement>("nameInput").value = supply.name;
  getEl<HTMLSelectElement>("categoryInput").value = supply.category;
  getEl<HTMLInputElement>("quantityInput").value = String(supply.stock.quantity);
  getEl<HTMLInputElement>("minInput").value = String(supply.stock.minQuantity);
  getEl<HTMLSelectElement>("unitInput").value = supply.unit;
  getEl<HTMLInputElement>("noteInput").value = supply.note ?? "";

  getEl<HTMLDivElement>("formTitle").textContent = "Edit Item";
  getEl<HTMLButtonElement>("saveButton").textContent = "Save Changes";
  getEl<HTMLButtonElement>("cancelButton").classList.remove("d-none");
}

// Go back to "Add" mode with an empty form
export function resetForm(): void 
{
  getEl<HTMLFormElement>("supplyForm").reset();
  getEl<HTMLInputElement>("supplyId").value = "";
  getEl<HTMLDivElement>("formError").textContent = "";

  getEl<HTMLDivElement>("formTitle").textContent = "Add New Item";
  getEl<HTMLButtonElement>("saveButton").textContent = "Add Item";
  getEl<HTMLButtonElement>("cancelButton").classList.add("d-none");
}

// The id of the item being edited, or null when we are adding
export function getEditingId(): number | null 
{
  const value = getEl<HTMLInputElement>("supplyId").value;
  return value === "" ? null : Number(value);
}

// Read and check the form. Returns null (and shows an error) if something is wrong.
export function readForm(): SupplyInput | null 
{
  const name = getEl<HTMLInputElement>("nameInput").value.trim();
  const category = getEl<HTMLSelectElement>("categoryInput").value;
  const unit = getEl<HTMLSelectElement>("unitInput").value;
  const quantity = Number(getEl<HTMLInputElement>("quantityInput").value);
  const minQuantity = Number(getEl<HTMLInputElement>("minInput").value);
  const note = getEl<HTMLInputElement>("noteInput").value.trim();
  const errorBox = getEl<HTMLDivElement>("formError");

  // Validation
  if (name === "") 
  {
    errorBox.textContent = "Item name is required.";
    return null;
  }
  
  if (!Number.isInteger(quantity) || quantity < 0 || !Number.isInteger(minQuantity) || minQuantity < 0) 
  {
    errorBox.textContent = "Quantity and minimum must be whole numbers (0 or more).";
    return null;
  }
  
  // The type guards make TypeScript sure these are valid values
  if (!isCategory(category) || !isUnit(unit)) 
  {
    errorBox.textContent = "Please choose a valid category and unit.";
    return null;
  }

  errorBox.textContent = "";

  const input: SupplyInput = 
  {
    name: name,
    category: category,
    unit: unit,
    stock: { quantity: quantity, minQuantity: minQuantity },
  };

  // Only add the note if the user wrote one
  if (note !== "") 
  {
    input.note = note;
  }
  
  return input;
}
