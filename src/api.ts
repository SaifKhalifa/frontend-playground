import { Supply, SupplyInput } from "./types.js";

const BASE_URL = "/api/supplies";

// One function that sends a request and returns the data as type T
async function request<T>(url: string, options?: RequestInit): Promise<T> 
{
  const response = await fetch(url, options);

  // If the server answers with an error, throw it so the caller can show a message
  if (!response.ok) 
  {
    throw new Error(`Request failed (status ${response.status})`);
  }

  return (await response.json()) as T;
}

// Options for requests that send a JSON body
function jsonOptions(method: string, body: SupplyInput): RequestInit 
{
  return {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function getSupplies(): Promise<Supply[]> 
{
  return request<Supply[]>(BASE_URL);
}

export function createSupply(input: SupplyInput): Promise<Supply> 
{
  return request<Supply>(BASE_URL, jsonOptions("POST", input));
}

export function updateSupply(id: number, input: SupplyInput): Promise<Supply> 
{
  return request<Supply>(`${BASE_URL}/${id}`, jsonOptions("PUT", input));
}

export async function deleteSupply(id: number): Promise<void> 
{
  await request<object>(`${BASE_URL}/${id}`, { method: "DELETE" });
}
