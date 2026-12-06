// Everything that reads from or writes to the page (the DOM) is here.
import { Candidate, CandidateInput, STATUSES, Status } from "./types.js";
import { escapeHtml, countBy, statusLabel, statusColor, isStatus } from "./helpers.js";

// Find an element by id. If it is missing we stop with a clear error.
export function getEl<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) {
    throw new Error(`Element with id "${id}" was not found`);
  }
  return element as T;
}

// Build <option> tags. "selected" is the value that should be selected.
function optionsHtml(values: string[], selected: string = ""): string {
  return values
    .map((v) => `<option value="${escapeHtml(v)}" ${v === selected ? "selected" : ""}>${escapeHtml(v)}</option>`)
    .join("");
}

// ---------- Messages ----------

export function showMessage(text: string, type: "success" | "danger"): void {
  getEl<HTMLDivElement>("message").innerHTML =
    `<div class="alert alert-${type} py-2">${escapeHtml(text)}</div>`;
}

export function clearMessage(): void {
  getEl<HTMLDivElement>("message").innerHTML = "";
}

export function setLoading(isLoading: boolean): void {
  getEl<HTMLDivElement>("loadingText").classList.toggle("d-none", !isLoading);
}

// ---------- Filters and dropdowns ----------

// Fill the status filter and the form status dropdown (done once at start)
export function fillStatusDropdowns(): void {
  getEl<HTMLSelectElement>("statusFilter").innerHTML =
    `<option value="All">All statuses</option>` +
    STATUSES.map((s) => `<option value="${s}">${statusLabel(s)}</option>`).join("");
  getEl<HTMLSelectElement>("statusInput").innerHTML =
    STATUSES.map((s) => `<option value="${s}">${statusLabel(s)}</option>`).join("");
}

// Fill the position filter and the suggestions list in the form.
// We keep the selected position if it still exists.
export function fillPositions(positions: string[]): void {
  const filter = getEl<HTMLSelectElement>("positionFilter");
  const current = filter.value || "All";

  filter.innerHTML = `<option value="All">All positions</option>` + optionsHtml(positions, current);
  getEl<HTMLDataListElement>("positionList").innerHTML = positions
    .map((p) => `<option value="${escapeHtml(p)}"></option>`)
    .join("");
}

// ---------- Summary cards ----------

export function renderSummary(candidates: Candidate[]): void {
  // Generic helper counts how many candidates have each status
  const counts = countBy(candidates, (candidate) => candidate.status);

  let html = `
    <div class="col">
      <div class="card summary-card"><div class="number">${candidates.length}</div><div class="small text-muted">Total</div></div>
    </div>`;

  for (const status of STATUSES) {
    html += `
    <div class="col">
      <div class="card summary-card">
        <div class="number text-${statusColor(status)}">${counts[status] ?? 0}</div>
        <div class="small text-muted">${statusLabel(status)}</div>
      </div>
    </div>`;
  }

  getEl<HTMLDivElement>("summary").innerHTML = html;
}

// ---------- Candidates table ----------

// selectedId: the candidate shown in the details panel (highlighted in the table)
export function renderTable(candidates: Candidate[], selectedId: number | null): void {
  const body = getEl<HTMLTableSectionElement>("candidatesBody");

  body.innerHTML = candidates
    .map(
      (c) => `
        <tr class="${c.id === selectedId ? "table-primary" : ""}">
          <td>${escapeHtml(c.fullName)}</td>
          <td>${escapeHtml(c.email)}</td>
          <td>${escapeHtml(c.phone)}</td>
          <td>${escapeHtml(c.position)}</td>
          <td>${c.appliedDate}</td>
          <td>
            <select class="form-select form-select-sm status-select" data-id="${c.id}">
              ${STATUSES.map(
                (s) => `<option value="${s}" ${s === c.status ? "selected" : ""}>${statusLabel(s)}</option>`
              ).join("")}
            </select>
          </td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-secondary" data-action="view" data-id="${c.id}">View</button>
            <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${c.id}">Edit</button>
            <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${c.id}">Delete</button>
          </td>
        </tr>`
    )
    .join("");

  getEl<HTMLDivElement>("emptyText").classList.toggle("d-none", candidates.length > 0);
}

// ---------- Details view ----------

// Show a candidate in the details panel (or hide the panel when null)
export function renderDetails(candidate: Candidate | null): void {
  const card = getEl<HTMLDivElement>("detailsCard");

  if (candidate === null) {
    card.classList.add("d-none");
    return;
  }

  // One button for each status, the current one is filled
  const statusButtons = STATUSES.map((s) => {
    const style = s === candidate.status ? "btn-" : "btn-outline-";
    return `<button class="btn btn-sm ${style}${statusColor(s)} me-1 mb-1" data-status="${s}">${statusLabel(s)}</button>`;
  }).join("");

  getEl<HTMLDivElement>("detailsBody").innerHTML = `
    <h5 class="mb-1">${escapeHtml(candidate.fullName)}</h5>
    <span class="badge bg-${statusColor(candidate.status)} mb-3">${statusLabel(candidate.status)}</span>
    <p class="mb-1"><strong>Email:</strong> ${escapeHtml(candidate.email)}</p>
    <p class="mb-1"><strong>Phone:</strong> ${escapeHtml(candidate.phone)}</p>
    <p class="mb-1"><strong>Position:</strong> ${escapeHtml(candidate.position)}</p>
    <p class="mb-1"><strong>Applied:</strong> ${candidate.appliedDate}</p>
    <p class="mb-3"><strong>Notes:</strong> ${escapeHtml(candidate.notes ?? "-")}</p>
    <div class="small text-muted mb-1">Change status:</div>
    <div>${statusButtons}</div>`;

  card.classList.remove("d-none");
}

// ---------- Add / Edit form ----------

export function fillForm(candidate: Candidate): void {
  getEl<HTMLInputElement>("candidateId").value = String(candidate.id);
  getEl<HTMLInputElement>("nameInput").value = candidate.fullName;
  getEl<HTMLInputElement>("emailInput").value = candidate.email;
  getEl<HTMLInputElement>("phoneInput").value = candidate.phone;
  getEl<HTMLInputElement>("positionInput").value = candidate.position;
  getEl<HTMLInputElement>("dateInput").value = candidate.appliedDate;
  getEl<HTMLSelectElement>("statusInput").value = candidate.status;
  getEl<HTMLTextAreaElement>("notesInput").value = candidate.notes ?? "";

  getEl<HTMLDivElement>("formTitle").textContent = "Edit Candidate";
  getEl<HTMLButtonElement>("saveButton").textContent = "Save Changes";
  getEl<HTMLButtonElement>("cancelButton").classList.remove("d-none");
}

// Go back to "Add" mode with an empty form
export function resetForm(): void {
  getEl<HTMLFormElement>("candidateForm").reset();
  getEl<HTMLInputElement>("candidateId").value = "";
  getEl<HTMLDivElement>("formError").textContent = "";

  getEl<HTMLDivElement>("formTitle").textContent = "Add Candidate";
  getEl<HTMLButtonElement>("saveButton").textContent = "Add Candidate";
  getEl<HTMLButtonElement>("cancelButton").classList.add("d-none");
}

// The id of the candidate being edited, or null when adding
export function getEditingId(): number | null {
  const value = getEl<HTMLInputElement>("candidateId").value;
  return value === "" ? null : Number(value);
}

// Read and check the form. Returns null (and shows an error) if something is wrong.
export function readForm(): CandidateInput | null {
  const fullName = getEl<HTMLInputElement>("nameInput").value.trim();
  const email = getEl<HTMLInputElement>("emailInput").value.trim();
  const phone = getEl<HTMLInputElement>("phoneInput").value.trim();
  const position = getEl<HTMLInputElement>("positionInput").value.trim();
  const appliedDate = getEl<HTMLInputElement>("dateInput").value;
  const status = getEl<HTMLSelectElement>("statusInput").value;
  const notes = getEl<HTMLTextAreaElement>("notesInput").value.trim();
  const errorBox = getEl<HTMLDivElement>("formError");

  // Validation
  if (fullName === "" || email === "" || phone === "" || position === "" || appliedDate === "") {
    errorBox.textContent = "Please fill in all the required fields.";
    return null;
  }
  // A very simple email check: something@something.something
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    errorBox.textContent = "Please enter a valid email address.";
    return null;
  }
  // The type guard makes TypeScript sure this is a real Status
  if (!isStatus(status)) {
    errorBox.textContent = "Please choose a valid status.";
    return null;
  }

  errorBox.textContent = "";

  const input: CandidateInput = {
    fullName: fullName,
    email: email,
    phone: phone,
    position: position,
    appliedDate: appliedDate,
    status: status,
  };
  // Only add the notes if the user wrote some
  if (notes !== "") {
    input.notes = notes;
  }
  return input;
}

// Small helper used by main.ts: read the status chosen in a select
export function readStatus(select: HTMLSelectElement): Status | null {
  return isStatus(select.value) ? select.value : null;
}
