// MAin point: connects the page, the API and the helper functions.
import { Supply, CATEGORIES, UNITS, CategoryFilter } from "./types.js";
import { getSupplies, createSupply, updateSupply, deleteSupply } from "./api.js";
import { filterSupplies, isCategory } from "./helpers.js";
import 
{
  getEl, fillSelect, showMessage, clearMessage, setLoading,
  renderSupplies, renderCounts, fillForm, resetForm, getEditingId, readForm,
} from "./ui.js";

// All supplies we loaded from the server
let allSupplies: Supply[] = [];

// Get the text for an error (errors can be anything in TypeScript 🥲)
function errorText(error: unknown): string 
{
  return error instanceof Error ? error.message : "Something went wrong";
}

// Show the supplies that match the current filters
function refreshList(): void 
{
  const search = getEl<HTMLInputElement>("searchInput").value;
  const categoryValue = getEl<HTMLSelectElement>("categoryFilter").value;
  const onlyLow = getEl<HTMLInputElement>("lowStockOnly").checked;

  const category: CategoryFilter = isCategory(categoryValue) ? categoryValue : "All";

  renderSupplies(filterSupplies(allSupplies, search, category, onlyLow));
  renderCounts(allSupplies);
}

// Load everything from the server
async function loadSupplies(): Promise<void> 
{
  setLoading(true);
  try {
    allSupplies = await getSupplies();
    refreshList();
  } catch (error) {
    showMessage("Could not load supplies: " + errorText(error), "danger");
  } finally {
    setLoading(false);
  }
}

// Add or edit (depends on whether the form has an id)
async function handleSubmit(event: Event): Promise<void> 
{
  event.preventDefault();
  clearMessage();

  const input = readForm();
  if (input === null) return; // the form shows the error

  const editingId = getEditingId();
  try {
    if (editingId === null) {
      await createSupply(input);
      showMessage("Item added.", "success");
    } else {
      await updateSupply(editingId, input);
      showMessage("Item updated.", "success");
    }
    resetForm();
    await loadSupplies();
  } catch (error) {
    showMessage("Could not save the item: " + errorText(error), "danger");
  }
}

// Change the quantity by +1 or -1
async function changeQuantity(supply: Supply, amount: number): Promise<void> 
{
  const newQuantity = supply.stock.quantity + amount;
  if (newQuantity < 0) return; // quantity cannot be negative

  // Copy the supply and change only the quantity
  const { id, ...rest } = supply;
  try {
    await updateSupply(id, { ...rest, stock: { ...supply.stock, quantity: newQuantity } });
    await loadSupplies();
  } catch (error) {
    showMessage("Could not change the quantity: " + errorText(error), "danger");
  }
}

// Handle clicks on the buttons inside the table
async function handleTableClick(event: Event): Promise<void> 
{
  if (!(event.target instanceof HTMLElement)) return;

  const button = event.target.closest<HTMLButtonElement>("button[data-action]");
  if (button === null) return;

  const id = Number(button.dataset.id);
  const supply = allSupplies.find((item) => item.id === id);
  if (supply === undefined) return;

  clearMessage();

  switch (button.dataset.action) {
    case "increase":
      await changeQuantity(supply, 1);
      break;
    case "decrease":
      await changeQuantity(supply, -1);
      break;
    case "edit":
      fillForm(supply);
      break;
    case "delete":
      if (confirm(`Delete "${supply.name}"?`)) {
        try {
          await deleteSupply(id);
          showMessage("Item deleted.", "success");
          await loadSupplies();
        } catch (error) {
          showMessage("Could not delete the item: " + errorText(error), "danger");
        }
      }
      break;
  }
}

// Start the app
function init(): void 
{
  // Fill the dropdowns
  fillSelect(getEl<HTMLSelectElement>("categoryInput"), CATEGORIES);
  fillSelect(getEl<HTMLSelectElement>("unitInput"), UNITS);
  fillSelect(getEl<HTMLSelectElement>("categoryFilter"), ["All", ...CATEGORIES]);

  // Events
  getEl<HTMLFormElement>("supplyForm").addEventListener("submit", handleSubmit);
  getEl<HTMLButtonElement>("cancelButton").addEventListener("click", resetForm);
  getEl<HTMLTableSectionElement>("suppliesBody").addEventListener("click", handleTableClick);
  getEl<HTMLInputElement>("searchInput").addEventListener("input", refreshList);
  getEl<HTMLSelectElement>("categoryFilter").addEventListener("change", refreshList);
  getEl<HTMLInputElement>("lowStockOnly").addEventListener("change", refreshList);

  loadSupplies();
}

init();
