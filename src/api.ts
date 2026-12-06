// Typed API service: all the fetch calls to the backend are here.
import { ApiResponse, Vehicle, VehicleInput, VehicleChanges } from "./types.js";
import { isRecord, isVehicle, isVehicleList, isNull } from "./guards.js";

const BASE_URL = "/api/vehicles";

// Step 1: send the request and read the answer (data is "unknown" for now).
// This function never throws: problems are returned as { success: false, error }.
async function request(url: string, options?: RequestInit): Promise<ApiResponse<unknown>> {
  try {
    const response = await fetch(url, options);
    const body: unknown = await response.json();

    if (isRecord(body) && body.success === true) {
      return { success: true, data: body.data };
    }
    if (isRecord(body) && typeof body.error === "string") {
      return { success: false, error: body.error };
    }
    return { success: false, error: "Unexpected answer from the server" };
  } catch (error) {
    return { success: false, error: "Could not reach the server. Is it running?" };
  }
}

// Step 2: check that the data has the type we expect.
// "check" is a callback (a type guard). T is the type we expect.
async function requestAs<T>(
  url: string,
  check: (data: unknown) => data is T,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  const result = await request(url, options);

  if (!result.success) {
    return result; // pass the error on
  }

  const data = result.data;
  if (!check(data)) {
    return { success: false, error: "The server sent data in a wrong format" };
  }
  return { success: true, data: data };
}

// Options for requests that send a JSON body
function jsonOptions(method: string, body: VehicleInput | VehicleChanges): RequestInit {
  return {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function getVehicles(): Promise<ApiResponse<Vehicle[]>> {
  return requestAs(BASE_URL, isVehicleList);
}

export function createVehicle(input: VehicleInput): Promise<ApiResponse<Vehicle>> {
  return requestAs(BASE_URL, isVehicle, jsonOptions("POST", input));
}

export function updateVehicle(id: number, input: VehicleInput): Promise<ApiResponse<Vehicle>> {
  return requestAs(`${BASE_URL}/${id}`, isVehicle, jsonOptions("PUT", input));
}

// Change only some fields (for example only the status)
export function patchVehicle(id: number, changes: VehicleChanges): Promise<ApiResponse<Vehicle>> {
  return requestAs(`${BASE_URL}/${id}`, isVehicle, jsonOptions("PATCH", changes));
}

export function deleteVehicle(id: number): Promise<ApiResponse<null>> {
  return requestAs(`${BASE_URL}/${id}`, isNull, { method: "DELETE" });
}
