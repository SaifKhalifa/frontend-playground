// Entry point: connects the page, the API and the helper functions.
import { Candidate, CandidateInput, Status, StatusFilter, SortOrder } from "./types.js";
import { getCandidates, createCandidate, updateCandidate, updateStatus, deleteCandidate } from "./api.js";
import { filterCandidates, sortByDate, getPositions, mergeCandidate, isStatus, parseId } from "./helpers.js";
import {
  getEl, showMessage, clearMessage, setLoading, fillStatusDropdowns, fillPositions,
  renderSummary, renderTable, renderDetails, fillForm, resetForm, getEditingId, readForm, readStatus,
} from "./ui.js";

// All candidates we loaded from the server
let allCandidates: Candidate[] = [];
// The candidate shown in the details panel (null = none)
let selectedId: number | null = null;

// Show the candidates that match the current filters and sort order
function refreshList(): void {
  const search = getEl<HTMLInputElement>("searchInput").value;
  const position = getEl<HTMLSelectElement>("positionFilter").value;
  const statusValue = getEl<HTMLSelectElement>("statusFilter").value;
  const sortValue = getEl<HTMLSelectElement>("sortSelect").value;

  const status: StatusFilter = isStatus(statusValue) ? statusValue : "All";
  const order: SortOrder = sortValue === "oldest" ? "oldest" : "newest";

  const filtered = filterCandidates(allCandidates, search, position, status);
  renderTable(sortByDate(filtered, order), selectedId);
  renderSummary(allCandidates);

  // Update the details panel too (the candidate may have changed or been deleted)
  const selected = allCandidates.find((c) => c.id === selectedId) ?? null;
  renderDetails(selected);
}

// Load everything from the server
async function loadCandidates(): Promise<void> {
  setLoading(true);
  const result = await getCandidates();
  setLoading(false);

  // Check "success" so TypeScript knows if we have data or an error
  if (result.success) {
    allCandidates = result.data;
    fillPositions(getPositions(allCandidates));
    refreshList();
  } else {
    showMessage("Could not load candidates: " + result.error, "danger");
  }
}

// Add or edit (depends on whether the form has an id)
async function handleSubmit(event: Event): Promise<void> {
  event.preventDefault();
  clearMessage();

  const input: CandidateInput | null = readForm();
  if (input === null) return; // the form shows the error

  const editingId = getEditingId();
  const result = editingId === null ? await createCandidate(input) : await updateCandidate(editingId, input);

  if (result.success) {
    showMessage(editingId === null ? "Candidate added." : "Candidate updated.", "success");
    resetForm();
    await loadCandidates();
  } else {
    showMessage("Could not save the candidate: " + result.error, "danger");
  }
}

// Change the status of a candidate
async function changeStatus(id: number, status: Status): Promise<void> {
  const result = await updateStatus(id, status);

  if (result.success) {
    // Update our local list: copy the candidate and change only the status
    allCandidates = allCandidates.map((c) => (c.id === id ? mergeCandidate(c, { status: status }) : c));
    showMessage("Status updated.", "success");
  } else {
    showMessage("Could not change the status: " + result.error, "danger");
  }
  refreshList(); // also puts the old value back in the table if it failed
}

// Handle clicks on the buttons inside the table
async function handleTableClick(event: Event): Promise<void> {
  if (!(event.target instanceof HTMLElement)) return;

  const button = event.target.closest<HTMLButtonElement>("button[data-action]");
  if (button === null) return;

  const id = parseId(button.dataset.id);
  const candidate = allCandidates.find((c) => c.id === id);
  if (candidate === undefined) return;

  clearMessage();

  switch (button.dataset.action) {
    case "view":
      selectedId = candidate.id;
      refreshList();
      break;
    case "edit":
      fillForm(candidate);
      break;
    case "delete":
      if (confirm(`Delete "${candidate.fullName}"?`)) {
        const result = await deleteCandidate(candidate.id);
        if (result.success) {
          if (selectedId === candidate.id) selectedId = null;
          showMessage("Candidate deleted.", "success");
          await loadCandidates();
        } else {
          showMessage("Could not delete the candidate: " + result.error, "danger");
        }
      }
      break;
  }
}

// The status dropdown inside a table row changed
async function handleTableChange(event: Event): Promise<void> {
  if (!(event.target instanceof HTMLSelectElement)) return;

  const id = parseId(event.target.dataset.id);
  const status = readStatus(event.target);
  if (id === null || status === null) return;

  clearMessage();
  await changeStatus(id, status);
}

// A status button in the details panel was clicked
async function handleDetailsClick(event: Event): Promise<void> {
  if (!(event.target instanceof HTMLElement) || selectedId === null) return;

  const button = event.target.closest<HTMLButtonElement>("button[data-status]");
  const status = button?.dataset.status;
  if (status === undefined || !isStatus(status)) return;

  clearMessage();
  await changeStatus(selectedId, status);
}

// Start the app
function init(): void {
  fillStatusDropdowns();

  // Events
  getEl<HTMLFormElement>("candidateForm").addEventListener("submit", handleSubmit);
  getEl<HTMLButtonElement>("cancelButton").addEventListener("click", resetForm);
  getEl<HTMLTableSectionElement>("candidatesBody").addEventListener("click", handleTableClick);
  getEl<HTMLTableSectionElement>("candidatesBody").addEventListener("change", handleTableChange);
  getEl<HTMLDivElement>("detailsBody").addEventListener("click", handleDetailsClick);
  getEl<HTMLButtonElement>("closeDetails").addEventListener("click", () => {
    selectedId = null;
    refreshList();
  });

  // Filters and sorting
  getEl<HTMLInputElement>("searchInput").addEventListener("input", refreshList);
  getEl<HTMLSelectElement>("positionFilter").addEventListener("change", refreshList);
  getEl<HTMLSelectElement>("statusFilter").addEventListener("change", refreshList);
  getEl<HTMLSelectElement>("sortSelect").addEventListener("change", refreshList);

  loadCandidates();
}

init();
