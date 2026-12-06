// Talks to the backend using fetch.
import { ApiResponse, Candidate, CandidateInput, StatusUpdate, Status } from "./types.js";

const BASE_URL = "/api/candidates";

// Generic function: sends a request and returns ApiResponse<T>.
// It never throws: problems are returned as { success: false, error }.
async function request<T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(url, options);
    const result = (await response.json()) as ApiResponse<T>;
    return result;
  } catch (error) {
    return { success: false, error: "Could not reach the server" };
  }
}

// Options for requests that send a JSON body
function jsonOptions(method: string, body: CandidateInput | StatusUpdate): RequestInit {
  return {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function getCandidates(): Promise<ApiResponse<Candidate[]>> {
  return request<Candidate[]>(BASE_URL);
}

export function createCandidate(input: CandidateInput): Promise<ApiResponse<Candidate>> {
  return request<Candidate>(BASE_URL, jsonOptions("POST", input));
}

export function updateCandidate(id: number, input: CandidateInput): Promise<ApiResponse<Candidate>> {
  return request<Candidate>(`${BASE_URL}/${id}`, jsonOptions("PUT", input));
}

export function updateStatus(id: number, status: Status): Promise<ApiResponse<Candidate>> {
  return request<Candidate>(`${BASE_URL}/${id}/status`, jsonOptions("PATCH", { status: status }));
}

export function deleteCandidate(id: number): Promise<ApiResponse<null>> {
  return request<null>(`${BASE_URL}/${id}`, { method: "DELETE" });
}
