// Small helper functions that do not touch the page.
import { Candidate, CandidateChanges, Status, STATUSES, StatusFilter, SortOrder } from "./types.js";

// Type guard: checks that a plain string is a real Status
export function isStatus(value: string): value is Status {
  return (STATUSES as string[]).includes(value);
}

// Turn "UnderReview" into "Under Review" for display
export function statusLabel(status: Status): string {
  return status === "UnderReview" ? "Under Review" : status;
}

// Bootstrap color for each status
const STATUS_COLORS: Record<Status, string> = {
  Submitted: "secondary",
  UnderReview: "info",
  Interview: "warning",
  Accepted: "success",
  Rejected: "danger",
};

export function statusColor(status: Status): string {
  return STATUS_COLORS[status];
}

// Union type + narrowing: the value can be a string, or missing
export function parseId(value: string | undefined): number | null {
  if (value === undefined) {
    return null; // here TypeScript knows value is undefined
  }
  const id = Number(value); // here TypeScript knows value is a string
  return Number.isNaN(id) ? null : id;
}

// Apply the name search, the position filter and the status filter
export function filterCandidates(
  candidates: Candidate[],
  searchText: string,
  position: string,
  status: StatusFilter
): Candidate[] {
  const search = searchText.trim().toLowerCase();

  return candidates.filter((candidate) => {
    const matchesName = candidate.fullName.toLowerCase().includes(search);
    const matchesPosition = position === "All" || candidate.position === position;
    const matchesStatus = status === "All" || candidate.status === status;
    return matchesName && matchesPosition && matchesStatus;
  });
}

// Sort by application date (returns a new array, the old one is not changed)
export function sortByDate(candidates: Candidate[], order: SortOrder): Candidate[] {
  // Dates look like 2026-11-02, so comparing the text works
  const sorted = [...candidates].sort((a, b) => a.appliedDate.localeCompare(b.appliedDate));
  return order === "newest" ? sorted.reverse() : sorted;
}

// Unique list of positions (for the filter dropdown)
export function getPositions(candidates: Candidate[]): string[] {
  const positions = candidates.map((candidate) => candidate.position);
  return [...new Set(positions)].sort();
}

// Generic function: counts items by a key.
// Example: countBy(candidates, (c) => c.status) -> { Submitted: 2, Interview: 1 }
export function countBy<T>(items: T[], getKey: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const key = getKey(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

// Stop text typed by the user from being treated as HTML
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Copy a candidate and change only some fields (Partial: every field is optional)
export function mergeCandidate(candidate: Candidate, changes: CandidateChanges): Candidate {
  return { ...candidate, ...changes };
}
