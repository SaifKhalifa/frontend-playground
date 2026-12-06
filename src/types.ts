// All the types used in the app live here.

// Literal union type: a status can only be one of these 5 strings
export type Status = "Submitted" | "UnderReview" | "Interview" | "Accepted" | "Rejected";

// List of the allowed statuses (used for dropdowns and buttons)
export const STATUSES: Status[] = ["Submitted", "UnderReview", "Interview", "Accepted", "Rejected"];

// Filters and sorting
export type StatusFilter = Status | "All";
export type SortOrder = "newest" | "oldest";

// One candidate
export interface Candidate {
  readonly id: number; // readonly: the id must never change
  fullName: string;
  email: string;
  phone: string;
  position: string;
  appliedDate: string; // format: YYYY-MM-DD
  status: Status;
  notes?: string; // optional
}

// ----- Utility types (made from Candidate) -----

// Data we send when creating a candidate (everything except the id)
export type CandidateInput = Omit<Candidate, "id">;

// Only the status (used by the status update endpoint)
export type StatusUpdate = Pick<Candidate, "status">;

// Some fields only (used for quick changes)
export type CandidateChanges = Partial<CandidateInput>;

// ----- Typed API responses -----

// Discriminated union: check "success" to know which one you have
export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiFailure {
  success: false;
  error: string;
}

// T is the type of the data (for example Candidate or Candidate[])
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
